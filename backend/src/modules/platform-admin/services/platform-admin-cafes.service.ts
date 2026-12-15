import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
  resolveAllowedSort,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import { prisma } from "@/lib/dbConnect.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { hasActiveSecurityOrLegalBlock } from "../lifecycle/lifecycle.service.js";
import { hashSecret } from "@/utils/password.js";
import { generateSlug } from "@/utils/slug.js";
import type { Prisma, UserRole } from "../../../../generated/prisma/client.js";
import type {
  ListAdminActivityQuery,
  ListAdminCafesQuery,
  OnboardCafeBody,
  RecordPaymentBody,
  UpdateSubscriptionBody,
} from "../schema/platform-admin.schema.js";

const CAFE_SORT_FIELDS = {
  name: "name",
  planId: "planId",
  status: "status",
  createdAt: "createdAt",
} as const;

export async function listAdminCafes(query: ListAdminCafesQuery) {
  const search = normalizeSearchText(query.search);
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: query.page, pageSize: query.pageSize ?? query.limit },
    { pageSize: 20 },
  );
  const { field, order } = resolveAllowedSort(
    query.sortBy,
    query.sortOrder,
    CAFE_SORT_FIELDS,
    "createdAt",
    "desc",
  );

  const where: Prisma.TenantWhereInput = {
    ...(query.status ? { status: query.status } : {}),
    ...(query.planId ? { planId: query.planId } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { slug: { contains: search, mode: "insensitive" } },
            { panVatNo: { contains: search, mode: "insensitive" } },
            {
              users: {
                some: {
                  role: "owner",
                  OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                  ],
                },
              },
            },
          ],
        }
      : {}),
  };

  const [tenants, totalItems] = await Promise.all([
    prisma.tenant.findMany({
      where,
      orderBy: [{ [field]: order }, { tenantId: "asc" }],
      skip,
      take,
      include: {
        _count: {
          select: {
            outlets: true,
            devices: { where: { revokedAt: null } },
            users: { where: { deletedAt: null } },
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
          },
        },
        subscriptionPayments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            slug: true,
            amountNpr: true,
            paymentMethod: true,
            periodEnd: true,
            createdAt: true,
          },
        },
      },
    }),
    prisma.tenant.count({ where }),
  ]);

  return {
    items: tenants.map((tenant) => ({
      slug: tenant.slug,
      name: tenant.name,
      panVatNo: tenant.panVatNo,
      planId: tenant.planId,
      status: tenant.status,
      trialEndsAt: tenant.trialEndsAt,
      subscriptionEndsAt: tenant.subscriptionEndsAt,
      createdAt: tenant.createdAt,
      counts: {
        outlets: tenant._count.outlets,
        devices: tenant._count.devices,
        users: tenant._count.users,
      },
      owner: tenant.users[0] ?? null,
      latestPayment: tenant.subscriptionPayments[0] ?? null,
    })),
    pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
  };
}

export async function onboardCafe(params: {
  body: OnboardCafeBody;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const email = params.body.ownerEmail.toLowerCase();
  const existingUser = await prisma.user.findFirst({
    where: { email, deletedAt: null },
  });

  if (existingUser) {
    throw new AppError("An account with this owner email already exists", 409);
  }

  const passwordHash = await hashSecret(params.body.ownerPassword);
  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

  const created = await prisma.$transaction(async (tx) => {
    const tenant = await tx.tenant.create({
      data: {
        slug: generateSlug("ten", params.body.businessName),
        name: params.body.businessName,
        panVatNo: params.body.panVatNo || null,
        planId: params.body.planId,
        status: "trial",
        trialEndsAt,
      },
    });

    const outlet = await tx.outlet.create({
      data: {
        slug: generateSlug("out", params.body.branchName),
        tenantId: tenant.tenantId,
        name: params.body.branchName,
        address: params.body.branchAddress || null,
      },
    });

    const owner = await tx.user.create({
      data: {
        slug: generateSlug("usr", params.body.ownerName),
        tenantId: tenant.tenantId,
        name: params.body.ownerName,
        email,
        phone: params.body.ownerPhone || null,
        role: "owner",
        passwordHash,
        isVerified: true,
      },
    });

    return { tenant, outlet, owner };
  });

  await auditService.recordAuditEvent({
    tenantId: created.tenant.tenantId,
    outletId: created.outlet.outletId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "tenant.onboarded",
    entity: "tenant",
    entityId: created.tenant.tenantId,
    entitySlug: created.tenant.slug,
    after: {
      name: created.tenant.name,
      planId: created.tenant.planId,
      branchName: created.outlet.name,
      ownerEmail: created.owner.email,
    },
    reason: "Onboarded by Platform Admin",
    severity: "notice",
  });

  return {
    slug: created.tenant.slug,
    name: created.tenant.name,
    planId: created.tenant.planId,
    status: created.tenant.status,
    trialEndsAt: created.tenant.trialEndsAt,
    outlet: {
      slug: created.outlet.slug,
      name: created.outlet.name,
    },
    owner: {
      slug: created.owner.slug,
      name: created.owner.name,
      email: created.owner.email,
    },
  };
}

export async function updateCafeSubscription(params: {
  slug: string;
  body: UpdateSubscriptionBody;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const existing = await prisma.tenant.findFirst({
    where: { slug: params.slug },
  });

  if (!existing) {
    throw new AppError("Café not found", 404);
  }

  const updated = await prisma.tenant.update({
    where: { tenantId: existing.tenantId },
    data: {
      planId: params.body.planId,
      status: params.body.status,
      ...(params.body.trialEndsAt !== undefined
        ? {
            trialEndsAt: params.body.trialEndsAt
              ? new Date(params.body.trialEndsAt)
              : null,
          }
        : {}),
      ...(params.body.subscriptionEndsAt !== undefined
        ? {
            subscriptionEndsAt: params.body.subscriptionEndsAt
              ? new Date(params.body.subscriptionEndsAt)
              : null,
          }
        : {}),
    },
  });

  const action =
    existing.status !== updated.status && updated.status === "suspended"
      ? "tenant.suspended"
      : existing.status !== updated.status && updated.status === "active"
        ? "tenant.activated"
        : "subscription.plan_updated";

  const severity = updated.status === "suspended" ? "warning" : "notice";

  await auditService.recordAuditEvent({
    tenantId: existing.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action,
    entity: "tenant",
    entityId: existing.tenantId,
    entitySlug: existing.slug,
    before: {
      planId: existing.planId,
      status: existing.status,
      trialEndsAt: existing.trialEndsAt?.toISOString() ?? null,
      subscriptionEndsAt: existing.subscriptionEndsAt?.toISOString() ?? null,
    },
    after: {
      planId: updated.planId,
      status: updated.status,
      trialEndsAt: updated.trialEndsAt?.toISOString() ?? null,
      subscriptionEndsAt: updated.subscriptionEndsAt?.toISOString() ?? null,
    },
    reason: params.body.reason,
    severity,
  });

  return {
    slug: updated.slug,
    name: updated.name,
    planId: updated.planId,
    status: updated.status,
    trialEndsAt: updated.trialEndsAt,
    subscriptionEndsAt: updated.subscriptionEndsAt,
  };
}

export async function listCafePayments(slug: string) {
  const tenant = await prisma.tenant.findFirst({
    where: { slug },
    select: { tenantId: true, slug: true, name: true },
  });

  if (!tenant) {
    throw new AppError("Café not found", 404);
  }

  const payments = await prisma.subscriptionPayment.findMany({
    where: { tenantId: tenant.tenantId },
    orderBy: { createdAt: "desc" },
    include: {
      recordedBy: {
        select: { slug: true, name: true, role: true },
      },
    },
  });

  return {
    tenant: { slug: tenant.slug, name: tenant.name },
    payments: payments.map((p) => ({
      slug: p.slug,
      planId: p.planId,
      amountNpr: p.amountNpr,
      paymentMethod: p.paymentMethod,
      referenceNo: p.referenceNo,
      periodStart: p.periodStart,
      periodEnd: p.periodEnd,
      notes: p.notes,
      createdAt: p.createdAt,
      recordedBy: p.recordedBy,
    })),
  };
}

export async function recordCafePayment(params: {
  slug: string;
  body: RecordPaymentBody;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: params.slug },
  });

  if (!tenant) {
    throw new AppError("Café not found", 404);
  }

  const now = new Date();
  const baseStart =
    tenant.subscriptionEndsAt && tenant.subscriptionEndsAt > now
      ? new Date(tenant.subscriptionEndsAt)
      : now;
  const periodEnd = new Date(baseStart);
  periodEnd.setMonth(periodEnd.getMonth() + params.body.periodMonths);

  const result = await prisma.$transaction(async (tx) => {
    const payment = await tx.subscriptionPayment.create({
      data: {
        slug: generateSlug("pay", tenant.name),
        tenantId: tenant.tenantId,
        planId: params.body.planId,
        amountNpr: params.body.amountNpr,
        paymentMethod: params.body.paymentMethod,
        referenceNo: params.body.referenceNo || null,
        periodStart: baseStart,
        periodEnd,
        notes: params.body.notes || null,
        recordedById: params.actorUserId,
      },
    });

    // BREZZA-BUSINESS-LOGIC-FINAL-001 §5: Never automatically lift security/legal blocks
    // or manualSecurityHold when a subscription payment succeeds.
    const activeSecurityHold =
      hasActiveSecurityOrLegalBlock(tenant.settings) ||
      (await tx.subscription.count({
        where: { tenantId: tenant.tenantId, manualSecurityHold: true },
      })) > 0;

    const updatedTenant = await tx.tenant.update({
      where: { tenantId: tenant.tenantId },
      data: {
        planId: params.body.planId,
        ...(activeSecurityHold ? {} : { status: "active" }),
        subscriptionEndsAt: periodEnd,
      },
    });

    return { payment, updatedTenant };
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "subscription.payment_recorded",
    entity: "subscription_payment",
    entityId: result.payment.paymentId,
    entitySlug: result.payment.slug,
    after: {
      planId: params.body.planId,
      amountNpr: params.body.amountNpr,
      paymentMethod: params.body.paymentMethod,
      referenceNo: params.body.referenceNo ?? null,
      periodEnd: periodEnd.toISOString(),
    },
    reason:
      params.body.notes ||
      `Recorded NPR ${params.body.amountNpr} (${params.body.periodMonths} mo)`,
    severity: "notice",
  });

  return {
    payment: {
      slug: result.payment.slug,
      planId: result.payment.planId,
      amountNpr: result.payment.amountNpr,
      paymentMethod: result.payment.paymentMethod,
      referenceNo: result.payment.referenceNo,
      periodStart: result.payment.periodStart,
      periodEnd: result.payment.periodEnd,
      createdAt: result.payment.createdAt,
    },
    tenant: {
      slug: result.updatedTenant.slug,
      planId: result.updatedTenant.planId,
      status: result.updatedTenant.status,
      subscriptionEndsAt: result.updatedTenant.subscriptionEndsAt,
    },
  };
}

export async function listAdminActivity(query: ListAdminActivityQuery) {
  const search = query.search?.trim();

  const logs = await prisma.auditLog.findMany({
    where: {
      ...(query.severity ? { severity: query.severity } : {}),
      ...(search
        ? {
            OR: [
              { action: { contains: search, mode: "insensitive" } },
              { entity: { contains: search, mode: "insensitive" } },
              { entitySlug: { contains: search, mode: "insensitive" } },
              { reason: { contains: search, mode: "insensitive" } },
              {
                actor: {
                  name: { contains: search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: query.limit,
    select: {
      slug: true,
      tenantId: true,
      action: true,
      entity: true,
      entitySlug: true,
      severity: true,
      reason: true,
      before: true,
      after: true,
      createdAt: true,
      actor: {
        select: { slug: true, name: true, role: true },
      },
    },
  });

  const tenantIds = [...new Set(logs.map((l) => l.tenantId))];
  const tenants = await prisma.tenant.findMany({
    where: { tenantId: { in: tenantIds } },
    select: { tenantId: true, slug: true, name: true },
  });
  const tenantMap = new Map(tenants.map((t) => [t.tenantId, t]));

  return logs.map((log) => {
    const tenant = tenantMap.get(log.tenantId);
    return {
      slug: log.slug,
      action: log.action,
      entity: log.entity,
      entitySlug: log.entitySlug,
      severity: log.severity,
      reason: log.reason,
      before: log.before,
      after: log.after,
      createdAt: log.createdAt,
      actor: log.actor,
      tenant: tenant ? { slug: tenant.slug, name: tenant.name } : null,
    };
  });
}
