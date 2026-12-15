/**
 * BREZZA-BUSINESS-LOGIC-FINAL-001 §10
 * Tenant & Owner Effective-Access Restriction Banner
 * Displays public-safe restriction state and allowed operations without
 * exposing confidential internal investigation notes.
 */

import { AlertTriangle, CreditCard, LifeBuoy, ShieldAlert } from "lucide-react";
import { Link } from "react-router-dom";
import type { EffectiveAccessClientSnapshot } from "@/features/platform-admin/api/admin-lifecycle.api";
import { PublicRestrictionCode } from "@/lib/enums/domain.enum";

interface LifecycleRestrictionBannerProps {
  access: EffectiveAccessClientSnapshot | null | undefined;
}

const TITLES: Record<PublicRestrictionCode, string> = {
  [PublicRestrictionCode.NONE]: "",
  [PublicRestrictionCode.ACCOUNT_SUSPENDED]: "Workspace Suspended",
  [PublicRestrictionCode.BRANCH_SUSPENDED]: "Branch Suspended",
  [PublicRestrictionCode.SUBSCRIPTION_EXPIRED]:
    "Subscription Expired — Read-Only Mode",
  [PublicRestrictionCode.FEATURE_RESTRICTED]: "Feature Restricted",
  [PublicRestrictionCode.PAYMENT_PROVIDER_UNAVAILABLE]:
    "Payment Provider Unavailable",
  [PublicRestrictionCode.SECURITY_REVIEW_REQUIRED]: "Security Review Required",
  [PublicRestrictionCode.ACCOUNT_ARCHIVED]: "Workspace Archived",
  [PublicRestrictionCode.MEMBERSHIP_RESTRICTED]:
    "Workspace Membership Restricted",
};

export function LifecycleRestrictionBanner({
  access,
}: LifecycleRestrictionBannerProps) {
  if (
    !access ||
    access.canWritePos ||
    access.publicReasonCode === PublicRestrictionCode.NONE
  ) {
    return null;
  }

  const isSecurity =
    access.publicReasonCode === PublicRestrictionCode.SECURITY_REVIEW_REQUIRED ||
    access.publicReasonCode === PublicRestrictionCode.ACCOUNT_ARCHIVED;

  return (
    <div
      role="alert"
      className={
        isSecurity
          ? "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive-background px-4 py-3 text-destructive"
          : "flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning-background px-4 py-3 text-warning"
      }
    >
      <div className="flex items-start gap-3">
        {isSecurity ? (
          <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        )}
        <div className="space-y-0.5">
          <p className="text-sm font-semibold">
            {TITLES[access.publicReasonCode]}
          </p>
          <p className="text-xs opacity-90">{access.publicMessage}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {access.canRenewSubscription && (
          <Link
            to="/billing"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            <CreditCard className="size-4" aria-hidden="true" />
            Renew Subscription
          </Link>
        )}
        {access.canContactSupport && (
          <Link
            to="/support"
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-current/25 bg-card px-3.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
          >
            <LifeBuoy className="size-4" aria-hidden="true" />
            Contact Support
          </Link>
        )}
      </div>
    </div>
  );
}
