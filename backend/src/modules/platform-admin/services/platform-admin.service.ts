import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
  resolveAllowedSort,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import type { Prisma, UserRole } from "../../../../generated/prisma/client.js";
import { prisma } from "@/lib/dbConnect.js";
import { normalizeAuditAction } from "@/modules/audit/index.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import type { ListAdminDevicesQuery } from "../schema/platform-admin.schema.js";

export async function getPlatformOverview() {
  const sevenDaysFromNow = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const [
    totalTenants,
    activeTenants,
    totalOutlets,
    devices,
    planGroups,
    recentAudits,
    trialsEndingSoon,
    overdueTenants,
    openSupportCasesCount,
    plans,
    activePlanCounts,
  ] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { status: { in: ["active", "trial"] } } }),
    prisma.outlet.count(),
    prisma.device.findMany({
      where: { revokedAt: null },
      select: {
        slug: true,
        name: true,
        syncStatus: true,
        pendingOrdersCount: true,
        lastReportedAt: true,
        tenant: { select: { slug: true, name: true } },
        outlet: { select: { slug: true, name: true } },
      },
      orderBy: [{ pendingOrdersCount: "desc" }, { lastSeenAt: "desc" }],
    }),
    prisma.tenant.groupBy({
      by: ["planId"],
      _count: { tenantId: true },
    }),
    prisma.auditLog.findMany({
      orderBy: { auditId: "desc" },
      take: 8,
      select: {
        slug: true,
        action: true,
        entity: true,
        severity: true,
        reason: true,
        createdAt: true,
        actor: { select: { slug: true, name: true, role: true } },
      },
    }),
    prisma.tenant.findMany({
      where: {
        status: "trial",
        OR: [
          { trialEndsAt: null },
          { trialEndsAt: { lte: sevenDaysFromNow } },
        ],
      },
      orderBy: { trialEndsAt: "asc" },
      take: 5,
      select: {
        slug: true,
        name: true,
        planId: true,
        trialEndsAt: true,
      },
    }),
    prisma.tenant.findMany({
      where: { status: { in: ["past_due", "suspended"] } },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        slug: true,
        name: true,
        planId: true,
        status: true,
        subscriptionEndsAt: true,
      },
    }),
    prisma.supportCase.count({
      where: { status: { in: ["open", "investigating"] } },
    }),
    prisma.platformPlan.findMany({
      select: { planId: true, priceNpr: true },
    }),
    prisma.tenant.groupBy({
      by: ["planId"],
      where: { status: "active" },
      _count: { tenantId: true },
    }),
  ]);

  const planPriceMap = new Map(plans.map((p) => [p.planId, p.priceNpr]));
  const mrrNpr = activePlanCounts.reduce(
    (sum, group) => sum + (planPriceMap.get(group.planId) ?? 0) * group._count.tenantId,
    0,
  );

  const onlineDevices = devices.filter((d) => d.syncStatus === "online").length;
  const attentionDevices = devices.filter(
    (d) => d.syncStatus === "error" || d.syncStatus === "delayed",
  );
  const totalPendingOrders = devices.reduce(
    (sum, d) => sum + d.pendingOrdersCount,
    0,
  );

  return {
    metrics: {
      totalTenants,
      activeTenants,
      totalOutlets,
      totalDevices: devices.length,
      onlineDevices,
      attentionDevicesCount: attentionDevices.length,
      totalPendingOrders,
      trialsEndingSoonCount: trialsEndingSoon.length,
      overdueSubscriptionsCount: overdueTenants.length,
      openSupportCasesCount,
      mrrNpr,
    },
    planBreakdown: planGroups.map((p) => ({
      planId: p.planId,
      count: p._count.tenantId,
    })),
    attentionDevices: attentionDevices.slice(0, 5),
    trialsEndingSoon,
    overdueTenants,
    recentAudits: recentAudits.map((a) => ({
      ...a,
      auditAction: normalizeAuditAction(a.action),
    })),
  };
}

const DEVICE_SORT_FIELDS = {
  name: "name",
  syncStatus: "syncStatus",
  lastSeenAt: "lastSeenAt",
  createdAt: "createdAt",
} as const;

export async function listAdminDevices(query: ListAdminDevicesQuery) {
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: query.page, pageSize: query.pageSize ?? query.limit },
    { pageSize: 20 },
  );
  const { field, order } = resolveAllowedSort(
    query.sortBy,
    query.sortOrder,
    DEVICE_SORT_FIELDS,
    "lastSeenAt",
    "desc",
  );
  const search = normalizeSearchText(query.search);

  const where: Prisma.DeviceWhereInput = {};

  if (query.tenantSlug) {
    where.tenant = { slug: query.tenantSlug };
  }
  if (query.outletSlug) {
    where.outlet = { slug: query.outletSlug };
  }
  if (query.status) {
    where.syncStatus = query.status;
  }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { tenant: { name: { contains: search, mode: "insensitive" } } },
      { outlet: { name: { contains: search, mode: "insensitive" } } },
    ];
  }

  const [devices, totalItems, tenants, outlets] = await Promise.all([
    prisma.device.findMany({
      where,
      orderBy: [{ [field]: order }, { deviceId: "asc" }],
      skip,
      take,
      select: {
        slug: true,
        name: true,
        platform: true,
        appVersion: true,
        syncStatus: true,
        lastSeenAt: true,
        lastSyncAt: true,
        lastReportedAt: true,
        pendingOrdersCount: true,
        revokedAt: true,
        createdAt: true,
        tenant: { select: { slug: true, name: true } },
        outlet: { select: { slug: true, name: true } },
      },
    }),
    prisma.device.count({ where }),
    prisma.tenant.findMany({
      orderBy: { name: "asc" },
      select: { slug: true, name: true },
    }),
    prisma.outlet.findMany({
      ...(query.tenantSlug ? { where: { tenant: { slug: query.tenantSlug } } } : {}),
      orderBy: { name: "asc" },
      select: {
        slug: true,
        name: true,
        tenant: { select: { slug: true } },
      },
    }),
  ]);

  return {
    devices,
    filters: {
      tenants,
      outlets: outlets.map((o) => ({
        slug: o.slug,
        name: o.name,
        tenantSlug: o.tenant.slug,
      })),
    },
    pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
  };
}

export async function getAdminDeviceDetails(slug: string) {
  const device = await prisma.device.findUnique({
    where: { slug },
    select: {
      deviceId: true,
      slug: true,
      tenantId: true,
      outletId: true,
      name: true,
      platform: true,
      appVersion: true,
      syncStatus: true,
      lastSeenAt: true,
      lastSyncAt: true,
      lastReportedAt: true,
      pendingOrdersCount: true,
      recentSyncErrors: true,
      revokedAt: true,
      createdAt: true,
      tenant: { select: { slug: true, name: true, planId: true, status: true } },
      outlet: { select: { slug: true, name: true, address: true } },
    },
  });

  if (!device) {
    throw new AppError("Terminal not found", 404);
  }

  const auditEvents = await prisma.auditLog.findMany({
    where: {
      tenantId: device.tenantId,
      OR: [{ entitySlug: device.slug }, { deviceId: device.deviceId }],
    },
    orderBy: { auditId: "desc" },
    take: 20,
    select: {
      slug: true,
      action: true,
      severity: true,
      reason: true,
      createdAt: true,
      actor: { select: { slug: true, name: true, role: true } },
    },
  });

  return {
    slug: device.slug,
    name: device.name,
    platform: device.platform,
    appVersion: device.appVersion,
    syncStatus: device.syncStatus,
    lastSeenAt: device.lastSeenAt,
    lastSyncAt: device.lastSyncAt,
    lastReportedAt: device.lastReportedAt,
    pendingOrdersCount: device.pendingOrdersCount,
    recentSyncErrors: device.recentSyncErrors,
    revokedAt: device.revokedAt,
    createdAt: device.createdAt,
    tenant: device.tenant,
    outlet: device.outlet,
    auditHistory: auditEvents,
  };
}

export async function revokeAdminDevice(params: {
  slug: string;
  actorUserId: string;
  actorRole: UserRole;
  reason: string;
}) {
  const existing = await prisma.device.findUnique({
    where: { slug: params.slug },
    include: {
      tenant: { select: { slug: true, name: true } },
      outlet: { select: { slug: true, name: true } },
    },
  });

  if (!existing) {
    throw new AppError("Terminal not found", 404);
  }

  if (existing.revokedAt) {
    throw new AppError("Terminal is already revoked", 409);
  }

  const now = new Date();

  const updated = await prisma.device.update({
    where: { deviceId: existing.deviceId },
    data: {
      revokedAt: now,
      syncStatus: "revoked",
    },
    select: {
      slug: true,
      name: true,
      syncStatus: true,
      revokedAt: true,
    },
  });

  await prisma.refreshToken.updateMany({
    where: {
      tenantId: existing.tenantId,
      deviceId: existing.deviceId,
      revokedAt: null,
    },
    data: { revokedAt: now },
  });

  await auditService.recordAuditEvent({
    tenantId: existing.tenantId,
    ...(existing.outletId ? { outletId: existing.outletId } : {}),
    userId: params.actorUserId,
    role: params.actorRole,
    deviceId: existing.deviceId,
    action: "device.revoke",
    entity: "device",
    entityId: existing.deviceId,
    entitySlug: existing.slug,
    before: { syncStatus: existing.syncStatus, revokedAt: null },
    after: {
      syncStatus: "revoked",
      revokedAt: now.toISOString(),
      revokedByAdmin: true,
      terminalName: existing.name,
      tenantSlug: existing.tenant.slug,
      outletSlug: existing.outlet?.slug ?? null,
    },
    reason: params.reason,
    severity: "warning",
  });

  return updated;
}
