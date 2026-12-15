import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
  resolveAllowedSort,
  type SortOrder,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import { prisma } from "@/lib/dbConnect.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { hashSecret } from "@/utils/password.js";
import { generateSlug } from "@/utils/slug.js";
import type { Prisma, UserRole } from "../../../../generated/prisma/client.js";

const DEFAULT_PLANS = [
  {
    planId: "starter",
    name: "Starter",
    priceNpr: 1500,
    maxBranches: 1,
    maxStaff: 6,
    features: ["Offline POS Billing", "Daily Sales Summary", "VAT Receipts"],
  },
  {
    planId: "growth",
    name: "Growth",
    priceNpr: 2500,
    maxBranches: 3,
    maxStaff: 20,
    features: [
      "Everything in Starter",
      "Fonepay QR Reconciliation",
      "Inventory & Recipes",
      "Multi-Branch Sync",
    ],
  },
  {
    planId: "pro",
    name: "Pro",
    priceNpr: 4500,
    maxBranches: 10,
    maxStaff: 100,
    features: [
      "Everything in Growth",
      "Advanced Audit & Fraud Alerts",
      "Custom Feature Overrides",
      "Priority Support",
    ],
  },
];

const DEFAULT_SETTINGS = {
  supportEmail: "support@brezza.np",
  supportPhone: "+977-1-5550199",
  maintenanceNotice: "",
  minSupportedAppVersion: "1.0.0",
  gracePeriodDays: 7,
};

async function ensureDefaultPlans() {
  const count = await prisma.platformPlan.count();
  if (count === 0) {
    await prisma.platformPlan.createMany({
      data: DEFAULT_PLANS,
      skipDuplicates: true,
    });
  }
}

export async function getAdminCafeDetail(slug: string) {
  await ensureDefaultPlans();

  const tenant = await prisma.tenant.findFirst({
    where: { slug },
    include: {
      outlets: {
        orderBy: { createdAt: "asc" },
        select: {
          slug: true,
          name: true,
          address: true,
          vatRateBp: true,
          serviceChargeBp: true,
          createdAt: true,
        },
      },
      devices: {
        orderBy: { createdAt: "desc" },
        select: {
          slug: true,
          name: true,
          platform: true,
          appVersion: true,
          lastSeenAt: true,
          lastSyncAt: true,
          pendingOrdersCount: true,
          revokedAt: true,
          outlet: { select: { slug: true, name: true } },
        },
      },
      users: {
        where: { role: "owner", deletedAt: null },
        take: 1,
        select: {
          slug: true,
          name: true,
          email: true,
          phone: true,
          isVerified: true,
          status: true,
        },
      },
      subscriptionPayments: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          slug: true,
          planId: true,
          amountNpr: true,
          paymentMethod: true,
          referenceNo: true,
          periodStart: true,
          periodEnd: true,
          notes: true,
          createdAt: true,
        },
      },
    },
  });

  if (!tenant) {
    throw new AppError("Café not found", 404);
  }

  const activity = await prisma.auditLog.findMany({
    where: { tenantId: tenant.tenantId },
    orderBy: { createdAt: "desc" },
    take: 25,
    select: {
      slug: true,
      action: true,
      entity: true,
      severity: true,
      reason: true,
      createdAt: true,
      actor: { select: { slug: true, name: true, role: true } },
    },
  });

  const owner = tenant.users[0] ?? null;

  return {
    slug: tenant.slug,
    name: tenant.name,
    panVatNo: tenant.panVatNo,
    planId: tenant.planId,
    status: tenant.status,
    trialEndsAt: tenant.trialEndsAt,
    subscriptionEndsAt: tenant.subscriptionEndsAt,
    createdAt: tenant.createdAt,
    owner: owner
      ? {
          ...owner,
          invitationStatus: owner.isVerified ? "Accepted" : "Pending",
        }
      : null,
    onboarding: {
      accountCreated: true,
      branchAdded: tenant.outlets.length > 0,
      ownerAccepted: Boolean(owner?.isVerified),
      terminalRegistered: tenant.devices.some((d) => !d.revokedAt),
    },
    outlets: tenant.outlets,
    devices: tenant.devices,
    payments: tenant.subscriptionPayments,
    activity,
  };
}

export async function addCafeBranch(params: {
  slug: string;
  name: string;
  address?: string | undefined;
  actorUserId: string;
  actorRole: UserRole;
}) {
  await ensureDefaultPlans();
  const tenant = await prisma.tenant.findFirst({
    where: { slug: params.slug },
    include: { _count: { select: { outlets: true } } },
  });

  if (!tenant) {
    throw new AppError("Café not found", 404);
  }

  const plan = await prisma.platformPlan.findUnique({
    where: { planId: tenant.planId },
  });
  if (plan && tenant._count.outlets >= plan.maxBranches) {
    throw new AppError(
      `${plan.name} plan allows up to ${plan.maxBranches} branch(es). Upgrade the plan first.`,
      400,
    );
  }

  const outlet = await prisma.outlet.create({
    data: {
      slug: generateSlug("out", params.name),
      tenantId: tenant.tenantId,
      name: params.name,
      address: params.address ?? null,
    },
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    outletId: outlet.outletId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "outlet.created_by_admin",
    entity: "outlet",
    entityId: outlet.outletId,
    entitySlug: outlet.slug,
    after: { name: outlet.name, address: outlet.address },
    reason: "Authorized branch added by Platform Admin",
    severity: "notice",
  });

  return {
    slug: outlet.slug,
    name: outlet.name,
    address: outlet.address,
  };
}

export async function resendCafeInvite(params: {
  slug: string;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: params.slug },
    include: {
      users: { where: { role: "owner", deletedAt: null }, take: 1 },
    },
  });

  if (!tenant || !tenant.users[0]) {
    throw new AppError("Café owner not found", 404);
  }

  const owner = tenant.users[0];

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "tenant.invite_resent",
    entity: "user",
    entityId: owner.userId,
    entitySlug: owner.slug,
    after: { ownerEmail: owner.email },
    reason: "Owner invitation resent by Platform Admin",
    severity: "info",
  });

  return { sentTo: owner.email ?? owner.name };
}

export async function listPlatformPlans() {
  await ensureDefaultPlans();
  return prisma.platformPlan.findMany({
    orderBy: { priceNpr: "asc" },
  });
}

export async function createPlatformPlan(params: {
  planId: string;
  name: string;
  priceNpr: number;
  maxBranches: number;
  maxStaff: number;
  features: string[];
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}) {
  await ensureDefaultPlans();
  const existing = await prisma.platformPlan.findUnique({
    where: { planId: params.planId },
  });
  if (existing) {
    throw new AppError(`Plan "${params.planId}" already exists`, 409);
  }

  const created = await prisma.platformPlan.create({
    data: {
      planId: params.planId,
      name: params.name,
      priceNpr: params.priceNpr,
      maxBranches: params.maxBranches,
      maxStaff: params.maxStaff,
      features: params.features,
    },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.plan_created",
    entity: "platform_plan",
    entitySlug: created.planId,
    after: {
      name: created.name,
      priceNpr: created.priceNpr,
      maxBranches: created.maxBranches,
      maxStaff: created.maxStaff,
    },
    severity: "notice",
  });

  return created;
}

export async function updatePlatformPlan(params: {
  planId: string;
  name?: string;
  priceNpr?: number;
  maxBranches?: number;
  maxStaff?: number;
  features?: string[];
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}) {
  await ensureDefaultPlans();
  const existing = await prisma.platformPlan.findUnique({
    where: { planId: params.planId },
  });
  if (!existing) {
    throw new AppError("Plan not found", 404);
  }

  const updated = await prisma.platformPlan.update({
    where: { planId: params.planId },
    data: {
      ...(params.name !== undefined ? { name: params.name } : {}),
      ...(params.priceNpr !== undefined ? { priceNpr: params.priceNpr } : {}),
      ...(params.maxBranches !== undefined
        ? { maxBranches: params.maxBranches }
        : {}),
      ...(params.maxStaff !== undefined ? { maxStaff: params.maxStaff } : {}),
      ...(params.features !== undefined ? { features: params.features } : {}),
    },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.plan_updated",
    entity: "platform_plan",
    entitySlug: updated.planId,
    before: {
      priceNpr: existing.priceNpr,
      maxBranches: existing.maxBranches,
      maxStaff: existing.maxStaff,
    },
    after: {
      priceNpr: updated.priceNpr,
      maxBranches: updated.maxBranches,
      maxStaff: updated.maxStaff,
    },
    severity: "notice",
  });

  return updated;
}

const SUPPORT_SORT_FIELDS = {
  createdAt: "createdAt",
  status: "status",
  issue: "issue",
} as const;

export async function listSupportCases(
  query: {
    page?: number;
    pageSize?: number | undefined;
    search?: string | undefined;
    sortBy?: string | undefined;
    sortOrder?: SortOrder | undefined;
    status?: string | undefined;
  } = {},
) {
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: query.page, pageSize: query.pageSize },
    { pageSize: 20 },
  );
  const { field, order } = resolveAllowedSort(
    query.sortBy,
    query.sortOrder,
    SUPPORT_SORT_FIELDS,
    "createdAt",
    "desc",
  );
  const search = normalizeSearchText(query.search);

  const where: Prisma.SupportCaseWhereInput = {
    ...(query.status && query.status !== "all" ? { status: query.status as "open" | "investigating" | "resolved" } : {}),
    ...(search
      ? {
          OR: [
            { issue: { contains: search, mode: "insensitive" } },
            { notes: { contains: search, mode: "insensitive" } },
            { branchName: { contains: search, mode: "insensitive" } },
            { tenant: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [cases, totalItems, totalAll, openCount, resolvedCount] = await Promise.all([
    prisma.supportCase.findMany({
      where,
      orderBy: [{ [field]: order }, { caseId: "asc" }],
      skip,
      take,
      include: {
        tenant: { select: { slug: true, name: true } },
        assignedTo: { select: { slug: true, name: true, role: true } },
      },
    }),
    prisma.supportCase.count({ where }),
    prisma.supportCase.count(),
    prisma.supportCase.count({ where: { status: { in: ["open", "investigating"] } } }),
    prisma.supportCase.count({ where: { status: "resolved" } }),
  ]);

  return {
    items: cases.map((c) => ({
      slug: c.slug,
      tenant: c.tenant,
      branchName: c.branchName,
      deviceSlug: c.deviceSlug,
      issue: c.issue,
      notes: c.notes,
      status: c.status,
      sessionReason: c.sessionReason,
      sessionExpiresAt: c.sessionExpiresAt,
      assignedTo: c.assignedTo,
      createdAt: c.createdAt,
    })),
    pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
    summary: {
      totalCases: totalAll,
      openCount,
      resolvedCount,
    },
  };
}

export async function createSupportCase(params: {
  tenantSlug: string;
  branchName?: string;
  deviceSlug?: string;
  issue: string;
  notes?: string;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: params.tenantSlug },
  });
  if (!tenant) {
    throw new AppError("Café not found", 404);
  }

  const created = await prisma.supportCase.create({
    data: {
      slug: generateSlug("sup", params.issue),
      tenantId: tenant.tenantId,
      branchName: params.branchName ?? null,
      deviceSlug: params.deviceSlug ?? null,
      issue: params.issue,
      notes: params.notes ?? null,
      status: "open",
      assignedToId: params.actorUserId,
    },
    include: {
      tenant: { select: { slug: true, name: true } },
    },
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "support.case_created",
    entity: "support_case",
    entityId: created.caseId,
    entitySlug: created.slug,
    after: {
      issue: created.issue,
      branchName: created.branchName,
      deviceSlug: created.deviceSlug,
    },
    severity: "info",
  });

  return created;
}

export async function startSupportSession(params: {
  caseSlug: string;
  reason: string;
  durationMinutes: number;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const existing = await prisma.supportCase.findFirst({
    where: { slug: params.caseSlug },
    include: { tenant: { select: { slug: true, name: true } } },
  });

  if (!existing) {
    throw new AppError("Support case not found", 404);
  }

  const expiresAt = new Date(Date.now() + params.durationMinutes * 60 * 1000);

  const updated = await prisma.supportCase.update({
    where: { caseId: existing.caseId },
    data: {
      status: "investigating",
      sessionReason: params.reason,
      sessionExpiresAt: expiresAt,
      assignedToId: params.actorUserId,
    },
  });

  await auditService.recordAuditEvent({
    tenantId: existing.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "support.session_started",
    entity: "support_case",
    entityId: existing.caseId,
    entitySlug: existing.slug,
    after: {
      tenantSlug: existing.tenant.slug,
      expiresAt: expiresAt.toISOString(),
      durationMinutes: params.durationMinutes,
    },
    reason: params.reason,
    severity: "warning",
  });

  return {
    slug: updated.slug,
    status: updated.status,
    sessionReason: updated.sessionReason,
    sessionExpiresAt: updated.sessionExpiresAt,
  };
}

const ADMIN_USER_SORT_FIELDS = {
  name: "name",
  email: "email",
  role: "role",
  createdAt: "createdAt",
} as const;

export async function listAdminUsers(
  query: {
    page?: number;
    pageSize?: number | undefined;
    search?: string | undefined;
    sortBy?: string | undefined;
    sortOrder?: SortOrder | undefined;
  } = {},
) {
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: query.page, pageSize: query.pageSize },
    { pageSize: 20 },
  );
  const { field, order } = resolveAllowedSort(
    query.sortBy,
    query.sortOrder,
    ADMIN_USER_SORT_FIELDS,
    "createdAt",
    "desc",
  );
  const search = normalizeSearchText(query.search);

  const where: Prisma.UserWhereInput = {
    role: { in: ["platform_admin", "admin"] },
    deletedAt: null,
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, totalItems] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: [{ [field]: order }, { userId: "asc" }],
      skip,
      take,
      select: {
        slug: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  return {
    items,
    pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
  };
}

export async function inviteAdminUser(params: {
  name: string;
  email: string;
  role: "platform_admin" | "admin";
  password: string;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}) {
  const email = params.email.toLowerCase();
  const existing = await prisma.user.findFirst({
    where: { email, deletedAt: null },
  });
  if (existing) {
    throw new AppError("An account with this email already exists", 409);
  }

  const passwordHash = await hashSecret(params.password);
  const created = await prisma.user.create({
    data: {
      slug: generateSlug("adm", params.name),
      tenantId: params.actorTenantId,
      name: params.name,
      email,
      role: params.role,
      passwordHash,
      isActive: true,
      isVerified: true,
      status: "active",
    },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "admin_user.invited",
    entity: "user",
    entityId: created.userId,
    entitySlug: created.slug,
    after: { name: created.name, email: created.email, role: created.role },
    severity: "notice",
  });

  return {
    slug: created.slug,
    name: created.name,
    email: created.email,
    role: created.role,
    isActive: created.isActive,
    status: created.status,
  };
}

export async function updateAdminUserStatus(params: {
  slug: string;
  isActive: boolean;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}) {
  const target = await prisma.user.findFirst({
    where: {
      slug: params.slug,
      role: { in: ["platform_admin", "admin"] },
      deletedAt: null,
    },
  });
  if (!target) {
    throw new AppError("Admin user not found", 404);
  }
  if (target.userId === params.actorUserId && !params.isActive) {
    throw new AppError("You cannot disable your own account", 400);
  }

  const updated = await prisma.user.update({
    where: { userId: target.userId },
    data: {
      isActive: params.isActive,
      status: params.isActive ? "active" : "inactive",
    },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: params.isActive
      ? "admin_user.activated"
      : "admin_user.disabled",
    entity: "user",
    entityId: target.userId,
    entitySlug: target.slug,
    before: { isActive: target.isActive },
    after: { isActive: updated.isActive },
    severity: params.isActive ? "notice" : "warning",
  });

  return {
    slug: updated.slug,
    isActive: updated.isActive,
    status: updated.status,
  };
}

export async function getPlatformSettings() {
  const record = await prisma.platformSetting.findUnique({
    where: { key: "global" },
  });
  return (record?.value as typeof DEFAULT_SETTINGS | undefined) ?? DEFAULT_SETTINGS;
}

export async function updatePlatformSettings(params: {
  settings: Partial<typeof DEFAULT_SETTINGS>;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}) {
  const current = await getPlatformSettings();
  const next = { ...current, ...params.settings };

  await prisma.platformSetting.upsert({
    where: { key: "global" },
    create: { key: "global", value: next },
    update: { value: next },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.settings_updated",
    entity: "platform_settings",
    entitySlug: "global",
    before: current,
    after: next,
    severity: "notice",
  });

  return next;
}

export async function getPlatformMonitoring() {
  const dbStart = performance.now();
  let dbStatus: "healthy" | "degraded" = "healthy";
  let dbLatencyMs = 0;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Math.round((performance.now() - dbStart) * 100) / 100;
  } catch {
    dbStatus = "degraded";
  }

  const [
    tenantsTotal,
    activeTenants,
    outletsTotal,
    devicesTotal,
    openSupportCases,
    syncConflictsOpen,
    paymentJobsFailed,
  ] = await Promise.all([
    prisma.tenant.count(),
    prisma.tenant.count({ where: { status: "active" } }),
    prisma.outlet.count(),
    prisma.device.count({ where: { revokedAt: null } }),
    prisma.supportCase.count({ where: { status: { in: ["open", "investigating"] } } }),
    prisma.syncConflict.count({ where: { status: "open" } }),
    prisma.paymentJob.count({ where: { status: "dead_letter" } }),
  ]);

  const emailCfg = await getPlatformEmailConfig();

  const mem = process.memoryUsage();
  return {
    collectedAt: new Date().toISOString(),
    environment: process.env.NODE_ENV ?? "development",
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    memory: {
      heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
      rssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
    },
    services: {
      api: { status: "healthy" as const },
      postgres: { status: dbStatus, latencyMs: dbLatencyMs },
      redis: { status: "not_configured" as const },
      email: {
        status:
          emailCfg.provider !== "none" && Boolean(emailCfg.host) && Boolean(emailCfg.fromEmail)
            ? ("configured" as const)
            : ("not_configured" as const),
      },
    },
    counts: {
      tenantsTotal,
      activeTenants,
      outletsTotal,
      devicesTotal,
      openSupportCases,
      syncConflictsOpen,
      paymentJobsFailed,
    },
  };
}

export interface PlatformPromotionRecord {
  id: string;
  code: string;
  discountType: "percentage_bps" | "fixed_paisa";
  value: number;
  billingInterval: "all" | "monthly" | "yearly";
  maxRedemptions: number | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
}

export async function listPlatformPromotions(): Promise<PlatformPromotionRecord[]> {
  const record = await prisma.platformSetting.findUnique({
    where: { key: "promotions" },
  });
  return Array.isArray(record?.value)
    ? (record.value as unknown as PlatformPromotionRecord[])
    : [];
}

export async function createPlatformPromotion(params: {
  code: string;
  discountType: "percentage_bps" | "fixed_paisa";
  value: number;
  billingInterval: "all" | "monthly" | "yearly";
  maxRedemptions?: number | null | undefined;
  expiresAt?: string | null | undefined;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}): Promise<PlatformPromotionRecord> {
  const normalizedCode = params.code.trim().toUpperCase();
  if (params.discountType === "percentage_bps" && params.value > 10000) {
    throw new AppError("Percentage discount cannot exceed 100% (10000 bps)", 400, "INVALID_DISCOUNT");
  }
  const current = await listPlatformPromotions();
  if (current.some((p) => p.code === normalizedCode)) {
    throw new AppError("Promotion code already exists", 409, "PROMO_CODE_EXISTS");
  }

  const created: PlatformPromotionRecord = {
    id: `promo-${crypto.randomUUID().slice(0, 8)}`,
    code: normalizedCode,
    discountType: params.discountType,
    value: params.value,
    billingInterval: params.billingInterval,
    maxRedemptions: params.maxRedemptions ?? null,
    expiresAt: params.expiresAt ?? null,
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  const next = [created, ...current];
  await prisma.platformSetting.upsert({
    where: { key: "promotions" },
    create: { key: "promotions", value: next as unknown as Prisma.InputJsonValue },
    update: { value: next as unknown as Prisma.InputJsonValue },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.promotion_created",
    entity: "platform_promotions",
    entitySlug: created.id,
    after: { code: created.code, discountType: created.discountType, value: created.value },
    severity: "notice",
  });

  return created;
}

export async function togglePlatformPromotion(params: {
  id: string;
  isActive: boolean;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}): Promise<PlatformPromotionRecord> {
  const current = await listPlatformPromotions();
  const idx = current.findIndex((p) => p.id === params.id);
  if (idx === -1) {
    throw new AppError("Promotion not found", 404, "PROMOTION_NOT_FOUND");
  }
  const updated: PlatformPromotionRecord = {
    ...current[idx]!,
    isActive: params.isActive,
  };
  const next = [...current];
  next[idx] = updated;

  await prisma.platformSetting.upsert({
    where: { key: "promotions" },
    create: { key: "promotions", value: next as unknown as Prisma.InputJsonValue },
    update: { value: next as unknown as Prisma.InputJsonValue },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.promotion_toggled",
    entity: "platform_promotions",
    entitySlug: updated.id,
    after: { code: updated.code, isActive: updated.isActive },
    severity: "notice",
  });

  return updated;
}

export interface PlatformAnnouncementRecord {
  id: string;
  title: string;
  message: string;
  audience: "all" | "trial" | "active" | "past_due";
  severity: "info" | "warning" | "maintenance";
  status: "draft" | "published";
  expiresAt: string | null;
  createdAt: string;
  publishedAt: string | null;
}

export async function listPlatformAnnouncements(): Promise<PlatformAnnouncementRecord[]> {
  const record = await prisma.platformSetting.findUnique({
    where: { key: "announcements" },
  });
  return Array.isArray(record?.value)
    ? (record.value as unknown as PlatformAnnouncementRecord[])
    : [];
}

export async function createPlatformAnnouncement(params: {
  title: string;
  message: string;
  audience: "all" | "trial" | "active" | "past_due";
  severity: "info" | "warning" | "maintenance";
  expiresAt?: string | null | undefined;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}): Promise<PlatformAnnouncementRecord> {
  const current = await listPlatformAnnouncements();
  const created: PlatformAnnouncementRecord = {
    id: `ann-${crypto.randomUUID().slice(0, 8)}`,
    title: params.title,
    message: params.message,
    audience: params.audience,
    severity: params.severity,
    status: "draft",
    expiresAt: params.expiresAt ?? null,
    createdAt: new Date().toISOString(),
    publishedAt: null,
  };
  const next = [created, ...current];
  await prisma.platformSetting.upsert({
    where: { key: "announcements" },
    create: { key: "announcements", value: next as unknown as Prisma.InputJsonValue },
    update: { value: next as unknown as Prisma.InputJsonValue },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.announcement_created",
    entity: "platform_announcements",
    entitySlug: created.id,
    after: { title: created.title, audience: created.audience },
    severity: "info",
  });

  return created;
}

export async function publishPlatformAnnouncement(params: {
  id: string;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}): Promise<PlatformAnnouncementRecord> {
  const current = await listPlatformAnnouncements();
  const idx = current.findIndex((a) => a.id === params.id);
  if (idx === -1) {
    throw new AppError("Announcement not found", 404, "ANNOUNCEMENT_NOT_FOUND");
  }
  const updated: PlatformAnnouncementRecord = {
    ...current[idx]!,
    status: "published",
    publishedAt: new Date().toISOString(),
  };
  const next = [...current];
  next[idx] = updated;

  await prisma.platformSetting.upsert({
    where: { key: "announcements" },
    create: { key: "announcements", value: next as unknown as Prisma.InputJsonValue },
    update: { value: next as unknown as Prisma.InputJsonValue },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.announcement_published",
    entity: "platform_announcements",
    entitySlug: updated.id,
    after: { title: updated.title, status: "published" },
    severity: "notice",
  });

  return updated;
}

export interface PlatformEmailTemplate {
  key: string;
  name: string;
  subject: string;
  enabled: boolean;
}

export interface PlatformEmailConfigPublic {
  provider: "none" | "smtp" | "google_smtp" | "mailtrap";
  host: string;
  port: number;
  fromName: string;
  fromEmail: string;
  username: string;
  hasSecret: boolean;
  templates: PlatformEmailTemplate[];
}

const DEFAULT_EMAIL_TEMPLATES: PlatformEmailTemplate[] = [
  { key: "owner_invite", name: "Tenant Owner Invitation", subject: "Welcome to Brezza ChiyaPOS — Activate your café", enabled: true },
  { key: "invoice_issued", name: "SaaS Invoice Issued", subject: "Your Brezza ChiyaPOS subscription invoice", enabled: true },
  { key: "payment_confirmed", name: "SaaS Payment Confirmed", subject: "Payment received for your Brezza ChiyaPOS subscription", enabled: true },
  { key: "trial_expiring", name: "Trial Expiring Reminder", subject: "Your Brezza ChiyaPOS trial ends soon", enabled: true },
];

export async function getPlatformEmailConfig(): Promise<PlatformEmailConfigPublic> {
  const record = await prisma.platformSetting.findUnique({
    where: { key: "email_config" },
  });
  const stored = (record?.value ?? {}) as Record<string, unknown>;
  return {
    provider: (stored.provider as PlatformEmailConfigPublic["provider"]) ?? "none",
    host: typeof stored.host === "string" ? stored.host : "",
    port: typeof stored.port === "number" ? stored.port : 587,
    fromName: typeof stored.fromName === "string" ? stored.fromName : "Brezza ChiyaPOS",
    fromEmail: typeof stored.fromEmail === "string" ? stored.fromEmail : "",
    username: typeof stored.username === "string" ? stored.username : "",
    hasSecret: Boolean(stored.secretHash),
    templates: Array.isArray(stored.templates)
      ? (stored.templates as PlatformEmailTemplate[])
      : DEFAULT_EMAIL_TEMPLATES,
  };
}

export async function updatePlatformEmailConfig(params: {
  provider: "none" | "smtp" | "google_smtp" | "mailtrap";
  host: string;
  port: number;
  fromName: string;
  fromEmail: string;
  username: string;
  secret?: string | undefined;
  templates?: PlatformEmailTemplate[] | undefined;
  actorUserId: string;
  actorTenantId: string;
  actorRole: UserRole;
}): Promise<PlatformEmailConfigPublic> {
  const existing = await prisma.platformSetting.findUnique({
    where: { key: "email_config" },
  });
  const prev = (existing?.value ?? {}) as Record<string, unknown>;
  const hasNewSecret = Boolean(params.secret && params.secret.trim().length > 0);
  const nextStored = {
    provider: params.provider,
    host: params.host,
    port: params.port,
    fromName: params.fromName,
    fromEmail: params.fromEmail,
    username: params.username,
    secretHash: hasNewSecret ? "configured_masked" : (prev.secretHash ?? null),
    templates: params.templates ?? (Array.isArray(prev.templates) ? prev.templates : DEFAULT_EMAIL_TEMPLATES),
  };

  await prisma.platformSetting.upsert({
    where: { key: "email_config" },
    create: { key: "email_config", value: nextStored as unknown as Prisma.InputJsonValue },
    update: { value: nextStored as unknown as Prisma.InputJsonValue },
  });

  await auditService.recordAuditEvent({
    tenantId: params.actorTenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "platform.email_config_updated",
    entity: "platform_email_config",
    entitySlug: "email_config",
    after: {
      provider: nextStored.provider,
      host: nextStored.host,
      port: nextStored.port,
      fromEmail: nextStored.fromEmail,
      hasSecret: Boolean(nextStored.secretHash),
    },
    severity: "notice",
  });

  return getPlatformEmailConfig();
}
