/**
 * BREZZA-BUSINESS-LOGIC-FINAL-001
 * Canonical SaaS Lifecycle, Suspension Policy & Effective-Access Enums
 *
 * Separates:
 * - Tenant lifecycle status
 * - Outlet lifecycle status
 * - User account status
 * - Tenant membership status
 * - Subscription eligibility
 * - Device authorization
 * - Feature & payment provider availability
 */

export const LifecycleState = {
  ACTIVE: "ACTIVE",
  RESTRICTED: "RESTRICTED",
  SUSPENDED: "SUSPENDED",
  BLOCKED: "BLOCKED",
  ARCHIVED: "ARCHIVED",
} as const;

export type LifecycleState = (typeof LifecycleState)[keyof typeof LifecycleState];

export const LifecycleTargetType = {
  TENANT: "TENANT",
  OUTLET: "OUTLET",
  USER: "USER",
  MEMBERSHIP: "MEMBERSHIP",
  DEVICE: "DEVICE",
  FEATURE: "FEATURE",
  PAYMENT_PROVIDER: "PAYMENT_PROVIDER",
} as const;

export type LifecycleTargetType =
  (typeof LifecycleTargetType)[keyof typeof LifecycleTargetType];

export const SuspensionReason = {
  NONPAYMENT: "NONPAYMENT",
  SECURITY_INCIDENT: "SECURITY_INCIDENT",
  SUSPECTED_FRAUD: "SUSPECTED_FRAUD",
  MERCHANT_CLOSURE: "MERCHANT_CLOSURE",
  POLICY_VIOLATION: "POLICY_VIOLATION",
  LEGAL_RESTRICTION: "LEGAL_RESTRICTION",
  MAINTENANCE: "MAINTENANCE",
  BRANCH_CLOSURE: "BRANCH_CLOSURE",
} as const;

export type SuspensionReason =
  (typeof SuspensionReason)[keyof typeof SuspensionReason];

/**
 * Security & legal restrictions require explicit authorized reactivation
 * and are NEVER lifted automatically by a subscription payment.
 */
export const SECURITY_OR_LEGAL_REASONS: ReadonlySet<SuspensionReason> = new Set([
  SuspensionReason.SECURITY_INCIDENT,
  SuspensionReason.SUSPECTED_FRAUD,
  SuspensionReason.LEGAL_RESTRICTION,
]);

export const AccessOperation = {
  READ: "READ",
  WRITE_POS: "WRITE_POS",
  WRITE_SETTINGS: "WRITE_SETTINGS",
  BILLING_RENEW: "BILLING_RENEW",
  DATA_EXPORT: "DATA_EXPORT",
  SUPPORT_ACCESS: "SUPPORT_ACCESS",
  PAYMENT_RECOVERY: "PAYMENT_RECOVERY",
  ADMIN_MANAGE: "ADMIN_MANAGE",
} as const;

export type AccessOperation =
  (typeof AccessOperation)[keyof typeof AccessOperation];

export const PublicRestrictionCode = {
  NONE: "NONE",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
  BRANCH_SUSPENDED: "BRANCH_SUSPENDED",
  SUBSCRIPTION_EXPIRED: "SUBSCRIPTION_EXPIRED",
  FEATURE_RESTRICTED: "FEATURE_RESTRICTED",
  PAYMENT_PROVIDER_UNAVAILABLE: "PAYMENT_PROVIDER_UNAVAILABLE",
  SECURITY_REVIEW_REQUIRED: "SECURITY_REVIEW_REQUIRED",
  ACCOUNT_ARCHIVED: "ACCOUNT_ARCHIVED",
  MEMBERSHIP_RESTRICTED: "MEMBERSHIP_RESTRICTED",
} as const;

export type PublicRestrictionCode =
  (typeof PublicRestrictionCode)[keyof typeof PublicRestrictionCode];

export interface LifecyclePolicyRecord {
  state: LifecycleState;
  reason: SuspensionReason | null;
  publicReasonCode: PublicRestrictionCode;
  /** Public-safe guidance shown to tenant users; never contains confidential investigation details. */
  publicMessage: string;
  /** Internal platform-admin reason/notes (redacted from tenant-facing responses). */
  internalNote: string | null;
  actorUserId: string;
  scope: LifecycleTargetType;
  effectiveAt: string;
  expiresAt: string | null;
  policyVersion: number;
  approvalRef: string | null;
  windDownAllowed: boolean;
  updatedAt: string;
}

export interface ScheduledSuspensionRecord {
  targetState: "RESTRICTED" | "SUSPENDED";
  reason: SuspensionReason;
  internalNote: string | null;
  scheduledFor: string;
  scheduledByUserId: string;
  scheduledAt: string;
  approvalRef: string | null;
  windDownAllowed: boolean;
}

export interface TenantLifecycleSettings {
  tenant?: LifecyclePolicyRecord;
  scheduledSuspension?: ScheduledSuspensionRecord | null;
  outlets?: Record<string, LifecyclePolicyRecord>;
  memberships?: Record<string, LifecyclePolicyRecord>;
  disabledFeatures?: Record<string, { disabledAt: string; actorUserId: string; reason: string }>;
  restrictedProviders?: Record<string, { restrictedAt: string; actorUserId: string; reason: string }>;
}

export function isSecurityOrLegalReason(reason: SuspensionReason | null | undefined): boolean {
  return Boolean(reason && SECURITY_OR_LEGAL_REASONS.has(reason));
}

export function mapReasonToPublicNotice(
  state: LifecycleState,
  scope: LifecycleTargetType,
  reason: SuspensionReason | null,
): { publicReasonCode: LifecyclePolicyRecord["publicReasonCode"]; publicMessage: string } {
  if (state === LifecycleState.ACTIVE) {
    return { publicReasonCode: "NONE", publicMessage: "Operational access is active." };
  }
  if (state === LifecycleState.ARCHIVED) {
    return {
      publicReasonCode: "ACCOUNT_ARCHIVED",
      publicMessage: "This workspace or branch has been archived. Contact support for historical record requests.",
    };
  }
  if (isSecurityOrLegalReason(reason) || state === LifecycleState.BLOCKED) {
    return {
      publicReasonCode: "SECURITY_REVIEW_REQUIRED",
      publicMessage:
        "Access is temporarily paused pending a security or compliance review. Contact Brezza Support for assistance.",
    };
  }
  if (scope === LifecycleTargetType.OUTLET) {
    return {
      publicReasonCode: "BRANCH_SUSPENDED",
      publicMessage:
        "This branch is currently suspended. Other authorized branches remain operational.",
    };
  }
  if (scope === LifecycleTargetType.MEMBERSHIP) {
    return {
      publicReasonCode: "MEMBERSHIP_RESTRICTED",
      publicMessage:
        "Your workspace membership is restricted. Contact your café owner or administrator.",
    };
  }
  if (reason === SuspensionReason.NONPAYMENT) {
    return {
      publicReasonCode: "SUBSCRIPTION_EXPIRED",
      publicMessage:
        "Your workspace is in read-only mode due to billing status. Renew your subscription to resume POS operations.",
    };
  }
  return {
    publicReasonCode: "ACCOUNT_SUSPENDED",
    publicMessage:
      "This workspace is currently restricted. Read-only access and support remain available where permitted.",
  };
}
