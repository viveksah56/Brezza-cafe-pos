import crypto from "node:crypto";
import {
  buildStandardPaginationMeta,
  parseOffsetPagination,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import {
  DevicePlatform,
  type DevicePlatformValue,
  NotificationCategory,
  type NotificationCategoryValue,
  NotificationChannel,
  type NotificationChannelValue,
  NotificationDeliveryStatus,
  type NotificationDeliveryStatusValue,
  NotificationPriority,
  type NotificationPriorityValue,
} from "../enums/notification.enums.js";
import {
  deliverExternalChannel,
  deliverInAppNotification,
} from "../providers/notification.providers.js";
import { renderNotificationTemplate } from "../templates/notification.templates.js";

export interface NotificationRecord {
  id: string;
  tenantId: string;
  outletId: string | null;
  recipientUserId: string;
  eventId: string;
  dedupKey: string;
  type: string;
  category: NotificationCategoryValue;
  priority: NotificationPriorityValue;
  mandatory: boolean;
  templateVersion: number;
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
  resourcePath: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationDeliveryRecord {
  id: string;
  tenantId: string;
  notificationId: string;
  channel: NotificationChannelValue;
  status: NotificationDeliveryStatusValue;
  attempts: number;
  detail: string;
  updatedAt: string;
}

export interface NotificationPreferenceRecord {
  tenantId: string;
  userId: string;
  inAppEnabled: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  soundEnabled: boolean;
  quietHoursStart: string | null; // "22:00"
  quietHoursEnd: string | null; // "07:00"
  timezone: string;
  language: "en" | "ne";
  mutedCategories: NotificationCategoryValue[];
}

export interface DeviceTokenRecord {
  id: string;
  tenantId: string;
  userId: string;
  platform: DevicePlatformValue;
  tokenHash: string;
  deviceName: string | null;
  registeredAt: string;
}

const notificationsStore: NotificationRecord[] = [];
const dedupIndex = new Set<string>();
const deliveriesStore: NotificationDeliveryRecord[] = [];
const preferencesStore = new Map<string, NotificationPreferenceRecord>();
const deviceTokensStore = new Map<string, DeviceTokenRecord>();

function prefKey(tenantId: string, userId: string): string {
  return `${tenantId}:${userId}`;
}

export function getDefaultPreferences(
  tenantId: string,
  userId: string,
): NotificationPreferenceRecord {
  return {
    tenantId,
    userId,
    inAppEnabled: true,
    pushEnabled: true,
    emailEnabled: true,
    smsEnabled: false,
    soundEnabled: true,
    quietHoursStart: null,
    quietHoursEnd: null,
    timezone: "Asia/Kathmandu",
    language: "en",
    mutedCategories: [],
  };
}

export function isWithinQuietHours(
  pref: NotificationPreferenceRecord,
  nowHourMinute: string,
): boolean {
  if (!pref.quietHoursStart || !pref.quietHoursEnd) return false;
  const start = pref.quietHoursStart;
  const end = pref.quietHoursEnd;
  if (start <= end) {
    return nowHourMinute >= start && nowHourMinute < end;
  }
  return nowHourMinute >= start || nowHourMinute < end;
}

export async function dispatchDomainNotification(params: {
  tenantId: string;
  outletId?: string | null;
  recipientUserId: string;
  eventId: string;
  type: string;
  vars?: Record<string, unknown>;
  priority?: NotificationPriorityValue;
  resourcePath?: string | null;
  channels?: NotificationChannelValue[];
  currentLocalTimeHHmm?: string;
}): Promise<{ notification: NotificationRecord; deduplicated: boolean }> {
  const dedupKey = `${params.tenantId}:${params.eventId}:${params.recipientUserId}:IN_APP`;
  const existing = notificationsStore.find((n) => n.dedupKey === dedupKey);
  if (existing || dedupIndex.has(dedupKey)) {
    return {
      notification: existing!,
      deduplicated: true,
    };
  }

  const rendered = renderNotificationTemplate(params.type, params.vars ?? {});
  const priority = params.priority ?? rendered.priority;
  const mandatory = rendered.mandatory || priority === NotificationPriority.CRITICAL;

  const record: NotificationRecord = {
    id: crypto.randomUUID(),
    tenantId: params.tenantId,
    outletId: params.outletId ?? null,
    recipientUserId: params.recipientUserId,
    eventId: params.eventId,
    dedupKey,
    type: params.type,
    category: rendered.category,
    priority,
    mandatory,
    templateVersion: rendered.version,
    titleEn: rendered.titleEn,
    titleNe: rendered.titleNe,
    bodyEn: rendered.bodyEn,
    bodyNe: rendered.bodyNe,
    resourcePath: params.resourcePath ?? null,
    readAt: null,
    createdAt: new Date().toISOString(),
  };

  dedupIndex.add(dedupKey);
  notificationsStore.unshift(record);

  const pref = getUserPreferences(params.tenantId, params.recipientUserId);
  const quiet =
    !mandatory &&
    params.currentLocalTimeHHmm !== undefined &&
    isWithinQuietHours(pref, params.currentLocalTimeHHmm);

  const channels = params.channels ?? [NotificationChannel.IN_APP];
  for (const ch of channels) {
    let outcome;
    if (ch === NotificationChannel.IN_APP) {
      outcome = await deliverInAppNotification(record.id);
    } else if (quiet) {
      outcome = {
        channel: ch,
        status: NotificationDeliveryStatus.SUPPRESSED,
        detail: "Suppressed during user quiet hours",
      };
    } else {
      // Never send ordinary kitchen events over billable SMS
      const smsBlocked =
        ch === NotificationChannel.SMS &&
        record.category === NotificationCategory.KITCHEN;
      const enabled =
        !smsBlocked &&
        ((ch === NotificationChannel.PUSH && pref.pushEnabled) ||
          (ch === NotificationChannel.EMAIL && pref.emailEnabled) ||
          (ch === NotificationChannel.SMS && pref.smsEnabled));
      outcome = await deliverExternalChannel(ch, enabled);
    }
    deliveriesStore.unshift({
      id: crypto.randomUUID(),
      tenantId: params.tenantId,
      notificationId: record.id,
      channel: outcome.channel,
      status: outcome.status,
      attempts: 1,
      detail: outcome.detail,
      updatedAt: new Date().toISOString(),
    });
  }

  return { notification: record, deduplicated: false };
}

export function listNotifications(params: {
  tenantId: string;
  userId: string;
  page?: number | undefined;
  pageSize?: number | undefined;
  category?: string | undefined;
  priority?: string | undefined;
  unreadOnly?: boolean | undefined;
  search?: string | undefined;
}) {
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: params.page, pageSize: params.pageSize },
    { pageSize: 20 },
  );

  const scoped = notificationsStore.filter(
    (n) => n.tenantId === params.tenantId && n.recipientUserId === params.userId,
  );
  const unreadCount = scoped.filter((n) => n.readAt === null).length;

  const q = params.search?.trim().toLowerCase() ?? "";
  const filtered = scoped.filter((n) => {
    if (params.unreadOnly && n.readAt !== null) return false;
    if (params.category && params.category !== "ALL" && n.category !== params.category) {
      return false;
    }
    if (params.priority && params.priority !== "ALL" && n.priority !== params.priority) {
      return false;
    }
    if (
      q &&
      !n.titleEn.toLowerCase().includes(q) &&
      !n.bodyEn.toLowerCase().includes(q) &&
      !n.titleNe.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const items = filtered.slice(skip, skip + take);
  return {
    items,
    unreadCount,
    pagination: buildStandardPaginationMeta(filtered.length, page, pageSize),
  };
}

export function getUnreadCount(tenantId: string, userId: string): number {
  return notificationsStore.filter(
    (n) => n.tenantId === tenantId && n.recipientUserId === userId && n.readAt === null,
  ).length;
}

export function setNotificationReadState(
  tenantId: string,
  userId: string,
  notificationId: string,
  isRead: boolean,
): NotificationRecord {
  const found = notificationsStore.find(
    (n) =>
      n.id === notificationId &&
      n.tenantId === tenantId &&
      n.recipientUserId === userId,
  );
  if (!found) {
    throw new AppError("Notification not found", 404, "NOTIFICATION_NOT_FOUND");
  }
  found.readAt = isRead ? (found.readAt ?? new Date().toISOString()) : null;
  return found;
}

/** Uses an explicit cutoff timestamp so concurrently arriving notifications stay unread. */
export function markAllNotificationsRead(
  tenantId: string,
  userId: string,
  cutoffIso?: string,
): { updatedCount: number; cutoff: string } {
  const cutoff = cutoffIso ?? new Date().toISOString();
  let updatedCount = 0;
  for (const n of notificationsStore) {
    if (
      n.tenantId === tenantId &&
      n.recipientUserId === userId &&
      n.readAt === null &&
      n.createdAt <= cutoff
    ) {
      n.readAt = cutoff;
      updatedCount++;
    }
  }
  return { updatedCount, cutoff };
}

export function getUserPreferences(
  tenantId: string,
  userId: string,
): NotificationPreferenceRecord {
  return (
    preferencesStore.get(prefKey(tenantId, userId)) ??
    getDefaultPreferences(tenantId, userId)
  );
}

export function updateUserPreferences(
  tenantId: string,
  userId: string,
  patch: {
    [K in keyof Omit<NotificationPreferenceRecord, "tenantId" | "userId">]?:
      | Omit<NotificationPreferenceRecord, "tenantId" | "userId">[K]
      | undefined;
  },
): NotificationPreferenceRecord {
  const current = getUserPreferences(tenantId, userId);
  const definedPatch = Object.fromEntries(
    Object.entries(patch).filter(([, v]) => v !== undefined),
  ) as Partial<Omit<NotificationPreferenceRecord, "tenantId" | "userId">>;
  const next: NotificationPreferenceRecord = {
    ...current,
    ...definedPatch,
    tenantId,
    userId,
  };
  preferencesStore.set(prefKey(tenantId, userId), next);
  return next;
}

export function registerNotificationDevice(params: {
  tenantId: string;
  userId: string;
  platform: DevicePlatformValue;
  token: string;
  deviceName?: string | null;
}): DeviceTokenRecord {
  const tokenHash = crypto.createHash("sha256").update(params.token).digest("hex");
  const record: DeviceTokenRecord = {
    id: crypto.randomUUID(),
    tenantId: params.tenantId,
    userId: params.userId,
    platform: params.platform ?? DevicePlatform.WEB,
    tokenHash,
    deviceName: params.deviceName ?? null,
    registeredAt: new Date().toISOString(),
  };
  deviceTokensStore.set(record.id, record);
  return record;
}

export function unregisterNotificationDevice(
  tenantId: string,
  userId: string,
  deviceId: string,
): void {
  const existing = deviceTokensStore.get(deviceId);
  if (!existing || existing.tenantId !== tenantId || existing.userId !== userId) {
    throw new AppError("Registered device not found", 404, "DEVICE_NOT_FOUND");
  }
  deviceTokensStore.delete(deviceId);
}

export function listAdminDeliveries(tenantId: string, page = 1, pageSize = 20) {
  const { skip, take } = parseOffsetPagination({ page, pageSize }, { pageSize: 20 });
  const scoped = deliveriesStore.filter((d) => d.tenantId === tenantId);
  return {
    items: scoped.slice(skip, skip + take),
    pagination: buildStandardPaginationMeta(scoped.length, page, pageSize),
  };
}

export function retryAdminDelivery(tenantId: string, deliveryId: string) {
  const found = deliveriesStore.find(
    (d) => d.id === deliveryId && d.tenantId === tenantId,
  );
  if (!found) {
    throw new AppError("Delivery record not found", 404, "DELIVERY_NOT_FOUND");
  }
  found.attempts += 1;
  found.status = NotificationDeliveryStatus.RETRY_SCHEDULED;
  found.detail = "Manual authorized retry scheduled";
  found.updatedAt = new Date().toISOString();
  return found;
}

export function _resetNotificationStoreForTests() {
  notificationsStore.length = 0;
  dedupIndex.clear();
  deliveriesStore.length = 0;
  preferencesStore.clear();
  deviceTokensStore.clear();
}
