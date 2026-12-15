import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
  resolveAllowedSort,
  type SortOrder,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import { prisma } from "@/lib/dbConnect.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { Prisma } from "../../../../generated/prisma/client.js";
import {
  computeMonthlyPlanCostPaisa,
  computeProrationQuote,
  FEATURE_REGISTRY,
  validatePlanFeatures,
} from "../domain/entitlements.js";

const DEFAULT_PLANS = [
  {
    code: "starter",
    name: "Starter",
    description: "Single-outlet café counter POS, cash/QR and receipts",
    displayOrder: 1,
    basePricePaisa: 200000n, // NPR 2,000
    outletUnitPricePaisa: 0n,
    includedOutlets: 1,
    maxOutlets: 1,
    maxStaff: 3,
    auditWindowDays: 30,
    features: {
      kds: false,
      tableManagement: false,
      inventory: false,
      multiOutlet: false,
      auditViewer: false,
      auditExport: false,
      supportAccessLog: false,
      tamperVerify: false,
    },
  },
  {
    code: "growth",
    name: "Growth",
    description: "Up to 3 outlets with KDS, tables, recipe inventory and audit",
    displayOrder: 2,
    basePricePaisa: 500000n, // NPR 5,000
    outletUnitPricePaisa: 0n,
    includedOutlets: 3,
    maxOutlets: 3,
    maxStaff: 15,
    auditWindowDays: 365,
    features: {
      kds: true,
      tableManagement: true,
      inventory: true,
      multiOutlet: false,
      auditViewer: true,
      auditExport: true,
      supportAccessLog: false,
      tamperVerify: false,
    },
  },
  {
    code: "pro",
    name: "Pro",
    description: "Unlimited outlets, central menu, transfers and full audit chain",
    displayOrder: 3,
    basePricePaisa: 800000n, // NPR 8,000 base + per-outlet
    outletUnitPricePaisa: 250000n,
    includedOutlets: 1,
    maxOutlets: null as number | null,
    maxStaff: null as number | null,
    auditWindowDays: 1825,
    features: {
      kds: true,
      tableManagement: true,
      inventory: true,
      multiOutlet: true,
      auditViewer: true,
      auditExport: true,
      supportAccessLog: true,
      tamperVerify: true,
    },
  },
] as const;

export async function ensureDefaultPlanCatalog() {
  for (const spec of Object.values(FEATURE_REGISTRY)) {
    await prisma.featureDefinition.upsert({
      where: { featureKey: spec.featureKey },
      update: {
        name: spec.name,
        description: spec.description,
        isImplemented: spec.isImplemented,
        requiresQualification: spec.requiresQualification,
      },
      create: {
        featureKey: spec.featureKey,
        name: spec.name,
        description: spec.description,
        valueType: spec.valueType,
        defaultValue: spec.defaultValue,
        isImplemented: spec.isImplemented,
        requiresQualification: spec.requiresQualification,
      },
    });
  }

  for (const def of DEFAULT_PLANS) {
    const existing = await prisma.plan.findUnique({ where: { code: def.code } });
    if (existing) continue;

    const now = new Date();
    const plan = await prisma.plan.create({
      data: {
        code: def.code,
        name: def.name,
        description: def.description,
        visibility: "public",
        displayOrder: def.displayOrder,
      },
    });

    const version = await prisma.planVersion.create({
      data: {
        planId: plan.planId,
        versionNumber: 1,
        status: "published",
        billingInterval: "monthly",
        pricingBasis: "flat_plus_outlet",
        basePricePaisa: def.basePricePaisa,
        outletUnitPricePaisa: def.outletUnitPricePaisa,
        includedOutlets: def.includedOutlets,
        maxOutlets: def.maxOutlets,
        maxStaff: def.maxStaff,
        trialDays: 14,
        graceDays: 7,
        auditWindowDays: def.auditWindowDays,
        currency: "NPR",
        effectiveAt: now,
        publishedAt: now,
      },
    });

    await prisma.planFeature.createMany({
      data: Object.entries(def.features).map(([featureKey, val]) => ({
        planVersionId: version.versionId,
        featureKey,
        value: val,
        isUnlimited: false,
      })),
    });
  }
}

export async function ensureTenantSubscriptionInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
) {
  const existing = await tx.subscription.findFirst({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    include: {
      planVersion: {
        include: { plan: true, features: true },
      },
    },
  });
  if (existing) return existing;

  // Serialize first-time lazy subscription provisioning per tenant to prevent concurrent P2002 races
  await tx.$executeRaw`
    SELECT "tenantId" FROM public.tenants
    WHERE "tenantId" = ${tenantId}::uuid
    FOR UPDATE
  `;

  const existingAfterLock = await tx.subscription.findFirst({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    include: {
      planVersion: {
        include: { plan: true, features: true },
      },
    },
  });
  if (existingAfterLock) return existingAfterLock;

  const tenant = await tx.tenant.findUniqueOrThrow({
    where: { tenantId },
    select: { planId: true, status: true, trialEndsAt: true, subscriptionEndsAt: true },
  });

  const planCode =
    tenant.planId === "pro" || tenant.planId === "enterprise"
      ? "pro"
      : tenant.planId === "growth"
        ? "growth"
        : "starter";

  const version = await tx.planVersion.findFirst({
    where: { status: "published", plan: { code: planCode } },
    orderBy: { versionNumber: "desc" },
  });
  if (!version) {
    throw new AppError("No published plan version found", 500, "PLAN_CATALOG_MISSING");
  }

  const now = new Date();
  const periodEnd =
    tenant.subscriptionEndsAt ?? new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const status =
    tenant.status === "suspended"
      ? "suspended"
      : tenant.status === "cancelled"
        ? "cancelled"
        : tenant.status === "past_due"
          ? "past_due"
          : tenant.status === "active"
            ? "active"
            : "trialing";

  return tx.subscription.create({
    data: {
      tenantId,
      planVersionId: version.versionId,
      status,
      trialEndsAt: tenant.trialEndsAt ?? new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
      periodStart: now,
      periodEnd,
      graceEndsAt: status === "past_due" ? new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) : null,
      manualSecurityHold: tenant.status === "suspended",
    },
    include: {
      planVersion: {
        include: { plan: true, features: true },
      },
    },
  });
}

export async function resolveTenantEntitlementsInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  now = new Date(),
) {
  const sub = await ensureTenantSubscriptionInTx(tx, tenantId);
  const overrides = await tx.tenantFeatureOverride.findMany({
    where: {
      tenantId,
      revokedAt: null,
      startsAt: { lte: now },
      OR: [{ endsAt: null }, { endsAt: { gt: now } }],
    },
  });

  const [outletCount, staffCount] = await Promise.all([
    tx.outlet.count({ where: { tenantId } }),
    tx.user.count({ where: { tenantId, deletedAt: null, isActive: true } }),
  ]);

  const featureMap: Record<string, { enabled: boolean; reason?: string }> = {};
  for (const [key, spec] of Object.entries(FEATURE_REGISTRY)) {
    const planFeat = sub.planVersion.features.find((f) => f.featureKey === key);
    const override = overrides.find((o) => o.featureKey === key);
    const rawValue = override ? override.value : planFeat?.value ?? spec.defaultValue;

    if (!spec.isImplemented) {
      featureMap[key] = { enabled: false, reason: "FEATURE_UNAVAILABLE" };
    } else if (sub.manualSecurityHold || sub.status === "suspended") {
      featureMap[key] = { enabled: false, reason: "TENANT_SUSPENDED" };
    } else if (sub.status === "expired" || sub.status === "cancelled") {
      featureMap[key] = { enabled: false, reason: "SUBSCRIPTION_EXPIRED" };
    } else {
      featureMap[key] = {
        enabled: Boolean(rawValue),
        ...(Boolean(rawValue) ? {} : { reason: "PLAN_FEATURE_LOCKED" }),
      };
    }
  }

  return {
    subscriptionId: sub.subscriptionId,
    status: sub.status,
    manualSecurityHold: sub.manualSecurityHold,
    planCode: sub.planVersion.plan.code,
    planName: sub.planVersion.plan.name,
    planVersionId: sub.planVersionId,
    versionNumber: sub.planVersion.versionNumber,
    periodStart: sub.periodStart.toISOString(),
    periodEnd: sub.periodEnd.toISOString(),
    trialEndsAt: sub.trialEndsAt?.toISOString() ?? null,
    graceEndsAt: sub.graceEndsAt?.toISOString() ?? null,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    auditWindowDays: sub.planVersion.auditWindowDays,
    quotas: {
      outlets: {
        used: outletCount,
        limit: sub.planVersion.maxOutlets,
      },
      staff: {
        used: staffCount,
        limit: sub.planVersion.maxStaff,
      },
    },
    features: featureMap,
  };
}

export async function assertFeatureInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  featureKey: string,
) {
  const spec = FEATURE_REGISTRY[featureKey];
  if (!spec || !spec.isImplemented) {
    throw new AppError(
      `Feature "${featureKey}" is not available`,
      403,
      "FEATURE_UNAVAILABLE",
    );
  }
  const ent = await resolveTenantEntitlementsInTx(tx, tenantId);
  if (ent.manualSecurityHold || ent.status === "suspended") {
    throw new AppError(
      "Tenant account is suspended",
      403,
      "TENANT_SUSPENDED",
    );
  }
  if (ent.status === "expired" || ent.status === "cancelled") {
    throw new AppError(
      "Subscription has expired; renew to continue",
      403,
      "SUBSCRIPTION_EXPIRED",
    );
  }
  const entry = ent.features[featureKey];
  if (!entry || !entry.enabled) {
    throw new AppError(
      `${spec.name} is locked on your current plan (${ent.planName})`,
      403,
      "PLAN_FEATURE_LOCKED",
    );
  }
  return ent;
}

export async function assertQuotaInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  quotaKey: "outlets" | "staff",
) {
  // Lock tenant row to prevent concurrent last-slot race
  await tx.$queryRaw`SELECT "tenantId" FROM public.tenants WHERE "tenantId" = ${tenantId}::uuid FOR UPDATE`;

  const ent = await resolveTenantEntitlementsInTx(tx, tenantId);
  if (ent.manualSecurityHold || ent.status === "suspended") {
    throw new AppError("Tenant account is suspended", 403, "TENANT_SUSPENDED");
  }
  if (ent.status === "expired" || ent.status === "cancelled") {
    throw new AppError("Subscription has expired", 403, "SUBSCRIPTION_EXPIRED");
  }

  const quota = ent.quotas[quotaKey];
  if (quota.limit !== null && quota.used >= quota.limit) {
    throw new AppError(
      `${quotaKey === "outlets" ? "Outlet" : "Staff"} limit reached (${quota.used}/${quota.limit}) on ${ent.planName} plan`,
      403,
      "PLAN_LIMIT_REACHED",
    );
  }
  return ent;
}

export async function getTenantSubscription(auth: AuthContext) {
  await ensureDefaultPlanCatalog();
  return withTenantTx(auth, async (tx) => {
    const sub = await ensureTenantSubscriptionInTx(tx, auth.tenantId);
    const entitlements = await resolveTenantEntitlementsInTx(tx, auth.tenantId);
    return {
      ...entitlements,
      basePricePaisa: sub.planVersion.basePricePaisa.toString(),
      outletUnitPricePaisa: sub.planVersion.outletUnitPricePaisa.toString(),
      includedOutlets: sub.planVersion.includedOutlets,
      pricingBasis: sub.planVersion.pricingBasis,
      billingInterval: sub.planVersion.billingInterval,
    };
  });
}

export async function quoteTenantPlanChange(
  auth: AuthContext,
  input: { toPlanVersionId: string; timing?: "immediate" | "period_end" | undefined },
) {
  await ensureDefaultPlanCatalog();
  return withTenantTx(auth, async (tx) => {
    const sub = await ensureTenantSubscriptionInTx(tx, auth.tenantId);
    const target = await tx.planVersion.findUnique({
      where: { versionId: input.toPlanVersionId },
      include: { plan: true },
    });
    if (!target || target.status !== "published" || target.plan.isArchived) {
      throw new AppError("Target plan version is not available", 404, "PLAN_VERSION_NOT_FOUND");
    }

    const outlets = await tx.outlet.count({ where: { tenantId: auth.tenantId } });
    const fromPrice = computeMonthlyPlanCostPaisa({
      pricingBasis: sub.planVersion.pricingBasis,
      basePricePaisa: sub.planVersion.basePricePaisa,
      outletUnitPricePaisa: sub.planVersion.outletUnitPricePaisa,
      includedOutlets: sub.planVersion.includedOutlets,
      billableOutlets: outlets,
    });
    const toPrice = computeMonthlyPlanCostPaisa({
      pricingBasis: target.pricingBasis,
      basePricePaisa: target.basePricePaisa,
      outletUnitPricePaisa: target.outletUnitPricePaisa,
      includedOutlets: target.includedOutlets,
      billableOutlets: outlets,
    });

    const isUpgrade = toPrice >= fromPrice;
    const timing = input.timing ?? (isUpgrade ? "immediate" : "period_end");
    const now = new Date();
    const proration =
      timing === "immediate"
        ? computeProrationQuote({
            periodStart: sub.periodStart,
            periodEnd: sub.periodEnd,
            now,
            fromPricePaisa: fromPrice,
            toPricePaisa: toPrice,
          })
        : { creditPaisa: 0n, debitPaisa: toPrice, netPaisa: toPrice, remainingSeconds: 0n, totalSeconds: 1n };

    return {
      fromPlanVersionId: sub.planVersionId,
      toPlanVersionId: target.versionId,
      toPlanName: target.plan.name,
      changeKind: isUpgrade ? "upgrade" : "downgrade",
      timing,
      billableOutlets: outlets,
      creditPaisa: proration.creditPaisa.toString(),
      debitPaisa: proration.debitPaisa.toString(),
      netPayablePaisa: (proration.netPaisa > 0n ? proration.netPaisa : 0n).toString(),
      effectiveAt: (timing === "immediate" ? now : sub.periodEnd).toISOString(),
      expiresAt: new Date(now.getTime() + 15 * 60 * 1000).toISOString(),
    };
  });
}

export async function applyTenantPlanChange(
  auth: AuthContext,
  input: {
    toPlanVersionId: string;
    timing: "immediate" | "period_end";
    idempotencyKey: string;
    reason?: string | undefined;
  },
) {
  await ensureDefaultPlanCatalog();
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.subscriptionChange.findUnique({
      where: {
        tenantId_idempotencyKey: {
          tenantId: auth.tenantId,
          idempotencyKey: input.idempotencyKey,
        },
      },
    });
    if (existing) {
      return {
        changeId: existing.changeId,
        status: existing.status,
        changeKind: existing.changeKind,
        timing: existing.timing,
        quoteAmountPaisa: existing.quoteAmountPaisa.toString(),
        effectiveAt: existing.effectiveAt.toISOString(),
      };
    }

    const sub = await ensureTenantSubscriptionInTx(tx, auth.tenantId);
    const target = await tx.planVersion.findUnique({
      where: { versionId: input.toPlanVersionId },
      include: { plan: true },
    });
    if (!target || target.status !== "published" || target.plan.isArchived) {
      throw new AppError("Target plan version is not available", 404, "PLAN_VERSION_NOT_FOUND");
    }

    const outlets = await tx.outlet.count({ where: { tenantId: auth.tenantId } });
    const fromPrice = computeMonthlyPlanCostPaisa({
      pricingBasis: sub.planVersion.pricingBasis,
      basePricePaisa: sub.planVersion.basePricePaisa,
      outletUnitPricePaisa: sub.planVersion.outletUnitPricePaisa,
      includedOutlets: sub.planVersion.includedOutlets,
      billableOutlets: outlets,
    });
    const toPrice = computeMonthlyPlanCostPaisa({
      pricingBasis: target.pricingBasis,
      basePricePaisa: target.basePricePaisa,
      outletUnitPricePaisa: target.outletUnitPricePaisa,
      includedOutlets: target.includedOutlets,
      billableOutlets: outlets,
    });

    const changeKind = toPrice >= fromPrice ? "upgrade" : "downgrade";
    const now = new Date();
    const proration =
      input.timing === "immediate"
        ? computeProrationQuote({
            periodStart: sub.periodStart,
            periodEnd: sub.periodEnd,
            now,
            fromPricePaisa: fromPrice,
            toPricePaisa: toPrice,
          })
        : { creditPaisa: 0n, debitPaisa: toPrice, netPaisa: toPrice };

    const payable = proration.netPaisa > 0n ? proration.netPaisa : 0n;
    const status = input.timing === "period_end" ? "scheduled" : payable > 0n ? "quoted" : "applied";

    const change = await tx.subscriptionChange.create({
      data: {
        tenantId: auth.tenantId,
        subscriptionId: sub.subscriptionId,
        fromPlanVersionId: sub.planVersionId,
        toPlanVersionId: target.versionId,
        changeKind,
        timing: input.timing,
        status,
        quoteAmountPaisa: payable,
        creditPaisa: proration.creditPaisa,
        debitPaisa: proration.debitPaisa,
        billableOutlets: outlets,
        idempotencyKey: input.idempotencyKey,
        reason: input.reason ?? null,
        requestedById: auth.userId,
        effectiveAt: input.timing === "immediate" ? now : sub.periodEnd,
        expiresAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
    });

    if (payable > 0n && input.timing === "immediate") {
      const periodKey = `CHG-${change.changeId.slice(0, 8)}`;
      await tx.subscriptionInvoice.create({
        data: {
          invoiceNumber: `INV-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
          tenantId: auth.tenantId,
          subscriptionId: sub.subscriptionId,
          planVersionId: target.versionId,
          periodKey,
          kind: "upgrade",
          status: "open",
          subtotalPaisa: proration.debitPaisa,
          creditPaisa: proration.creditPaisa,
          taxPaisa: 0n,
          totalPaisa: payable,
          dueAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
          snapshot: {
            planCode: target.plan.code,
            planName: target.plan.name,
            changeId: change.changeId,
          },
          lines: {
            create: [
              {
                tenantId: auth.tenantId,
                description: `Upgrade to ${target.plan.name} (prorated)`,
                quantity: 1,
                unitPricePaisa: proration.debitPaisa,
                amountPaisa: proration.debitPaisa,
                isCredit: false,
              },
              ...(proration.creditPaisa > 0n
                ? [
                    {
                      tenantId: auth.tenantId,
                      description: `Unused credit from ${sub.planVersion.plan.name}`,
                      quantity: 1,
                      unitPricePaisa: proration.creditPaisa,
                      amountPaisa: proration.creditPaisa,
                      isCredit: true,
                    },
                  ]
                : []),
            ],
          },
        },
      });
    } else if (status === "applied") {
      await tx.subscription.update({
        where: { subscriptionId: sub.subscriptionId },
        data: { planVersionId: target.versionId, version: { increment: 1 } },
      });
      await tx.tenant.update({
        where: { tenantId: auth.tenantId },
        data: { planId: target.plan.code },
      });
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "subscription.plan_changed",
        entity: "subscription",
        entityId: sub.subscriptionId,
        after: {
          fromPlan: sub.planVersion.plan.code,
          toPlan: target.plan.code,
          changeKind,
          timing: input.timing,
          status,
          quoteAmountPaisa: payable.toString(),
        },
        reason: input.reason ?? "Subscription plan change requested",
      },
      tx,
    );

    return {
      changeId: change.changeId,
      status: change.status,
      changeKind: change.changeKind,
      timing: change.timing,
      quoteAmountPaisa: change.quoteAmountPaisa.toString(),
      effectiveAt: change.effectiveAt.toISOString(),
    };
  });
}

export async function cancelTenantSubscription(
  auth: AuthContext,
  input: { immediate: boolean; reason: string },
) {
  return withTenantTx(auth, async (tx) => {
    const sub = await ensureTenantSubscriptionInTx(tx, auth.tenantId);
    const updated = await tx.subscription.update({
      where: { subscriptionId: sub.subscriptionId },
      data: {
        cancelAtPeriodEnd: !input.immediate,
        status: input.immediate ? "cancelled" : sub.status,
        version: { increment: 1 },
      },
    });
    if (input.immediate) {
      await tx.tenant.update({
        where: { tenantId: auth.tenantId },
        data: { status: "cancelled" },
      });
    }
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "subscription.cancelled",
        entity: "subscription",
        entityId: sub.subscriptionId,
        after: { immediate: input.immediate, status: updated.status },
        reason: input.reason,
        severity: "warning",
      },
      tx,
    );
    return {
      subscriptionId: updated.subscriptionId,
      status: updated.status,
      cancelAtPeriodEnd: updated.cancelAtPeriodEnd,
    };
  });
}

export async function listTenantInvoices(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const rows = await tx.subscriptionInvoice.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { issuedAt: "desc" },
      include: { lines: true, payments: true },
    });
    return rows.map((inv) => ({
      invoiceId: inv.invoiceId,
      invoiceNumber: inv.invoiceNumber,
      kind: inv.kind,
      status: inv.status,
      subtotalPaisa: inv.subtotalPaisa.toString(),
      creditPaisa: inv.creditPaisa.toString(),
      taxPaisa: inv.taxPaisa.toString(),
      totalPaisa: inv.totalPaisa.toString(),
      paidPaisa: inv.paidPaisa.toString(),
      currency: inv.currency,
      dueAt: inv.dueAt.toISOString(),
      issuedAt: inv.issuedAt.toISOString(),
      paidAt: inv.paidAt?.toISOString() ?? null,
      lines: inv.lines.map((l) => ({
        lineId: l.lineId,
        description: l.description,
        quantity: l.quantity,
        unitPricePaisa: l.unitPricePaisa.toString(),
        amountPaisa: l.amountPaisa.toString(),
        isCredit: l.isCredit,
      })),
    }));
  });
}

// ---------------- Platform Admin Catalog, Billing, Analytics & Support ----------------

export async function listPlatformPlans() {
  await ensureDefaultPlanCatalog();
  const plans = await prisma.plan.findMany({
    orderBy: [{ displayOrder: "asc" }, { createdAt: "asc" }],
    include: {
      versions: {
        orderBy: { versionNumber: "desc" },
        include: { features: true },
      },
    },
  });

  return plans.map((p) => ({
    planId: p.planId,
    code: p.code,
    name: p.name,
    description: p.description,
    visibility: p.visibility,
    isArchived: p.isArchived,
    displayOrder: p.displayOrder,
    versions: p.versions.map((v) => ({
      versionId: v.versionId,
      versionNumber: v.versionNumber,
      status: v.status,
      billingInterval: v.billingInterval,
      pricingBasis: v.pricingBasis,
      basePricePaisa: v.basePricePaisa.toString(),
      outletUnitPricePaisa: v.outletUnitPricePaisa.toString(),
      includedOutlets: v.includedOutlets,
      maxOutlets: v.maxOutlets,
      maxStaff: v.maxStaff,
      trialDays: v.trialDays,
      graceDays: v.graceDays,
      auditWindowDays: v.auditWindowDays,
      publishedAt: v.publishedAt?.toISOString() ?? null,
      features: v.features.map((f) => ({
        featureKey: f.featureKey,
        value: f.value,
        isUnlimited: f.isUnlimited,
      })),
    })),
  }));
}

export async function listRegisteredFeatures() {
  await ensureDefaultPlanCatalog();
  return prisma.featureDefinition.findMany({ orderBy: { featureKey: "asc" } });
}

export async function createPlatformPlanDraft(
  input: {
    code: string;
    name: string;
    description?: string | undefined;
    visibility: "public" | "private";
    displayOrder: number;
    billingInterval: "monthly" | "yearly";
    pricingBasis: "flat_plus_outlet" | "per_outlet";
    basePricePaisa: string;
    outletUnitPricePaisa: string;
    includedOutlets: number;
    maxOutlets?: number | null | undefined;
    maxStaff?: number | null | undefined;
    trialDays: number;
    graceDays: number;
    auditWindowDays: number;
    features: Array<{ featureKey: string; value: boolean | number | string; isUnlimited: boolean }>;
  },
) {
  await ensureDefaultPlanCatalog();
  const validation = validatePlanFeatures(input.features);
  if (!validation.valid) {
    throw new AppError(validation.errors[0] ?? "Invalid plan features", 422, "INVALID_PLAN_FEATURES");
  }

  const existing = await prisma.plan.findUnique({ where: { code: input.code } });
  if (existing) {
    throw new AppError("Plan code already exists", 409, "PLAN_CODE_EXISTS");
  }

  return prisma.$transaction(async (tx) => {
    const plan = await tx.plan.create({
      data: {
        code: input.code,
        name: input.name,
        description: input.description ?? null,
        visibility: input.visibility,
        displayOrder: input.displayOrder,
      },
    });
    const version = await tx.planVersion.create({
      data: {
        planId: plan.planId,
        versionNumber: 1,
        status: "draft",
        billingInterval: input.billingInterval,
        pricingBasis: input.pricingBasis,
        basePricePaisa: BigInt(input.basePricePaisa),
        outletUnitPricePaisa: BigInt(input.outletUnitPricePaisa),
        includedOutlets: input.includedOutlets,
        maxOutlets: input.maxOutlets ?? null,
        maxStaff: input.maxStaff ?? null,
        trialDays: input.trialDays,
        graceDays: input.graceDays,
        auditWindowDays: input.auditWindowDays,
      },
    });
    if (input.features.length > 0) {
      await tx.planFeature.createMany({
        data: input.features.map((f) => ({
          planVersionId: version.versionId,
          featureKey: f.featureKey,
          value: f.value,
          isUnlimited: f.isUnlimited,
        })),
      });
    }
    return { planId: plan.planId, versionId: version.versionId, status: version.status };
  });
}

export async function updatePlatformPlanDraft(
  versionId: string,
  input: Partial<{
    name: string;
    description: string;
    basePricePaisa: string;
    outletUnitPricePaisa: string;
    includedOutlets: number;
    maxOutlets: number | null;
    maxStaff: number | null;
    trialDays: number;
    graceDays: number;
    auditWindowDays: number;
    features: Array<{ featureKey: string; value: boolean | number | string; isUnlimited: boolean }>;
  }>,
) {
  const version = await prisma.planVersion.findUnique({ where: { versionId } });
  if (!version) throw new AppError("Plan version not found", 404, "PLAN_VERSION_NOT_FOUND");
  if (version.status !== "draft") {
    throw new AppError("Published or archived plan versions are immutable", 409, "PLAN_VERSION_IMMUTABLE");
  }

  return prisma.$transaction(async (tx) => {
    if (input.name || input.description !== undefined) {
      await tx.plan.update({
        where: { planId: version.planId },
        data: {
          ...(input.name ? { name: input.name } : {}),
          ...(input.description !== undefined ? { description: input.description } : {}),
        },
      });
    }
    await tx.planVersion.update({
      where: { versionId },
      data: {
        ...(input.basePricePaisa !== undefined ? { basePricePaisa: BigInt(input.basePricePaisa) } : {}),
        ...(input.outletUnitPricePaisa !== undefined ? { outletUnitPricePaisa: BigInt(input.outletUnitPricePaisa) } : {}),
        ...(input.includedOutlets !== undefined ? { includedOutlets: input.includedOutlets } : {}),
        ...(input.maxOutlets !== undefined ? { maxOutlets: input.maxOutlets } : {}),
        ...(input.maxStaff !== undefined ? { maxStaff: input.maxStaff } : {}),
        ...(input.trialDays !== undefined ? { trialDays: input.trialDays } : {}),
        ...(input.graceDays !== undefined ? { graceDays: input.graceDays } : {}),
        ...(input.auditWindowDays !== undefined ? { auditWindowDays: input.auditWindowDays } : {}),
      },
    });
    if (input.features) {
      const validation = validatePlanFeatures(input.features);
      if (!validation.valid) {
        throw new AppError(validation.errors[0] ?? "Invalid plan features", 422, "INVALID_PLAN_FEATURES");
      }
      await tx.planFeature.deleteMany({ where: { planVersionId: versionId } });
      if (input.features.length > 0) {
        await tx.planFeature.createMany({
          data: input.features.map((f) => ({
            planVersionId: versionId,
            featureKey: f.featureKey,
            value: f.value,
            isUnlimited: f.isUnlimited,
          })),
        });
      }
    }
    return { versionId, updated: true };
  });
}

export async function publishPlatformPlanVersion(versionId: string) {
  const version = await prisma.planVersion.findUnique({
    where: { versionId },
    include: { features: true },
  });
  if (!version) throw new AppError("Plan version not found", 404, "PLAN_VERSION_NOT_FOUND");
  if (version.status !== "draft") {
    throw new AppError("Only draft versions can be published", 409, "PLAN_VERSION_IMMUTABLE");
  }
  const validation = validatePlanFeatures(
    version.features.map((f) => ({
      featureKey: f.featureKey,
      value: (typeof f.value === "boolean" || typeof f.value === "number" || typeof f.value === "string")
        ? f.value
        : Boolean(f.value),
      isUnlimited: f.isUnlimited,
    })),
  );
  if (!validation.valid) {
    throw new AppError(validation.errors[0] ?? "Invalid plan features", 422, "INVALID_PLAN_FEATURES");
  }
  const now = new Date();
  const updated = await prisma.planVersion.update({
    where: { versionId },
    data: { status: "published", publishedAt: now, effectiveAt: now },
  });
  return { versionId: updated.versionId, status: updated.status, publishedAt: now.toISOString() };
}

export async function clonePlatformPlanVersion(planId: string) {
  const latest = await prisma.planVersion.findFirst({
    where: { planId },
    orderBy: { versionNumber: "desc" },
    include: { features: true },
  });
  if (!latest) throw new AppError("Plan not found", 404, "PLAN_NOT_FOUND");

  return prisma.$transaction(async (tx) => {
    const cloned = await tx.planVersion.create({
      data: {
        planId,
        versionNumber: latest.versionNumber + 1,
        status: "draft",
        billingInterval: latest.billingInterval,
        pricingBasis: latest.pricingBasis,
        basePricePaisa: latest.basePricePaisa,
        outletUnitPricePaisa: latest.outletUnitPricePaisa,
        includedOutlets: latest.includedOutlets,
        maxOutlets: latest.maxOutlets,
        maxStaff: latest.maxStaff,
        trialDays: latest.trialDays,
        graceDays: latest.graceDays,
        auditWindowDays: latest.auditWindowDays,
        currency: latest.currency,
      },
    });
    if (latest.features.length > 0) {
      await tx.planFeature.createMany({
        data: latest.features.map((f) => ({
          planVersionId: cloned.versionId,
          featureKey: f.featureKey,
          value: f.value as Prisma.InputJsonValue,
          isUnlimited: f.isUnlimited,
        })),
      });
    }
    return { versionId: cloned.versionId, versionNumber: cloned.versionNumber, status: cloned.status };
  });
}

export async function archivePlatformPlan(planId: string) {
  const plan = await prisma.plan.update({
    where: { planId },
    data: { isArchived: true },
  });
  return { planId: plan.planId, isArchived: plan.isArchived };
}

async function withPlatformTx<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT set_config('app.platform_scope', 'true', true)`;
    return work(tx);
  });
}

export async function listPlatformSubscriptions() {
  const subs = await withPlatformTx((tx) =>
    tx.subscription.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        tenant: { select: { tenantId: true, slug: true, name: true, status: true } },
        planVersion: { include: { plan: true } },
      },
    }),
  );
  return subs.map((s) => ({
    subscriptionId: s.subscriptionId,
    tenantId: s.tenantId,
    tenantSlug: s.tenant.slug,
    tenantName: s.tenant.name,
    planCode: s.planVersion.plan.code,
    planName: s.planVersion.plan.name,
    versionNumber: s.planVersion.versionNumber,
    status: s.status,
    manualSecurityHold: s.manualSecurityHold,
    periodStart: s.periodStart.toISOString(),
    periodEnd: s.periodEnd.toISOString(),
    basePricePaisa: s.planVersion.basePricePaisa.toString(),
  }));
}

export async function suspendPlatformSubscription(
  auth: AuthContext,
  subscriptionId: string,
  input: { reason: string; manualSecurityHold: boolean },
) {
  const sub = await withPlatformTx((tx) =>
    tx.subscription.findUnique({ where: { subscriptionId } }),
  );
  if (!sub) throw new AppError("Subscription not found", 404, "SUBSCRIPTION_NOT_FOUND");
  return withTenantTx(
    { ...auth, tenantId: sub.tenantId },
    async (tx) => {
      const updated = await tx.subscription.update({
        where: { subscriptionId },
        data: {
          status: "suspended",
          manualSecurityHold: input.manualSecurityHold,
          version: { increment: 1 },
        },
      });
      await tx.tenant.update({
        where: { tenantId: sub.tenantId },
        data: { status: "suspended" },
      });
      await auditService.recordAuditEvent(
        {
          tenantId: sub.tenantId,
          userId: auth.userId,
          role: auth.role,
          action: "subscription.suspended",
          entity: "subscription",
          entityId: subscriptionId,
          after: { manualSecurityHold: input.manualSecurityHold },
          reason: input.reason,
          severity: "warning",
        },
        tx,
      );
      return { subscriptionId: updated.subscriptionId, status: updated.status, manualSecurityHold: updated.manualSecurityHold };
    },
  );
}

export async function reactivatePlatformSubscription(
  auth: AuthContext,
  subscriptionId: string,
  input: { reason: string; liftSecurityHold: boolean },
) {
  const sub = await withPlatformTx((tx) =>
    tx.subscription.findUnique({ where: { subscriptionId } }),
  );
  if (!sub) throw new AppError("Subscription not found", 404, "SUBSCRIPTION_NOT_FOUND");
  if (sub.manualSecurityHold && !input.liftSecurityHold) {
    throw new AppError(
      "Manual security hold requires explicit liftSecurityHold approval",
      403,
      "SECURITY_HOLD_ACTIVE",
    );
  }
  return withTenantTx(
    { ...auth, tenantId: sub.tenantId },
    async (tx) => {
      const updated = await tx.subscription.update({
        where: { subscriptionId },
        data: {
          status: "active",
          manualSecurityHold: false,
          version: { increment: 1 },
        },
      });
      await tx.tenant.update({
        where: { tenantId: sub.tenantId },
        data: { status: "active" },
      });
      await auditService.recordAuditEvent(
        {
          tenantId: sub.tenantId,
          userId: auth.userId,
          role: auth.role,
          action: "subscription.reactivated",
          entity: "subscription",
          entityId: subscriptionId,
          reason: input.reason,
        },
        tx,
      );
      return { subscriptionId: updated.subscriptionId, status: updated.status };
    },
  );
}

const INVOICE_SORT_FIELDS = {
  issuedAt: "issuedAt",
  dueAt: "dueAt",
  totalPaisa: "totalPaisa",
  status: "status",
} as const;

export async function listPlatformBillingInvoices(
  query: {
    page?: number;
    pageSize?: number | undefined;
    search?: string | undefined;
    status?: string | undefined;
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
    INVOICE_SORT_FIELDS,
    "issuedAt",
    "desc",
  );
  const search = normalizeSearchText(query.search);

  const where: Prisma.SubscriptionInvoiceWhereInput = {
    ...(query.status && query.status !== "all"
      ? { status: query.status as Exclude<Prisma.SubscriptionInvoiceWhereInput["status"], undefined> }
      : {}),
    ...(search
      ? {
          OR: [
            { invoiceNumber: { contains: search, mode: "insensitive" } },
            { tenant: { name: { contains: search, mode: "insensitive" } } },
            { tenant: { slug: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const [rows, totalItems] = await withPlatformTx((tx) =>
    Promise.all([
      tx.subscriptionInvoice.findMany({
        where,
        orderBy: [{ [field]: order }, { invoiceId: "asc" }],
        skip,
        take,
        include: {
          tenant: { select: { slug: true, name: true } },
          payments: true,
        },
      }),
      tx.subscriptionInvoice.count({ where }),
    ]),
  );
  return {
    items: rows.map((inv) => ({
      invoiceId: inv.invoiceId,
      invoiceNumber: inv.invoiceNumber,
      tenantId: inv.tenantId,
      tenantSlug: inv.tenant.slug,
      tenantName: inv.tenant.name,
      kind: inv.kind,
      status: inv.status,
      totalPaisa: inv.totalPaisa.toString(),
      paidPaisa: inv.paidPaisa.toString(),
      dueAt: inv.dueAt.toISOString(),
      issuedAt: inv.issuedAt.toISOString(),
    })),
    pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
  };
}

export async function getPlatformBillingInvoiceDetail(invoiceId: string) {
  const inv = await withPlatformTx((tx) =>
    tx.subscriptionInvoice.findUnique({
      where: { invoiceId },
      include: {
        tenant: { select: { slug: true, name: true } },
        planVersion: {
          select: {
            versionNumber: true,
            billingInterval: true,
            plan: { select: { name: true, code: true } },
          },
        },
        lines: { orderBy: { lineId: "asc" } },
        payments: { orderBy: { createdAt: "desc" } },
      },
    }),
  );
  if (!inv) {
    throw new AppError("Subscription invoice not found", 404, "INVOICE_NOT_FOUND");
  }

  return {
    invoiceId: inv.invoiceId,
    invoiceNumber: inv.invoiceNumber,
    tenantId: inv.tenantId,
    tenantSlug: inv.tenant.slug,
    tenantName: inv.tenant.name,
    planName: inv.planVersion.plan.name,
    planCode: inv.planVersion.plan.code,
    versionNumber: inv.planVersion.versionNumber,
    billingCycle: inv.planVersion.billingInterval,
    periodKey: inv.periodKey,
    kind: inv.kind,
    status: inv.status,
    currency: inv.currency,
    subtotalPaisa: inv.subtotalPaisa.toString(),
    creditPaisa: inv.creditPaisa.toString(),
    taxPaisa: inv.taxPaisa.toString(),
    totalPaisa: inv.totalPaisa.toString(),
    paidPaisa: inv.paidPaisa.toString(),
    dueAt: inv.dueAt.toISOString(),
    issuedAt: inv.issuedAt.toISOString(),
    paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
    lines: inv.lines.map((l) => ({
      lineId: l.lineId,
      description: l.description,
      quantity: l.quantity,
      unitPricePaisa: l.unitPricePaisa.toString(),
      amountPaisa: l.amountPaisa.toString(),
      isCredit: l.isCredit,
    })),
    payments: inv.payments.map((p) => ({
      billingPaymentId: p.billingPaymentId,
      method: p.method,
      amountPaisa: p.amountPaisa.toString(),
      referenceNo: p.referenceNo,
      status: p.status,
      verifiedAt: p.verifiedAt ? p.verifiedAt.toISOString() : null,
      notes: p.notes,
      createdAt: p.createdAt.toISOString(),
    })),
  };
}

export async function listPlatformBillingInvoicesForExport(opts: {
  invoiceIds?: string[] | undefined;
  search?: string | undefined;
  status?: string | undefined;
}) {
  const search = normalizeSearchText(opts.search);
  const where: Prisma.SubscriptionInvoiceWhereInput = {
    ...(opts.invoiceIds && opts.invoiceIds.length > 0
      ? { invoiceId: { in: opts.invoiceIds } }
      : {}),
    ...(opts.status && opts.status !== "all"
      ? { status: opts.status as Exclude<Prisma.SubscriptionInvoiceWhereInput["status"], undefined> }
      : {}),
    ...(search
      ? {
          OR: [
            { invoiceNumber: { contains: search, mode: "insensitive" } },
            { tenant: { name: { contains: search, mode: "insensitive" } } },
          ],
        }
      : {}),
  };

  const rows = await withPlatformTx((tx) =>
    tx.subscriptionInvoice.findMany({
      where,
      orderBy: [{ issuedAt: "desc" }, { invoiceId: "asc" }],
      take: 500,
      include: { tenant: { select: { name: true } } },
    }),
  );

  return rows.map((inv) => ({
    invoiceId: inv.invoiceId,
    invoiceNumber: inv.invoiceNumber,
    tenantName: inv.tenant.name,
    kind: inv.kind,
    status: inv.status,
    totalPaisa: inv.totalPaisa.toString(),
    paidPaisa: inv.paidPaisa.toString(),
    dueAt: inv.dueAt.toISOString(),
    issuedAt: inv.issuedAt.toISOString(),
  }));
}

export async function verifyPlatformInvoicePayment(
  auth: AuthContext,
  invoiceId: string,
  input: {
    method: "bank_transfer" | "cash" | "fonepay" | "khalti" | "esewa";
    amountPaisa: string;
    referenceNo: string;
    idempotencyKey: string;
    notes?: string | undefined;
  },
) {
  const invoice = await withPlatformTx((tx) =>
    tx.subscriptionInvoice.findUnique({ where: { invoiceId } }),
  );
  if (!invoice) throw new AppError("Subscription invoice not found", 404, "INVOICE_NOT_FOUND");

  return withTenantTx({ ...auth, tenantId: invoice.tenantId }, async (tx) => {
    const existingPay = await tx.subscriptionBillingPayment.findUnique({
      where: {
        tenantId_idempotencyKey: {
          tenantId: invoice.tenantId,
          idempotencyKey: input.idempotencyKey,
        },
      },
    });
    if (existingPay) {
      return {
        billingPaymentId: existingPay.billingPaymentId,
        status: existingPay.status,
        amountPaisa: existingPay.amountPaisa.toString(),
        idempotentReplay: true,
      };
    }

    const lockedInv = await tx.subscriptionInvoice.findUniqueOrThrow({ where: { invoiceId } });
    if (lockedInv.status === "paid" || lockedInv.status === "void") {
      throw new AppError(`Invoice is already ${lockedInv.status}`, 409, "INVOICE_ALREADY_SETTLED");
    }

    const amount = BigInt(input.amountPaisa);
    if (amount <= 0n) throw new AppError("Amount must be positive", 422, "INVALID_AMOUNT");
    if (lockedInv.paidPaisa + amount > lockedInv.totalPaisa) {
      throw new AppError("Payment exceeds invoice balance", 422, "OVERPAYMENT_REJECTED");
    }

    const payment = await tx.subscriptionBillingPayment.create({
      data: {
        invoiceId,
        tenantId: invoice.tenantId,
        method: input.method,
        amountPaisa: amount,
        referenceNo: input.referenceNo,
        status: "verified",
        verifiedById: auth.userId,
        verifiedAt: new Date(),
        notes: input.notes ?? null,
        idempotencyKey: input.idempotencyKey,
      },
    });

    const newPaid = lockedInv.paidPaisa + amount;
    const newStatus = newPaid >= lockedInv.totalPaisa ? "paid" : "partially_paid";
    await tx.subscriptionInvoice.update({
      where: { invoiceId },
      data: {
        paidPaisa: newPaid,
        status: newStatus,
        ...(newStatus === "paid" ? { paidAt: new Date() } : {}),
        version: { increment: 1 },
      },
    });

    if (newStatus === "paid") {
      const sub = await tx.subscription.findUniqueOrThrow({
        where: { subscriptionId: lockedInv.subscriptionId },
      });
      // Security hold persists despite payment
      if (!sub.manualSecurityHold && (sub.status === "past_due" || sub.status === "trialing")) {
        await tx.subscription.update({
          where: { subscriptionId: sub.subscriptionId },
          data: { status: "active", graceEndsAt: null, version: { increment: 1 } },
        });
        await tx.tenant.update({
          where: { tenantId: sub.tenantId },
          data: { status: "active" },
        });
      }
    }

    return {
      billingPaymentId: payment.billingPaymentId,
      status: payment.status,
      amountPaisa: payment.amountPaisa.toString(),
      invoiceStatus: newStatus,
      idempotentReplay: false,
    };
  });
}

export async function getPlatformSubscriptionAnalytics() {
  await ensureDefaultPlanCatalog();
  const [subs, invoices, outletsByTenant] = await withPlatformTx((tx) =>
    Promise.all([
      tx.subscription.findMany({
        include: { planVersion: { include: { plan: true } } },
      }),
      tx.subscriptionInvoice.findMany({
        select: { status: true, totalPaisa: true, paidPaisa: true },
      }),
      tx.outlet.groupBy({ by: ["tenantId"], _count: { outletId: true } }),
    ]),
  );

  const outletCountMap = new Map(outletsByTenant.map((o) => [o.tenantId, o._count.outletId]));

  let activeCount = 0;
  let trialingCount = 0;
  let pastDueCount = 0;
  let suspendedCount = 0;
  let mrrPaisa = 0n;

  for (const s of subs) {
    if (s.status === "active") {
      activeCount++;
      const outlets = outletCountMap.get(s.tenantId) ?? 1;
      const monthly = computeMonthlyPlanCostPaisa({
        pricingBasis: s.planVersion.pricingBasis,
        basePricePaisa: s.planVersion.basePricePaisa,
        outletUnitPricePaisa: s.planVersion.outletUnitPricePaisa,
        includedOutlets: s.planVersion.includedOutlets,
        billableOutlets: outlets,
      });
      mrrPaisa += s.planVersion.billingInterval === "yearly" ? monthly / 12n : monthly;
    } else if (s.status === "trialing") {
      trialingCount++;
    } else if (s.status === "past_due") {
      pastDueCount++;
    } else if (s.status === "suspended") {
      suspendedCount++;
    }
  }

  let collectedPaisa = 0n;
  let outstandingPaisa = 0n;
  for (const inv of invoices) {
    collectedPaisa += inv.paidPaisa;
    if (inv.status === "open" || inv.status === "partially_paid") {
      outstandingPaisa += inv.totalPaisa - inv.paidPaisa;
    }
  }

  return {
    totalSubscriptions: subs.length,
    activeCount,
    trialingCount,
    pastDueCount,
    suspendedCount,
    mrrPaisa: mrrPaisa.toString(),
    collectedRevenuePaisa: collectedPaisa.toString(),
    outstandingInvoicesPaisa: outstandingPaisa.toString(),
  };
}

export async function createSupportAccessGrant(
  auth: AuthContext,
  input: {
    tenantId: string;
    actorId?: string | undefined;
    scope: "read_only" | "diagnostics";
    reason: string;
    ticketRef?: string | undefined;
    durationMinutes: number;
  },
) {
  const actorId = input.actorId ?? auth.userId;
  const expiresAt = new Date(Date.now() + input.durationMinutes * 60 * 1000);
  return withTenantTx({ ...auth, tenantId: input.tenantId }, async (tx) => {
    const grant = await tx.supportAccessGrant.create({
      data: {
        tenantId: input.tenantId,
        actorId,
        scope: input.scope,
        reason: input.reason,
        ticketRef: input.ticketRef ?? null,
        expiresAt,
      },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: input.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "support.grant_created",
        entity: "support_access_grant",
        entityId: grant.grantId,
        after: { actorId, scope: grant.scope, expiresAt: expiresAt.toISOString() },
        reason: input.reason,
        severity: "notice",
      },
      tx,
    );
    return {
      grantId: grant.grantId,
      tenantId: grant.tenantId,
      actorId: grant.actorId,
      scope: grant.scope,
      expiresAt: grant.expiresAt.toISOString(),
    };
  });
}

export async function revokeSupportAccessGrant(auth: AuthContext, grantId: string) {
  const existing = await withPlatformTx((tx) =>
    tx.supportAccessGrant.findUnique({ where: { grantId } }),
  );
  if (!existing) throw new AppError("Support grant not found", 404, "SUPPORT_GRANT_NOT_FOUND");
  return withTenantTx({ ...auth, tenantId: existing.tenantId }, async (tx) => {
    const updated = await tx.supportAccessGrant.update({
      where: { grantId },
      data: { revokedAt: new Date(), revokedById: auth.userId },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: existing.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "support.grant_revoked",
        entity: "support_access_grant",
        entityId: grantId,
        severity: "notice",
      },
      tx,
    );
    return { grantId: updated.grantId, revokedAt: updated.revokedAt?.toISOString() ?? null };
  });
}

export async function listSupportAccessGrants(tenantId?: string) {
  const rows = await withPlatformTx((tx) =>
    tx.supportAccessGrant.findMany({
      where: tenantId ? { tenantId } : {},
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { tenant: { select: { slug: true, name: true } } },
    }),
  );
  return rows.map((g) => ({
    grantId: g.grantId,
    tenantId: g.tenantId,
    tenantName: g.tenant.name,
    actorId: g.actorId,
    scope: g.scope,
    reason: g.reason,
    ticketRef: g.ticketRef,
    expiresAt: g.expiresAt.toISOString(),
    revokedAt: g.revokedAt?.toISOString() ?? null,
    createdAt: g.createdAt.toISOString(),
  }));
}

export async function listTenantSupportAccessGrants(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const rows = await tx.supportAccessGrant.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 25,
    });
    return rows.map((g) => ({
      grantId: g.grantId,
      tenantId: g.tenantId,
      actorId: g.actorId,
      scope: g.scope,
      reason: g.reason,
      ticketRef: g.ticketRef,
      expiresAt: g.expiresAt.toISOString(),
      revokedAt: g.revokedAt?.toISOString() ?? null,
      revokedById: g.revokedById ?? null,
      createdAt: g.createdAt.toISOString(),
    }));
  });
}

export async function revokeTenantSupportAccessGrant(auth: AuthContext, grantId: string) {
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.supportAccessGrant.findFirst({
      where: { grantId, tenantId: auth.tenantId },
    });
    if (!existing) {
      throw new AppError("Support grant not found", 404, "SUPPORT_GRANT_NOT_FOUND");
    }
    const updated = await tx.supportAccessGrant.update({
      where: { grantId },
      data: { revokedAt: new Date(), revokedById: auth.userId },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "support.grant_revoked",
        entity: "support_access_grant",
        entityId: grantId,
        severity: "notice",
      },
      tx,
    );
    return {
      grantId: updated.grantId,
      revokedAt: updated.revokedAt?.toISOString() ?? null,
    };
  });
}

export async function getTenantUsageAndQuotas(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const ent = await resolveTenantEntitlementsInTx(tx, auth.tenantId);
    return {
      subscriptionId: ent.subscriptionId,
      status: ent.status,
      planCode: ent.planCode,
      planName: ent.planName,
      periodEnd: ent.periodEnd,
      quotas: ent.quotas,
      auditWindowDays: ent.auditWindowDays,
    };
  });
}

export async function assignSubscriptionToTenant(
  auth: AuthContext,
  input: {
    tenantId: string;
    planVersionId: string;
    billingInterval?: "monthly" | "yearly" | undefined;
    startTrial?: boolean | undefined;
    reason: string;
  },
) {
  const version = await prisma.planVersion.findUnique({
    where: { versionId: input.planVersionId },
    include: { plan: true },
  });
  if (!version) {
    throw new AppError("Plan version not found", 404, "PLAN_VERSION_NOT_FOUND");
  }
  if (version.status !== "published") {
    throw new AppError("Only published plan versions can be assigned to tenants", 409, "PLAN_VERSION_NOT_PUBLISHED");
  }
  const tenant = await prisma.tenant.findUnique({
    where: { tenantId: input.tenantId },
    select: { tenantId: true, name: true },
  });
  if (!tenant) {
    throw new AppError("Tenant not found", 404, "TENANT_NOT_FOUND");
  }

  const now = new Date();
  const interval = input.billingInterval ?? version.billingInterval;
  const durationDays = interval === "yearly" ? 365 : 30;
  const shouldTrial = Boolean(input.startTrial) && version.trialDays > 0;
  const trialEndsAt = shouldTrial
    ? new Date(now.getTime() + version.trialDays * 24 * 60 * 60 * 1000)
    : null;
  const periodEnd = shouldTrial && trialEndsAt
    ? trialEndsAt
    : new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);
  const nextStatus = shouldTrial ? "trialing" : "active";

  return withTenantTx({ ...auth, tenantId: input.tenantId }, async (tx) => {
    const existing = await tx.subscription.findFirst({
      where: { tenantId: input.tenantId },
    });
    const sub = existing
      ? await tx.subscription.update({
          where: { subscriptionId: existing.subscriptionId },
          data: {
            planVersionId: version.versionId,
            status: nextStatus,
            periodStart: now,
            periodEnd,
            trialEndsAt,
            graceEndsAt: null,
            cancelAtPeriodEnd: false,
            manualSecurityHold: false,
            version: { increment: 1 },
          },
        })
      : await tx.subscription.create({
          data: {
            tenantId: input.tenantId,
            planVersionId: version.versionId,
            status: nextStatus,
            periodStart: now,
            periodEnd,
            trialEndsAt,
            manualSecurityHold: false,
          },
        });

    await tx.tenant.update({
      where: { tenantId: input.tenantId },
      data: {
        planId: version.plan.code,
        status: nextStatus === "trialing" ? "trial" : "active",
        trialEndsAt,
        subscriptionEndsAt: periodEnd,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: input.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "subscription.assigned",
        entity: "subscription",
        entityId: sub.subscriptionId,
        severity: "notice",
        reason: input.reason,
        after: {
          planCode: version.plan.code,
          planVersionId: version.versionId,
          status: nextStatus,
        },
      },
      tx,
    );

    return {
      subscriptionId: sub.subscriptionId,
      tenantId: input.tenantId,
      planCode: version.plan.code,
      planName: version.plan.name,
      planVersionId: version.versionId,
      status: sub.status,
      periodEnd: sub.periodEnd.toISOString(),
    };
  });
}

export async function getPlatformTenantEntitlements(tenantId: string) {
  return withPlatformTx(async (tx) => {
    const ent = await resolveTenantEntitlementsInTx(tx, tenantId);
    const overrides = await tx.tenantFeatureOverride.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return {
      ...ent,
      overrides: overrides.map((o) => ({
        overrideId: o.overrideId,
        featureKey: o.featureKey,
        value: o.value,
        isUnlimited: o.isUnlimited,
        reason: o.reason,
        approvedById: o.approvedById,
        startsAt: o.startsAt.toISOString(),
        endsAt: o.endsAt?.toISOString() ?? null,
        revokedAt: o.revokedAt?.toISOString() ?? null,
      })),
    };
  });
}

export async function grantTenantFeatureOverride(
  auth: AuthContext,
  tenantId: string,
  input: {
    featureKey: string;
    value?: boolean | number | null | undefined;
    isUnlimited?: boolean | undefined;
    reason: string;
    startsAt?: string | undefined;
    endsAt?: string | null | undefined;
  },
) {
  const spec = FEATURE_REGISTRY[input.featureKey];
  if (!spec) {
    throw new AppError(`Unknown feature key: ${input.featureKey}`, 422, "UNKNOWN_FEATURE_KEY");
  }
  const effectiveValue = input.value === undefined ? true : input.value;
  if ((Boolean(effectiveValue) || input.isUnlimited) && !spec.isImplemented) {
    throw new AppError(
      `Feature "${input.featureKey}" is not implemented and cannot be overridden on`,
      422,
      "FEATURE_UNAVAILABLE",
    );
  }

  return withTenantTx({ ...auth, tenantId }, async (tx) => {
    await tx.tenantFeatureOverride.updateMany({
      where: { tenantId, featureKey: input.featureKey, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    const created = await tx.tenantFeatureOverride.create({
      data: {
        tenantId,
        featureKey: input.featureKey,
        value: (effectiveValue ?? Prisma.JsonNull) as Prisma.InputJsonValue,
        isUnlimited: Boolean(input.isUnlimited),
        reason: input.reason,
        approvedById: auth.userId,
        startsAt: input.startsAt ? new Date(input.startsAt) : new Date(),
        endsAt: input.endsAt ? new Date(input.endsAt) : null,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "subscription.override_granted",
        entity: "tenant_feature_override",
        entityId: created.overrideId,
        severity: "notice",
        reason: input.reason,
        after: {
          featureKey: input.featureKey,
          value: effectiveValue,
          isUnlimited: Boolean(input.isUnlimited),
        },
      },
      tx,
    );

    return {
      overrideId: created.overrideId,
      tenantId: created.tenantId,
      featureKey: created.featureKey,
      value: created.value,
      isUnlimited: created.isUnlimited,
      reason: created.reason,
      startsAt: created.startsAt.toISOString(),
      endsAt: created.endsAt?.toISOString() ?? null,
    };
  });
}

export async function revokeTenantFeatureOverride(
  auth: AuthContext,
  tenantId: string,
  overrideId: string,
) {
  return withTenantTx({ ...auth, tenantId }, async (tx) => {
    const existing = await tx.tenantFeatureOverride.findFirst({
      where: { overrideId, tenantId },
    });
    if (!existing) {
      throw new AppError("Feature override not found", 404, "OVERRIDE_NOT_FOUND");
    }
    const updated = await tx.tenantFeatureOverride.update({
      where: { overrideId },
      data: { revokedAt: new Date() },
    });

    await auditService.recordAuditEvent(
      {
        tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "subscription.override_revoked",
        entity: "tenant_feature_override",
        entityId: overrideId,
        severity: "notice",
        after: { featureKey: existing.featureKey },
      },
      tx,
    );

    return {
      overrideId: updated.overrideId,
      revokedAt: updated.revokedAt?.toISOString() ?? null,
    };
  });
}
