export interface FeatureSpec {
  featureKey: string;
  name: string;
  description: string;
  category?: string;
  dependsOn?: string[];
  valueType: "boolean" | "integer" | "string";
  defaultValue: boolean | number | string;
  isImplemented: boolean;
  requiresQualification: boolean;
}

export const FEATURE_REGISTRY: Record<string, FeatureSpec> = {
  kds: {
    featureKey: "kds",
    name: "Barista / Kitchen Display (KDS)",
    description: "Real-time KOT queue and preparation display",
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  tableManagement: {
    featureKey: "tableManagement",
    name: "Table Management & Floor Layout",
    description: "Dine-in table occupancy, transfers and merges",
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  inventory: {
    featureKey: "inventory",
    name: "Recipe Inventory & Costing",
    description: "Ingredients, versioned recipes, stock ledger and COGS",
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  multiOutlet: {
    featureKey: "multiOutlet",
    name: "Multi-Outlet Central Management",
    description: "Centralized catalog overrides and inter-outlet transfers",
    category: "Multi-outlet",
    dependsOn: ["inventory"],
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  auditViewer: {
    featureKey: "auditViewer",
    name: "Full Audit Log Viewer & Filters",
    description: "Searchable security and operational audit log",
    category: "Governance",
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  auditExport: {
    featureKey: "auditExport",
    name: "Audit CSV Export",
    description: "Export scoped audit logs as CSV",
    category: "Governance",
    dependsOn: ["auditViewer"],
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  supportAccessLog: {
    featureKey: "supportAccessLog",
    name: "Support Access Log",
    description: "View scoped platform support grant history",
    category: "Support",
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  tamperVerify: {
    featureKey: "tamperVerify",
    name: "Audit Hash-Chain Verification",
    description: "Cryptographic verification of audit log hash chain",
    category: "Governance",
    dependsOn: ["auditViewer"],
    valueType: "boolean",
    defaultValue: false,
    isImplemented: true,
    requiresQualification: false,
  },
  loyaltyUdharo: {
    featureKey: "loyaltyUdharo",
    name: "Loyalty & Udharo Ledger",
    description: "Customer credit ledger (scheduled for Phase 6)",
    valueType: "boolean",
    defaultValue: false,
    isImplemented: false,
    requiresQualification: true,
  },
  publicApi: {
    featureKey: "publicApi",
    name: "Public Webhooks & API",
    description: "External webhook integrations (not yet implemented)",
    valueType: "boolean",
    defaultValue: false,
    isImplemented: false,
    requiresQualification: true,
  },
};

export interface ProrationInput {
  periodStart: Date;
  periodEnd: Date;
  now: Date;
  fromPricePaisa: bigint;
  toPricePaisa: bigint;
}

export interface ProrationQuote {
  creditPaisa: bigint;
  debitPaisa: bigint;
  netPaisa: bigint;
  remainingSeconds: bigint;
  totalSeconds: bigint;
}

/**
 * Deterministic UTC-second integer-paisa proration with half-up rounding.
 */
export function computeProrationQuote(input: ProrationInput): ProrationQuote {
  const totalMs = input.periodEnd.getTime() - input.periodStart.getTime();
  const totalSeconds = BigInt(Math.max(1, Math.floor(totalMs / 1000)));
  const remainingMs = Math.max(
    0,
    Math.min(totalMs, input.periodEnd.getTime() - input.now.getTime()),
  );
  const remainingSeconds = BigInt(Math.floor(remainingMs / 1000));

  const half = totalSeconds / 2n;
  const creditPaisa = (input.fromPricePaisa * remainingSeconds + half) / totalSeconds;
  const debitPaisa = (input.toPricePaisa * remainingSeconds + half) / totalSeconds;
  const netPaisa = debitPaisa - creditPaisa;

  return {
    creditPaisa,
    debitPaisa,
    netPaisa,
    remainingSeconds,
    totalSeconds,
  };
}

export function computeMonthlyPlanCostPaisa(params: {
  pricingBasis: "flat_plus_outlet" | "per_outlet";
  basePricePaisa: bigint;
  outletUnitPricePaisa: bigint;
  includedOutlets: number;
  billableOutlets: number;
}): bigint {
  const outlets = Math.max(1, params.billableOutlets);
  if (params.pricingBasis === "per_outlet") {
    return params.outletUnitPricePaisa * BigInt(outlets);
  }
  const extraOutlets = Math.max(0, outlets - Math.max(1, params.includedOutlets));
  return params.basePricePaisa + params.outletUnitPricePaisa * BigInt(extraOutlets);
}

export const SUBSCRIPTION_TRANSITIONS: Record<string, readonly string[]> = {
  trialing: ["active", "past_due", "cancelled", "expired"],
  active: ["past_due", "suspended", "cancelled"],
  past_due: ["active", "suspended", "expired", "cancelled"],
  suspended: ["active", "cancelled", "expired"],
  cancelled: ["active"],
  expired: ["active"],
};

export interface PlanFeatureInput {
  featureKey: string;
  value: boolean | number | string;
  isUnlimited: boolean;
}

/**
 * Validates plan features against the authoritative FEATURE_REGISTRY:
 * - Rejects unknown keys
 * - Rejects enabling unimplemented features (e.g. loyaltyUdharo, publicApi)
 * - Enforces declared feature dependencies (dependsOn)
 */
export function validatePlanFeatures(features: PlanFeatureInput[]): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const enabledMap = new Map<string, boolean>();

  for (const f of features) {
    const spec = FEATURE_REGISTRY[f.featureKey];
    if (!spec) {
      errors.push(`Unknown feature key: ${f.featureKey}`);
      continue;
    }
    const isEnabled = Boolean(f.value) || f.isUnlimited;
    if (isEnabled && !spec.isImplemented) {
      errors.push(`Feature "${f.featureKey}" is not yet implemented and cannot be enabled`);
    }
    enabledMap.set(f.featureKey, isEnabled);
  }

  for (const f of features) {
    const spec = FEATURE_REGISTRY[f.featureKey];
    if (!spec || !enabledMap.get(f.featureKey)) continue;
    for (const dep of spec.dependsOn ?? []) {
      if (!enabledMap.get(dep)) {
        errors.push(`Feature "${f.featureKey}" requires "${dep}" to be enabled`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}
