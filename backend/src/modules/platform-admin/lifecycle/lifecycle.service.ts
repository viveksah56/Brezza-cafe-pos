/**
 * BREZZA-BUSINESS-LOGIC-FINAL-001
 * Centralized Lifecycle Management, Impact Preview, Session Revocation & Audit Service
 */

import { AppError } from "@/error/app-error.js";
import { prisma } from "@/lib/dbConnect.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import type { Prisma, TenantStatus, UserRole, UserStatus } from "../../../../generated/prisma/client.js";
import {
  assertValidLifecycleTransition,
  evaluateEffectiveAccess,
} from "./effective-access.service.js";
import {
  AccessOperation,
  isSecurityOrLegalReason,
  LifecycleState,
  LifecycleTargetType,
  mapReasonToPublicNotice,
  type LifecyclePolicyRecord,
  type ScheduledSuspensionRecord,
  type SuspensionReason,
  type TenantLifecycleSettings,
} from "./lifecycle.enums.js";

function extractLifecycleSettings(settings: unknown): TenantLifecycleSettings {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    return {};
  }
  const raw = (settings as Record<string, unknown>).lifecycle;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  return raw as TenantLifecycleSettings;
}

function mergeLifecycleSettings(
  existingSettings: unknown,
  lifecycle: TenantLifecycleSettings,
): Prisma.InputJsonValue {
  const base =
    existingSettings && typeof existingSettings === "object" && !Array.isArray(existingSettings)
      ? { ...(existingSettings as Record<string, unknown>) }
      : {};
  return {
    ...base,
    lifecycle,
  } as unknown as Prisma.InputJsonValue;
}

export function deriveTenantLifecycleState(
  dbStatus: TenantStatus,
  settings: unknown,
  now = new Date(),
): {
  state: LifecycleState;
  policy: LifecyclePolicyRecord | null;
  scheduledSuspension: ScheduledSuspensionRecord | null;
} {
  const lc = extractLifecycleSettings(settings);
  const scheduled = lc.scheduledSuspension ?? null;

  // Check if a scheduled suspension is now due
  if (
    scheduled &&
    new Date(scheduled.scheduledFor).getTime() <= now.getTime() &&
    (!lc.tenant || lc.tenant.state === LifecycleState.ACTIVE)
  ) {
    const notice = mapReasonToPublicNotice(
      scheduled.targetState,
      LifecycleTargetType.TENANT,
      scheduled.reason,
    );
    return {
      state: scheduled.targetState,
      policy: {
        state: scheduled.targetState,
        reason: scheduled.reason,
        ...notice,
        internalNote: scheduled.internalNote,
        actorUserId: scheduled.scheduledByUserId,
        scope: LifecycleTargetType.TENANT,
        effectiveAt: scheduled.scheduledFor,
        expiresAt: null,
        policyVersion: (lc.tenant?.policyVersion ?? 0) + 1,
        approvalRef: scheduled.approvalRef,
        windDownAllowed: scheduled.windDownAllowed,
        updatedAt: scheduled.scheduledFor,
      },
      scheduledSuspension: scheduled,
    };
  }

  if (lc.tenant) {
    return {
      state: lc.tenant.state,
      policy: lc.tenant,
      scheduledSuspension: scheduled,
    };
  }

  // Fallback mapping from legacy Prisma TenantStatus
  if (dbStatus === "suspended") {
    return { state: LifecycleState.SUSPENDED, policy: null, scheduledSuspension: scheduled };
  }
  if (dbStatus === "cancelled") {
    return { state: LifecycleState.ARCHIVED, policy: null, scheduledSuspension: scheduled };
  }
  return { state: LifecycleState.ACTIVE, policy: null, scheduledSuspension: scheduled };
}

export function deriveOutletLifecycleState(
  outletSlug: string,
  tenantSettings: unknown,
): { state: LifecycleState; policy: LifecyclePolicyRecord | null } {
  const lc = extractLifecycleSettings(tenantSettings);
  const policy = lc.outlets?.[outletSlug] ?? null;
  return {
    state: policy?.state ?? LifecycleState.ACTIVE,
    policy,
  };
}

export function deriveMembershipLifecycleState(
  userSlug: string,
  tenantSettings: unknown,
): { state: LifecycleState; policy: LifecyclePolicyRecord | null } {
  const lc = extractLifecycleSettings(tenantSettings);
  const policy = lc.memberships?.[userSlug] ?? null;
  return {
    state: policy?.state ?? LifecycleState.ACTIVE,
    policy,
  };
}

export function hasActiveSecurityOrLegalBlock(tenantSettings: unknown): boolean {
  const lc = extractLifecycleSettings(tenantSettings);
  if (!lc.tenant) return false;
  return (
    lc.tenant.state === LifecycleState.BLOCKED ||
    isSecurityOrLegalReason(lc.tenant.reason)
  );
}

function mapLifecycleToTenantDbStatus(
  state: LifecycleState,
  currentDbStatus: TenantStatus,
): TenantStatus {
  switch (state) {
    case LifecycleState.ACTIVE:
      return currentDbStatus === "trial" ? "trial" : "active";
    case LifecycleState.RESTRICTED:
      return "past_due";
    case LifecycleState.SUSPENDED:
    case LifecycleState.BLOCKED:
      return "suspended";
    case LifecycleState.ARCHIVED:
      return "cancelled";
  }
}

function mapLifecycleToUserDbStatus(state: LifecycleState): {
  status: UserStatus;
  isActive: boolean;
} {
  switch (state) {
    case LifecycleState.ACTIVE:
    case LifecycleState.RESTRICTED:
      return { status: "active", isActive: true };
    case LifecycleState.SUSPENDED:
    case LifecycleState.BLOCKED:
      return { status: "suspended", isActive: false };
    case LifecycleState.ARCHIVED:
      return { status: "inactive", isActive: false };
  }
}

async function computeOpenObligations(tenantId: string, outletId?: string) {
  const outletFilter = outletId ? { outletId } : {};
  const [
    openOrders,
    activeKitchenTickets,
    openCashRegisters,
    pendingPayments,
    pendingRefunds,
    inTransitTransfers,
    activeSessions,
  ] = await Promise.all([
    prisma.cafeOrder.count({
      where: {
        tenantId,
        ...outletFilter,
        status: { in: ["open", "preparing", "ready"] },
      },
    }),
    prisma.kitchenTicket.count({
      where: {
        tenantId,
        ...outletFilter,
        status: { in: ["queued", "preparing"] },
      },
    }),
    prisma.cashRegister.count({
      where: {
        tenantId,
        ...outletFilter,
        status: "open",
      },
    }),
    prisma.paymentIntent.count({
      where: {
        tenantId,
        ...outletFilter,
        status: { in: ["initiating", "pending", "unknown"] },
      },
    }),
    prisma.refund.count({
      where: {
        tenantId,
        ...outletFilter,
        status: { in: ["requested", "approved", "processing"] },
      },
    }),
    prisma.stockTransfer.count({
      where: {
        tenantId,
        ...(outletId
          ? { OR: [{ fromOutletId: outletId }, { toOutletId: outletId }] }
          : {}),
        status: { in: ["dispatched", "partially_received"] },
      },
    }),
    prisma.refreshToken.count({
      where: {
        tenantId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    }),
  ]);

  return {
    openOrders,
    activeKitchenTickets,
    openCashRegisters,
    pendingPayments,
    pendingRefunds,
    inTransitTransfers,
    activeSessions,
  };
}

export async function getTenantLifecycleSnapshot(tenantSlug: string) {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: tenantSlug },
    include: {
      outlets: {
        orderBy: { createdAt: "asc" },
        select: { outletId: true, slug: true, name: true, address: true },
      },
      users: {
        where: { deletedAt: null, role: { in: ["owner", "admin", "manager", "branch_manager"] } },
        orderBy: { createdAt: "asc" },
        select: {
          userId: true,
          slug: true,
          name: true,
          email: true,
          role: true,
          status: true,
          isActive: true,
          outletId: true,
        },
      },
      subscriptions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          subscriptionId: true,
          status: true,
          manualSecurityHold: true,
          currentPeriodEnd: true,
        },
      },
    },
  });

  if (!tenant) {
    throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");
  }

  const derived = deriveTenantLifecycleState(tenant.status, tenant.settings);
  const lc = extractLifecycleSettings(tenant.settings);
  const latestSub = tenant.subscriptions[0] ?? null;
  const obligations = await computeOpenObligations(tenant.tenantId);

  const effectivePosWrite = evaluateEffectiveAccess({
    operation: AccessOperation.WRITE_POS,
    tenantState: derived.state,
    tenantReason: derived.policy?.reason ?? null,
    tenantWindDownAllowed: derived.policy?.windDownAllowed ?? false,
    subscriptionStatus: (latestSub?.status as
      | "trialing"
      | "active"
      | "past_due"
      | "suspended"
      | "cancelled"
      | "expired") ?? "active",
    subscriptionSecurityHold: latestSub?.manualSecurityHold ?? false,
    userState: LifecycleState.ACTIVE,
  });

  const history = await prisma.auditLog.findMany({
    where: {
      tenantId: tenant.tenantId,
      action: {
        in: [
          "tenant.lifecycle_changed",
          "tenant.suspension_scheduled",
          "tenant.scheduled_suspension_cancelled",
          "outlet.lifecycle_changed",
          "user.lifecycle_changed",
          "tenant.suspended",
          "tenant.activated",
          "subscription.suspended",
          "subscription.reactivated",
        ],
      },
    },
    orderBy: { createdAt: "desc" },
    take: 25,
    select: {
      auditId: true,
      action: true,
      entity: true,
      entitySlug: true,
      reason: true,
      severity: true,
      before: true,
      after: true,
      createdAt: true,
      actor: { select: { slug: true, name: true, role: true } },
    },
  });

  return {
    tenant: {
      slug: tenant.slug,
      name: tenant.name,
      dbStatus: tenant.status,
      lifecycleState: derived.state,
      policy: derived.policy,
      scheduledSuspension: derived.scheduledSuspension,
      disabledFeatures: lc.disabledFeatures ?? {},
      restrictedProviders: lc.restrictedProviders ?? {},
    },
    subscription: latestSub,
    effectiveAccess: effectivePosWrite,
    obligations,
    outlets: tenant.outlets.map((o) => {
      const outletLc = deriveOutletLifecycleState(o.slug, tenant.settings);
      const effectiveOutlet = evaluateEffectiveAccess({
        operation: AccessOperation.WRITE_POS,
        tenantState: derived.state,
        tenantReason: derived.policy?.reason ?? null,
        subscriptionStatus: (latestSub?.status as
          | "trialing"
          | "active"
          | "past_due"
          | "suspended"
          | "cancelled"
          | "expired") ?? "active",
        subscriptionSecurityHold: latestSub?.manualSecurityHold ?? false,
        outletState: outletLc.state,
        outletReason: outletLc.policy?.reason ?? null,
        userState: LifecycleState.ACTIVE,
      });
      return {
        slug: o.slug,
        name: o.name,
        address: o.address,
        lifecycleState: outletLc.state,
        policy: outletLc.policy,
        effectivePosAccess: effectiveOutlet.allowed,
        blockingGate: effectiveOutlet.blockingGate,
      };
    }),
    administrators: tenant.users.map((u) => {
      const memLc = deriveMembershipLifecycleState(u.slug, tenant.settings);
      return {
        slug: u.slug,
        name: u.name,
        email: u.email,
        role: u.role,
        accountStatus: u.status,
        isActive: u.isActive,
        membershipState: memLc.state,
        membershipPolicy: memLc.policy,
      };
    }),
    history,
  };
}

export async function previewLifecycleImpact(params: {
  tenantSlug: string;
  targetType: LifecycleTargetType;
  targetSlug?: string;
  targetState: LifecycleState;
}) {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: params.tenantSlug },
    select: { tenantId: true, slug: true, name: true, status: true, settings: true },
  });
  if (!tenant) {
    throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");
  }

  let outletId: string | undefined;
  let lastAdminBlocked = false;

  if (params.targetType === LifecycleTargetType.OUTLET && params.targetSlug) {
    const outlet = await prisma.outlet.findFirst({
      where: { tenantId: tenant.tenantId, slug: params.targetSlug },
      select: { outletId: true },
    });
    if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    outletId = outlet.outletId;
  }

  if (
    (params.targetType === LifecycleTargetType.USER ||
      params.targetType === LifecycleTargetType.MEMBERSHIP) &&
    params.targetSlug &&
    params.targetState !== LifecycleState.ACTIVE
  ) {
    const targetUser = await prisma.user.findFirst({
      where: { tenantId: tenant.tenantId, slug: params.targetSlug, deletedAt: null },
      select: { userId: true, role: true },
    });
    if (targetUser && (targetUser.role === "owner" || targetUser.role === "admin")) {
      const otherActiveOwners = await prisma.user.count({
        where: {
          tenantId: tenant.tenantId,
          deletedAt: null,
          isActive: true,
          status: "active",
          role: { in: ["owner", "admin"] },
          userId: { not: targetUser.userId },
        },
      });
      if (otherActiveOwners === 0) {
        lastAdminBlocked = true;
      }
    }
  }

  const obligations = await computeOpenObligations(tenant.tenantId, outletId);
  const warnings: string[] = [];

  if (obligations.openOrders > 0) {
    warnings.push(`${obligations.openOrders} open order(s) are currently active.`);
  }
  if (obligations.openCashRegisters > 0) {
    warnings.push(`${obligations.openCashRegisters} cash register(s) are still open.`);
  }
  if (obligations.pendingPayments > 0) {
    warnings.push(
      `${obligations.pendingPayments} pending digital payment(s) will remain eligible for system recovery.`,
    );
  }
  if (obligations.inTransitTransfers > 0) {
    warnings.push(
      `${obligations.inTransitTransfers} in-transit stock transfer(s) require resolution.`,
    );
  }
  if (lastAdminBlocked) {
    warnings.push(
      "Target is the last active business owner/administrator. An explicit recovery approval reference is required.",
    );
  }

  return {
    tenantSlug: tenant.slug,
    targetType: params.targetType,
    targetSlug: params.targetSlug ?? tenant.slug,
    targetState: params.targetState,
    obligations,
    lastAdminGuardTriggered: lastAdminBlocked,
    warnings,
  };
}

export async function transitionTenantLifecycle(params: {
  tenantSlug: string;
  targetState: LifecycleState;
  reason: SuspensionReason | null;
  internalNote?: string;
  approvalRef?: string;
  expiresAt?: string;
  windDownAllowed?: boolean;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({
    where: { slug: params.tenantSlug },
  });
  if (!tenant) {
    throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");
  }

  const current = deriveTenantLifecycleState(tenant.status, tenant.settings);
  assertValidLifecycleTransition(LifecycleTargetType.TENANT, current.state, params.targetState);

  if (params.targetState !== LifecycleState.ACTIVE && !params.reason) {
    throw new AppError("A canonical suspension/restriction reason is required", 400, "REASON_REQUIRED");
  }

  const nowIso = new Date().toISOString();
  const notice = mapReasonToPublicNotice(
    params.targetState,
    LifecycleTargetType.TENANT,
    params.targetState === LifecycleState.ACTIVE ? null : params.reason,
  );

  const nextPolicy: LifecyclePolicyRecord = {
    state: params.targetState,
    reason: params.targetState === LifecycleState.ACTIVE ? null : params.reason,
    ...notice,
    internalNote: params.internalNote ?? null,
    actorUserId: params.actorUserId,
    scope: LifecycleTargetType.TENANT,
    effectiveAt: nowIso,
    expiresAt: params.expiresAt ?? null,
    policyVersion: (current.policy?.policyVersion ?? 0) + 1,
    approvalRef: params.approvalRef ?? null,
    windDownAllowed: params.windDownAllowed ?? false,
    updatedAt: nowIso,
  };

  const existingLc = extractLifecycleSettings(tenant.settings);
  // IMPORTANT: Preserve child outlet/membership policies independently on tenant reactivation!
  const nextLc: TenantLifecycleSettings = {
    ...existingLc,
    tenant: nextPolicy,
    scheduledSuspension:
      params.targetState === LifecycleState.ACTIVE ? null : existingLc.scheduledSuspension ?? null,
  };

  const nextDbStatus = mapLifecycleToTenantDbStatus(params.targetState, tenant.status);
  const securityHold =
    params.targetState === LifecycleState.BLOCKED ||
    (params.targetState !== LifecycleState.ACTIVE && isSecurityOrLegalReason(params.reason));

  const revokedSessions = await prisma.$transaction(async (tx) => {
    await tx.tenant.update({
      where: { tenantId: tenant.tenantId },
      data: {
        status: nextDbStatus,
        settings: mergeLifecycleSettings(tenant.settings, nextLc),
      },
    });

    // Synchronize subscription security hold flag
    await tx.subscription.updateMany({
      where: { tenantId: tenant.tenantId },
      data: {
        manualSecurityHold: params.targetState === LifecycleState.ACTIVE ? false : securityHold,
      },
    });

    // Revoke active tenant refresh tokens immediately on security block, archival, or suspension without wind-down
    if (
      params.targetState === LifecycleState.BLOCKED ||
      params.targetState === LifecycleState.ARCHIVED ||
      (params.targetState === LifecycleState.SUSPENDED && !params.windDownAllowed)
    ) {
      const revoked = await tx.refreshToken.updateMany({
        where: { tenantId: tenant.tenantId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      return revoked.count;
    }
    return 0;
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "tenant.lifecycle_changed",
    entity: "tenant",
    entityId: tenant.tenantId,
    entitySlug: tenant.slug,
    before: { state: current.state, dbStatus: tenant.status, reason: current.policy?.reason ?? null },
    after: {
      state: params.targetState,
      dbStatus: nextDbStatus,
      reason: nextPolicy.reason,
      approvalRef: nextPolicy.approvalRef,
      revokedSessions,
    },
    reason: params.internalNote || params.reason || "Lifecycle state transition",
    severity:
      params.targetState === LifecycleState.BLOCKED || params.targetState === LifecycleState.ARCHIVED
        ? "critical"
        : params.targetState === LifecycleState.SUSPENDED
          ? "warning"
          : "notice",
  });

  return {
    tenantSlug: tenant.slug,
    previousState: current.state,
    lifecycleState: params.targetState,
    dbStatus: nextDbStatus,
    policy: nextPolicy,
    revokedSessions,
  };
}

export async function scheduleTenantSuspension(params: {
  tenantSlug: string;
  targetState: "RESTRICTED" | "SUSPENDED";
  reason: SuspensionReason;
  scheduledFor: string;
  internalNote?: string;
  approvalRef?: string;
  windDownAllowed?: boolean;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({ where: { slug: params.tenantSlug } });
  if (!tenant) throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");

  const scheduledDate = new Date(params.scheduledFor);
  if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
    throw new AppError("scheduledFor must be a valid future ISO timestamp", 400, "INVALID_SCHEDULE");
  }

  const record: ScheduledSuspensionRecord = {
    targetState: params.targetState,
    reason: params.reason,
    internalNote: params.internalNote ?? null,
    scheduledFor: scheduledDate.toISOString(),
    scheduledByUserId: params.actorUserId,
    scheduledAt: new Date().toISOString(),
    approvalRef: params.approvalRef ?? null,
    windDownAllowed: params.windDownAllowed ?? true,
  };

  const existingLc = extractLifecycleSettings(tenant.settings);
  await prisma.tenant.update({
    where: { tenantId: tenant.tenantId },
    data: {
      settings: mergeLifecycleSettings(tenant.settings, {
        ...existingLc,
        scheduledSuspension: record,
      }),
    },
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "tenant.suspension_scheduled",
    entity: "tenant",
    entityId: tenant.tenantId,
    entitySlug: tenant.slug,
    after: record as unknown as Prisma.InputJsonValue,
    reason: params.internalNote || params.reason,
    severity: "warning",
  });

  return record;
}

export async function cancelScheduledSuspension(params: {
  tenantSlug: string;
  reason: string;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({ where: { slug: params.tenantSlug } });
  if (!tenant) throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");

  const existingLc = extractLifecycleSettings(tenant.settings);
  const previous = existingLc.scheduledSuspension ?? null;

  await prisma.tenant.update({
    where: { tenantId: tenant.tenantId },
    data: {
      settings: mergeLifecycleSettings(tenant.settings, {
        ...existingLc,
        scheduledSuspension: null,
      }),
    },
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "tenant.scheduled_suspension_cancelled",
    entity: "tenant",
    entityId: tenant.tenantId,
    entitySlug: tenant.slug,
    before: (previous ?? {}) as unknown as Prisma.InputJsonValue,
    after: { scheduledSuspension: null },
    reason: params.reason,
    severity: "notice",
  });

  return { cancelled: true, previous };
}

export async function transitionOutletLifecycle(params: {
  tenantSlug: string;
  outletSlug: string;
  targetState: LifecycleState;
  reason: SuspensionReason | null;
  internalNote?: string;
  approvalRef?: string;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({ where: { slug: params.tenantSlug } });
  if (!tenant) throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");

  const outlet = await prisma.outlet.findFirst({
    where: { tenantId: tenant.tenantId, slug: params.outletSlug },
  });
  if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");

  const current = deriveOutletLifecycleState(outlet.slug, tenant.settings);
  assertValidLifecycleTransition(LifecycleTargetType.OUTLET, current.state, params.targetState);

  const nowIso = new Date().toISOString();
  const notice = mapReasonToPublicNotice(
    params.targetState,
    LifecycleTargetType.OUTLET,
    params.targetState === LifecycleState.ACTIVE ? null : params.reason,
  );

  const nextPolicy: LifecyclePolicyRecord = {
    state: params.targetState,
    reason: params.targetState === LifecycleState.ACTIVE ? null : params.reason,
    ...notice,
    internalNote: params.internalNote ?? null,
    actorUserId: params.actorUserId,
    scope: LifecycleTargetType.OUTLET,
    effectiveAt: nowIso,
    expiresAt: null,
    policyVersion: (current.policy?.policyVersion ?? 0) + 1,
    approvalRef: params.approvalRef ?? null,
    windDownAllowed: false,
    updatedAt: nowIso,
  };

  const existingLc = extractLifecycleSettings(tenant.settings);
  const nextLc: TenantLifecycleSettings = {
    ...existingLc,
    outlets: {
      ...(existingLc.outlets ?? {}),
      [outlet.slug]: nextPolicy,
    },
  };

  await prisma.tenant.update({
    where: { tenantId: tenant.tenantId },
    data: {
      settings: mergeLifecycleSettings(tenant.settings, nextLc),
    },
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    outletId: outlet.outletId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "outlet.lifecycle_changed",
    entity: "outlet",
    entityId: outlet.outletId,
    entitySlug: outlet.slug,
    before: { state: current.state },
    after: { state: params.targetState, reason: nextPolicy.reason },
    reason: params.internalNote || params.reason || "Outlet lifecycle updated",
    severity: params.targetState === LifecycleState.ACTIVE ? "notice" : "warning",
  });

  return {
    tenantSlug: tenant.slug,
    outletSlug: outlet.slug,
    previousState: current.state,
    lifecycleState: params.targetState,
    policy: nextPolicy,
  };
}

export async function transitionUserLifecycle(params: {
  tenantSlug: string;
  userSlug: string;
  scope: "USER" | "MEMBERSHIP";
  targetState: LifecycleState;
  reason: SuspensionReason | null;
  internalNote?: string;
  recoveryApprovalRef?: string;
  actorUserId: string;
  actorRole: UserRole;
}) {
  const tenant = await prisma.tenant.findFirst({ where: { slug: params.tenantSlug } });
  if (!tenant) throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");

  const user = await prisma.user.findFirst({
    where: { tenantId: tenant.tenantId, slug: params.userSlug, deletedAt: null },
  });
  if (!user) throw new AppError("User not found", 404, "USER_NOT_FOUND");

  // Guard: Prevent accidental suspension/blocking of the last eligible business owner/admin
  if (
    params.targetState !== LifecycleState.ACTIVE &&
    (user.role === "owner" || user.role === "admin")
  ) {
    const otherActiveAdmins = await prisma.user.count({
      where: {
        tenantId: tenant.tenantId,
        deletedAt: null,
        isActive: true,
        status: "active",
        role: { in: ["owner", "admin"] },
        userId: { not: user.userId },
      },
    });
    if (otherActiveAdmins === 0 && !params.recoveryApprovalRef) {
      throw new AppError(
        "Cannot suspend or block the last active business administrator without an approved recovery reference (recoveryApprovalRef).",
        409,
        "LAST_ADMIN_PROTECTION",
      );
    }
  }

  const nowIso = new Date().toISOString();
  const targetType =
    params.scope === "MEMBERSHIP"
      ? LifecycleTargetType.MEMBERSHIP
      : LifecycleTargetType.USER;

  const currentMembership = deriveMembershipLifecycleState(user.slug, tenant.settings);
  const currentUserState: LifecycleState =
    user.status === "suspended"
      ? LifecycleState.SUSPENDED
      : user.status === "inactive"
        ? LifecycleState.ARCHIVED
        : LifecycleState.ACTIVE;

  const fromState = params.scope === "MEMBERSHIP" ? currentMembership.state : currentUserState;
  assertValidLifecycleTransition(targetType, fromState, params.targetState);

  const notice = mapReasonToPublicNotice(
    params.targetState,
    targetType,
    params.targetState === LifecycleState.ACTIVE ? null : params.reason,
  );

  const nextPolicy: LifecyclePolicyRecord = {
    state: params.targetState,
    reason: params.targetState === LifecycleState.ACTIVE ? null : params.reason,
    ...notice,
    internalNote: params.internalNote ?? null,
    actorUserId: params.actorUserId,
    scope: targetType,
    effectiveAt: nowIso,
    expiresAt: null,
    policyVersion: (currentMembership.policy?.policyVersion ?? 0) + 1,
    approvalRef: params.recoveryApprovalRef ?? null,
    windDownAllowed: false,
    updatedAt: nowIso,
  };

  let revokedTokens = 0;

  await prisma.$transaction(async (tx) => {
    if (params.scope === "USER") {
      const mapped = mapLifecycleToUserDbStatus(params.targetState);
      await tx.user.update({
        where: { userId: user.userId },
        data: { status: mapped.status, isActive: mapped.isActive },
      });
    } else {
      const existingLc = extractLifecycleSettings(tenant.settings);
      await tx.tenant.update({
        where: { tenantId: tenant.tenantId },
        data: {
          settings: mergeLifecycleSettings(tenant.settings, {
            ...existingLc,
            memberships: {
              ...(existingLc.memberships ?? {}),
              [user.slug]: nextPolicy,
            },
          }),
        },
      });
    }

    // Revoke ONLY this user's sessions — NEVER suspend the tenant
    if (params.targetState !== LifecycleState.ACTIVE) {
      const revoked = await tx.refreshToken.updateMany({
        where: { tenantId: tenant.tenantId, userId: user.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      revokedTokens = revoked.count;
    }
  });

  await auditService.recordAuditEvent({
    tenantId: tenant.tenantId,
    userId: params.actorUserId,
    role: params.actorRole,
    action: "user.lifecycle_changed",
    entity: params.scope === "MEMBERSHIP" ? "membership" : "user",
    entityId: user.userId,
    entitySlug: user.slug,
    before: { state: fromState, role: user.role },
    after: {
      state: params.targetState,
      scope: params.scope,
      recoveryApprovalRef: params.recoveryApprovalRef ?? null,
      revokedTokens,
    },
    reason: params.internalNote || params.reason || "User lifecycle updated",
    severity: params.targetState === LifecycleState.BLOCKED ? "critical" : "warning",
  });

  return {
    tenantSlug: tenant.slug,
    userSlug: user.slug,
    scope: params.scope,
    previousState: fromState,
    lifecycleState: params.targetState,
    revokedTokens,
  };
}

/**
 * Public-safe effective access snapshot for tenant web & mobile clients.
 * Redacts confidential internal investigation notes.
 */
export async function getTenantEffectiveAccessForClient(params: {
  tenantId: string;
  userSlug: string;
  outletId?: string | null;
}) {
  const tenant = await prisma.tenant.findFirst({
    where: { tenantId: params.tenantId },
    select: {
      slug: true,
      name: true,
      status: true,
      settings: true,
      subscriptions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, manualSecurityHold: true, currentPeriodEnd: true },
      },
    },
  });
  if (!tenant) throw new AppError("Tenant not found", 404);

  let outletState: LifecycleState = LifecycleState.ACTIVE;
  let outletReason: SuspensionReason | null = null;
  if (params.outletId) {
    const outlet = await prisma.outlet.findFirst({
      where: { tenantId: params.tenantId, outletId: params.outletId },
      select: { slug: true },
    });
    if (outlet) {
      const oLc = deriveOutletLifecycleState(outlet.slug, tenant.settings);
      outletState = oLc.state;
      outletReason = oLc.policy?.reason ?? null;
    }
  }

  const derived = deriveTenantLifecycleState(tenant.status, tenant.settings);
  const memLc = deriveMembershipLifecycleState(params.userSlug, tenant.settings);
  const sub = tenant.subscriptions[0] ?? null;

  const decision = evaluateEffectiveAccess({
    operation: AccessOperation.WRITE_POS,
    tenantState: derived.state,
    tenantReason: derived.policy?.reason ?? null,
    tenantWindDownAllowed: derived.policy?.windDownAllowed ?? false,
    subscriptionStatus: (sub?.status as
      | "trialing"
      | "active"
      | "past_due"
      | "suspended"
      | "cancelled"
      | "expired") ?? "active",
    subscriptionSecurityHold: sub?.manualSecurityHold ?? false,
    outletState,
    outletReason,
    userState: LifecycleState.ACTIVE,
    membershipState: memLc.state,
  });

  return {
    tenantSlug: tenant.slug,
    tenantState: derived.state,
    outletState,
    membershipState: memLc.state,
    subscriptionStatus: sub?.status ?? "active",
    canWritePos: decision.allowed,
    blockingGate: decision.blockingGate,
    publicReasonCode: decision.publicReasonCode,
    publicMessage: decision.publicMessage,
    allowedOperations: decision.allowedOperations,
    canRenewSubscription: decision.allowedOperations.includes(AccessOperation.BILLING_RENEW),
    canContactSupport: decision.allowedOperations.includes(AccessOperation.SUPPORT_ACCESS),
  };
}
