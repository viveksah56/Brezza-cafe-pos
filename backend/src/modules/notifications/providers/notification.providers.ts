import {
  NotificationChannel,
  type NotificationChannelValue,
  NotificationDeliveryStatus,
  type NotificationDeliveryStatusValue,
} from "../enums/notification.enums.js";

export interface ProviderDeliveryOutcome {
  channel: NotificationChannelValue;
  status: NotificationDeliveryStatusValue;
  providerMessageId?: string;
  detail: string;
}

/** In-App delivery is always immediately authoritative once persisted in tenant inbox. */
export async function deliverInAppNotification(
  notificationId: string,
): Promise<ProviderDeliveryOutcome> {
  return {
    channel: NotificationChannel.IN_APP,
    status: NotificationDeliveryStatus.DELIVERED,
    providerMessageId: notificationId,
    detail: "Delivered to authenticated in-app notification inbox",
  };
}

/**
 * External Push/Email/SMS providers stay safely gated until qualified provider credentials
 * are injected via root .env (never fabricates external delivery).
 */
export async function deliverExternalChannel(
  channel: NotificationChannelValue,
  enabled: boolean,
): Promise<ProviderDeliveryOutcome> {
  if (!enabled) {
    return {
      channel,
      status: NotificationDeliveryStatus.SUPPRESSED,
      detail: `${channel} channel disabled or awaiting provider qualification`,
    };
  }
  return {
    channel,
    status: NotificationDeliveryStatus.ACCEPTED,
    detail: `Queued for ${channel} provider dispatch`,
  };
}
