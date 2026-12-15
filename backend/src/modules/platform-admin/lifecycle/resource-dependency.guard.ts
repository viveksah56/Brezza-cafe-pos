/**
 * BREZZA-EDGE-CASE-FINAL-001 §5 & §12
 * Centralized Resource Dependency & Safe-Archival Policy Evaluator
 *
 * Ensures destructive hard-delete is NEVER allowed on resources referenced by
 * historical transactions, and blocks archival/deactivation when unresolved
 * operational or financial obligations exist.
 */

export type ManagedResourceType =
  | "MENU_CATEGORY"
  | "MENU_ITEM"
  | "PRODUCT_VARIANT"
  | "RECIPE"
  | "SUPPLIER"
  | "CUSTOMER"
  | "STAFF"
  | "TABLE"
  | "KITCHEN_STATION"
  | "PAYMENT_ACCOUNT"
  | "REGISTER"
  | "OUTLET"
  | "SUBSCRIPTION_PLAN"
  | "TAX_CONFIG";

export interface ResourceDependencySnapshot {
  resourceType: ManagedResourceType;
  historicalReferenceCount: number;
  unresolvedObligationCount: number;
  unresolvedObligationSummary?: string;
}

export interface ResourceDispositionDecision {
  allowHardDelete: boolean;
  allowArchiveOrDeactivate: boolean;
  recommendedAction: "HARD_DELETE" | "ARCHIVE_OR_DEACTIVATE" | "BLOCKED";
  errorCode: string;
  reason: string;
}

export function evaluateResourceDisposition(
  snapshot: ResourceDependencySnapshot,
): ResourceDispositionDecision {
  // Never allow archiving or deleting while unresolved operational/financial obligations exist
  if (snapshot.unresolvedObligationCount > 0) {
    return {
      allowHardDelete: false,
      allowArchiveOrDeactivate: false,
      recommendedAction: "BLOCKED",
      errorCode: "RESOURCE_HAS_UNRESOLVED_OBLIGATIONS",
      reason:
        snapshot.unresolvedObligationSummary ??
        `${snapshot.resourceType} has ${snapshot.unresolvedObligationCount} unresolved obligation(s) and cannot be deactivated or deleted.`,
    };
  }

  // Resources with historical financial/operational references MUST be archived/deactivated (never hard-deleted)
  if (snapshot.historicalReferenceCount > 0) {
    return {
      allowHardDelete: false,
      allowArchiveOrDeactivate: true,
      recommendedAction: "ARCHIVE_OR_DEACTIVATE",
      errorCode: "HISTORICAL_REFERENCES_REQUIRE_ARCHIVE",
      reason: `${snapshot.resourceType} is referenced by ${snapshot.historicalReferenceCount} historical record(s); archive/deactivate to preserve immutable audit and financial snapshots.`,
    };
  }

  // Financial/audit-sensitive master entities prefer archive even when unused
  const archivePreferred: ReadonlySet<ManagedResourceType> = new Set([
    "CUSTOMER",
    "STAFF",
    "OUTLET",
    "PAYMENT_ACCOUNT",
    "REGISTER",
    "SUBSCRIPTION_PLAN",
    "TAX_CONFIG",
  ]);

  if (archivePreferred.has(snapshot.resourceType)) {
    return {
      allowHardDelete: false,
      allowArchiveOrDeactivate: true,
      recommendedAction: "ARCHIVE_OR_DEACTIVATE",
      errorCode: "ARCHIVE_PREFERRED",
      reason: `${snapshot.resourceType} uses soft archival to preserve governance and offboarding trails.`,
    };
  }

  return {
    allowHardDelete: true,
    allowArchiveOrDeactivate: true,
    recommendedAction: "HARD_DELETE",
    errorCode: "OK",
    reason: `${snapshot.resourceType} has no historical references or active obligations.`,
  };
}
