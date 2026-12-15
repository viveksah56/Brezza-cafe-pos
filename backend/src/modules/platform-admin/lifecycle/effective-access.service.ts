/**
 * BREZZA-BUSINESS-LOGIC-FINAL-001
 * Centralized Effective-Access Hierarchy & Lifecycle State Machine
 *
 * Guarantees:
 * 1. Explicit valid state transitions (no arbitrary CRUD status mutations).
 * 2. Parent restriction ALWAYS wins over child activation.
 * 3. Child statuses are preserved independently (reactivating a tenant does NOT
 *    automatically unblock compromised users, reactivate suspended outlets, or
 *    enable unqualified payment providers).
 * 4. Security/legal blocks are NEVER lifted by subscription payments.
 * 5. Scoped system recovery (payment callbacks/reconciliation) remains available
 *    without letting suspended users create new sales.
 */

import { AppError } from "@/error/app-error.js";
import {
  AccessOperation,
  isSecurityOrLegalReason,
  LifecycleState,
  LifecycleTargetType,
  mapReasonToPublicNotice,
  type LifecyclePolicyRecord,
  type SuspensionReason,
} from "./lifecycle.enums.js";

/** Explicit valid state transitions per target type */
export const LIFECYCLE_TRANSITIONS: Record<
  LifecycleTargetType,
  Record<LifecycleState, readonly LifecycleState[]>
> = {
  TENANT: {
    ACTIVE: ["RESTRICTED", "SUSPENDED", "BLOCKED", "ARCHIVED"],
    RESTRICTED: ["ACTIVE", "SUSPENDED", "BLOCKED", "ARCHIVED"],
    SUSPENDED: ["ACTIVE", "RESTRICTED", "BLOCKED", "ARCHIVED"],
    BLOCKED: ["ACTIVE", "SUSPENDED", "ARCHIVED"],
    ARCHIVED: [], // Permanent archival — requires formal data-restoration procedure
  },
  OUTLET: {
    ACTIVE: ["RESTRICTED", "SUSPENDED", "ARCHIVED"],
    RESTRICTED: ["ACTIVE", "SUSPENDED", "ARCHIVED"],
    SUSPENDED: ["ACTIVE", "RESTRICTED", "ARCHIVED"],
    BLOCKED: ["ACTIVE", "SUSPENDED", "ARCHIVED"],
    ARCHIVED: [],
  },
  USER: {
    ACTIVE: ["RESTRICTED", "SUSPENDED", "BLOCKED", "ARCHIVED"],
    RESTRICTED: ["ACTIVE", "SUSPENDED", "BLOCKED", "ARCHIVED"],
    SUSPENDED: ["ACTIVE", "BLOCKED", "ARCHIVED"],
    BLOCKED: ["ACTIVE", "SUSPENDED", "ARCHIVED"],
    ARCHIVED: [],
  },
  MEMBERSHIP: {
    ACTIVE: ["RESTRICTED", "SUSPENDED", "BLOCKED", "ARCHIVED"],
    RESTRICTED: ["ACTIVE", "SUSPENDED", "ARCHIVED"],
    SUSPENDED: ["ACTIVE", "RESTRICTED", "ARCHIVED"],
    BLOCKED: ["ACTIVE", "ARCHIVED"],
    ARCHIVED: [],
  },
  DEVICE: {
    ACTIVE: ["RESTRICTED", "SUSPENDED", "BLOCKED", "ARCHIVED"],
    RESTRICTED: ["ACTIVE", "SUSPENDED", "BLOCKED", "ARCHIVED"],
    SUSPENDED: ["ACTIVE", "BLOCKED", "ARCHIVED"],
    BLOCKED: ["ARCHIVED"],
    ARCHIVED: [],
  },
  FEATURE: {
    ACTIVE: ["RESTRICTED", "SUSPENDED"],
    RESTRICTED: ["ACTIVE", "SUSPENDED"],
    SUSPENDED: ["ACTIVE"],
    BLOCKED: ["ACTIVE"],
    ARCHIVED: [],
  },
  PAYMENT_PROVIDER: {
    ACTIVE: ["RESTRICTED", "SUSPENDED", "BLOCKED"],
    RESTRICTED: ["ACTIVE", "SUSPENDED", "BLOCKED"],
    SUSPENDED: ["ACTIVE", "BLOCKED"],
    BLOCKED: ["ACTIVE"],
    ARCHIVED: [],
  },
};

export function assertValidLifecycleTransition(
  targetType: LifecycleTargetType,
  fromState: LifecycleState,
  toState: LifecycleState,
): void {
  if (fromState === toState) {
    throw new AppError(
      `${targetType} is already in ${toState} state`,
      409,
      "LIFECYCLE_ALREADY_IN_STATE",
    );
  }
  const allowed = LIFECYCLE_TRANSITIONS[targetType][fromState] ?? [];
  if (!allowed.includes(toState)) {
    throw new AppError(
      `Invalid ${targetType} lifecycle transition from ${fromState} to ${toState}`,
      409,
      "INVALID_LIFECYCLE_TRANSITION",
    );
  }
}

export interface EffectiveAccessInput {
  operation: AccessOperation;
  systemAvailable?: boolean;
  isSystemRecoveryService?: boolean;
  tenantState: LifecycleState;
  tenantReason?: SuspensionReason | null;
  tenantWindDownAllowed?: boolean;
  subscriptionStatus: "trialing" | "active" | "past_due" | "suspended" | "cancelled" | "expired";
  subscriptionSecurityHold?: boolean;
  outletState?: LifecycleState;
  outletReason?: SuspensionReason | null;
  userState: LifecycleState;
  userReason?: SuspensionReason | null;
  membershipState?: LifecycleState;
  deviceRevoked?: boolean;
  featureDisabled?: boolean;
  providerQualified?: boolean;
}

export interface EffectiveAccessDecision {
  allowed: boolean;
  blockingGate:
    | "NONE"
    | "SYSTEM"
    | "TENANT_LIFECYCLE"
    | "SUBSCRIPTION"
    | "OUTLET_LIFECYCLE"
    | "USER_ACCOUNT"
    | "MEMBERSHIP"
    | "DEVICE"
    | "FEATURE"
    | "PAYMENT_PROVIDER";
  errorCode: string;
  httpStatus: number;
  publicReasonCode: LifecyclePolicyRecord["publicReasonCode"];
  publicMessage: string;
  allowedOperations: AccessOperation[];
}

/**
 * Centralized parent-to-child effective-access gate evaluation.
 * Every applicable gate must permit the operation; a child activation
 * can NEVER override a parent restriction.
 */
export function evaluateEffectiveAccess(
  input: EffectiveAccessInput,
): EffectiveAccessDecision {
  // Gate 1: System availability
  if (input.systemAvailable === false) {
    return {
      allowed: false,
      blockingGate: "SYSTEM",
      errorCode: "SYSTEM_MAINTENANCE",
      httpStatus: 503,
      publicReasonCode: "ACCOUNT_SUSPENDED",
      publicMessage: "Platform maintenance is in progress. Please retry shortly.",
      allowedOperations: [],
    };
  }

  // Narrowly scoped authenticated system recovery service (e.g., delayed webhook/reconciliation)
  if (
    input.isSystemRecoveryService &&
    input.operation === AccessOperation.PAYMENT_RECOVERY
  ) {
    return {
      allowed: true,
      blockingGate: "NONE",
      errorCode: "OK",
      httpStatus: 200,
      publicReasonCode: "NONE",
      publicMessage: "Scoped system payment recovery permitted.",
      allowedOperations: [AccessOperation.PAYMENT_RECOVERY],
    };
  }

  const securityBlock =
    input.tenantState === LifecycleState.BLOCKED ||
    input.subscriptionSecurityHold === true ||
    isSecurityOrLegalReason(input.tenantReason);

  // Gate 2: Tenant lifecycle (Parent gate — overrides all children)
  if (input.tenantState === LifecycleState.ARCHIVED) {
    const notice = mapReasonToPublicNotice(LifecycleState.ARCHIVED, LifecycleTargetType.TENANT, input.tenantReason ?? null);
    return {
      allowed: false,
      blockingGate: "TENANT_LIFECYCLE",
      errorCode: "TENANT_ARCHIVED",
      httpStatus: 403,
      ...notice,
      allowedOperations: [],
    };
  }

  if (securityBlock) {
    const notice = mapReasonToPublicNotice(
      LifecycleState.BLOCKED,
      LifecycleTargetType.TENANT,
      input.tenantReason ?? "SECURITY_INCIDENT",
    );
    const allowedOps: AccessOperation[] = [AccessOperation.SUPPORT_ACCESS];
    if (!allowedOps.includes(input.operation)) {
      return {
        allowed: false,
        blockingGate: "TENANT_LIFECYCLE",
        errorCode: "TENANT_SECURITY_BLOCKED",
        httpStatus: 403,
        ...notice,
        allowedOperations: allowedOps,
      };
    }
  }

  if (input.tenantState === LifecycleState.SUSPENDED) {
    const allowedOps: AccessOperation[] = [
      AccessOperation.READ,
      AccessOperation.BILLING_RENEW,
      AccessOperation.DATA_EXPORT,
      AccessOperation.SUPPORT_ACCESS,
    ];
    if (input.tenantWindDownAllowed) {
      allowedOps.push(AccessOperation.PAYMENT_RECOVERY);
    }
    if (!allowedOps.includes(input.operation)) {
      const notice = mapReasonToPublicNotice(
        LifecycleState.SUSPENDED,
        LifecycleTargetType.TENANT,
        input.tenantReason ?? null,
      );
      return {
        allowed: false,
        blockingGate: "TENANT_LIFECYCLE",
        errorCode: "TENANT_SUSPENDED",
        httpStatus: 403,
        ...notice,
        allowedOperations: allowedOps,
      };
    }
  }

  if (input.tenantState === LifecycleState.RESTRICTED) {
    const allowedOps: AccessOperation[] = [
      AccessOperation.READ,
      AccessOperation.BILLING_RENEW,
      AccessOperation.DATA_EXPORT,
      AccessOperation.SUPPORT_ACCESS,
      AccessOperation.PAYMENT_RECOVERY,
    ];
    if (!allowedOps.includes(input.operation)) {
      const notice = mapReasonToPublicNotice(
        LifecycleState.RESTRICTED,
        LifecycleTargetType.TENANT,
        input.tenantReason ?? null,
      );
      return {
        allowed: false,
        blockingGate: "TENANT_LIFECYCLE",
        errorCode: "TENANT_RESTRICTED",
        httpStatus: 403,
        ...notice,
        allowedOperations: allowedOps,
      };
    }
  }

  // Gate 3: Subscription eligibility (separate from security/legal hold)
  if (
    input.subscriptionStatus === "expired" ||
    input.subscriptionStatus === "cancelled" ||
    input.subscriptionStatus === "suspended"
  ) {
    const allowedOps: AccessOperation[] = [
      AccessOperation.READ,
      AccessOperation.BILLING_RENEW,
      AccessOperation.DATA_EXPORT,
      AccessOperation.SUPPORT_ACCESS,
    ];
    if (!allowedOps.includes(input.operation)) {
      return {
        allowed: false,
        blockingGate: "SUBSCRIPTION",
        errorCode: "SUBSCRIPTION_INACTIVE",
        httpStatus: 403,
        publicReasonCode: "SUBSCRIPTION_EXPIRED",
        publicMessage:
          "Subscription is inactive. Renew your plan to resume POS and write operations.",
        allowedOperations: allowedOps,
      };
    }
  }

  // Gate 4: Outlet lifecycle (Independent per branch; never overrides tenant block)
  if (input.outletState && input.outletState !== LifecycleState.ACTIVE) {
    const outletAllowed: AccessOperation[] =
      input.outletState === LifecycleState.ARCHIVED
        ? [AccessOperation.READ]
        : [AccessOperation.READ, AccessOperation.DATA_EXPORT, AccessOperation.SUPPORT_ACCESS];

    if (!outletAllowed.includes(input.operation)) {
      const notice = mapReasonToPublicNotice(
        input.outletState,
        LifecycleTargetType.OUTLET,
        input.outletReason ?? null,
      );
      return {
        allowed: false,
        blockingGate: "OUTLET_LIFECYCLE",
        errorCode: `OUTLET_${input.outletState}`,
        httpStatus: 403,
        ...notice,
        allowedOperations: outletAllowed,
      };
    }
  }

  // Gate 5: User account status (Independent of tenant status)
  if (input.userState !== LifecycleState.ACTIVE) {
    const notice = mapReasonToPublicNotice(
      input.userState,
      LifecycleTargetType.USER,
      input.userReason ?? null,
    );
    return {
      allowed: false,
      blockingGate: "USER_ACCOUNT",
      errorCode: `USER_${input.userState}`,
      httpStatus: 401,
      ...notice,
      allowedOperations: [],
    };
  }

  // Gate 6: Tenant membership status
  if (input.membershipState && input.membershipState !== LifecycleState.ACTIVE) {
    const membershipAllowed: AccessOperation[] =
      input.membershipState === LifecycleState.RESTRICTED ? [AccessOperation.READ] : [];
    if (!membershipAllowed.includes(input.operation)) {
      const notice = mapReasonToPublicNotice(
        input.membershipState,
        LifecycleTargetType.MEMBERSHIP,
        null,
      );
      return {
        allowed: false,
        blockingGate: "MEMBERSHIP",
        errorCode: `MEMBERSHIP_${input.membershipState}`,
        httpStatus: 403,
        ...notice,
        allowedOperations: membershipAllowed,
      };
    }
  }

  // Gate 7: Device authorization
  if (input.deviceRevoked) {
    return {
      allowed: false,
      blockingGate: "DEVICE",
      errorCode: "DEVICE_REVOKED",
      httpStatus: 401,
      publicReasonCode: "SECURITY_REVIEW_REQUIRED",
      publicMessage: "This terminal device has been revoked. Re-enroll with an authorized manager.",
      allowedOperations: [],
    };
  }

  // Gate 8: Feature restriction
  if (input.featureDisabled) {
    return {
      allowed: false,
      blockingGate: "FEATURE",
      errorCode: "FEATURE_RESTRICTED",
      httpStatus: 403,
      publicReasonCode: "FEATURE_RESTRICTED",
      publicMessage: "This feature is currently disabled for your workspace.",
      allowedOperations: [AccessOperation.READ],
    };
  }

  // Gate 9: Payment provider qualification
  if (input.providerQualified === false) {
    return {
      allowed: false,
      blockingGate: "PAYMENT_PROVIDER",
      errorCode: "PAYMENT_PROVIDER_UNAVAILABLE",
      httpStatus: 503,
      publicReasonCode: "PAYMENT_PROVIDER_UNAVAILABLE",
      publicMessage: "Selected payment provider is not qualified or currently unavailable.",
      allowedOperations: [AccessOperation.READ],
    };
  }

  return {
    allowed: true,
    blockingGate: "NONE",
    errorCode: "OK",
    httpStatus: 200,
    publicReasonCode: "NONE",
    publicMessage: "Operational access is active.",
    allowedOperations: Object.values(AccessOperation),
  };
}

/**
 * BREZZA-BUSINESS-LOGIC-FINAL-001 §8: Offline Suspension Safety
 * Evaluates offline operations submitted after reconnect:
 * - Preserves committed records from before suspension / within valid lease.
 * - Quarantines post-suspension or expired-lease submissions without silently deleting them.
 */
export interface OfflineSubmissionCheckInput {
  idempotencyKey: string;
  occurredAt: Date;
  leaseExpiresAt: Date;
  effectiveSuspensionAt: Date | null;
  tenantState: LifecycleState;
  deviceRevoked: boolean;
  userState: LifecycleState;
}

export type OfflineSubmissionDisposition =
  | { action: "ACCEPT"; reason: string }
  | { action: "QUARANTINE"; reason: string }
  | { action: "REJECT_NEW"; reason: string };

export function evaluateOfflineSubmission(
  input: OfflineSubmissionCheckInput,
): OfflineSubmissionDisposition {
  if (input.deviceRevoked) {
    return {
      action: "QUARANTINE",
      reason: "Device was revoked prior to sync; quarantined for authorized manager reconciliation",
    };
  }
  if (input.userState !== LifecycleState.ACTIVE) {
    return {
      action: "QUARANTINE",
      reason: `Submitting user account is ${input.userState}; quarantined without data loss`,
    };
  }
  if (input.occurredAt.getTime() > input.leaseExpiresAt.getTime()) {
    return {
      action: "QUARANTINE",
      reason: "Offline authorization lease expired before operation timestamp; quarantined for review",
    };
  }
  if (
    input.effectiveSuspensionAt &&
    input.occurredAt.getTime() >= input.effectiveSuspensionAt.getTime()
  ) {
    return {
      action: "QUARANTINE",
      reason:
        "Operation occurred after tenant/outlet suspension took effect; quarantined for authorized reconciliation",
    };
  }
  if (
    input.tenantState === LifecycleState.BLOCKED ||
    input.tenantState === LifecycleState.ARCHIVED
  ) {
    return {
      action: "QUARANTINE",
      reason: `Workspace is ${input.tenantState}; pre-suspension offline record preserved in quarantine`,
    };
  }
  return {
    action: "ACCEPT",
    reason: "Valid lease and pre-restriction timestamp verified",
  };
}
