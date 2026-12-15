import type { TenantStatus, UserRole } from "../../generated/prisma/client.js";

export type CanonicalRole =
  | "platform_admin"
  | "owner"
  | "manager"
  | "cashier"
  | "barista"
  | "waiter"
  | "accountant"
  | "inventory_manager";

export type PlanFeature =
  | "kds"
  | "tableManagement"
  | "inventory"
  | "multiOutlet"
  | "auditViewer"
  | "auditExport"
  | "supportAccessLog"
  | "tamperVerify";

export interface PlanCapabilities {
  effectivePlan: "starter" | "growth" | "pro";
  maxOutlets: number;
  maxStaff: number;
  auditLevel: "basic" | "standard" | "full";
  isReadOnly: boolean;
  features: Record<PlanFeature, boolean>;
}

/**
 * Maps legacy / database UserRole values to the PDF's canonical roles.
 * Never grants café-level `admin` platform-wide permissions.
 */
export function normalizeRole(role: UserRole): CanonicalRole {
  switch (role) {
    case "platform_admin":
      return "platform_admin";
    case "owner":
    case "admin":
      return "owner";
    case "branch_manager":
    case "manager":
      return "manager";
    case "cashier":
    case "employee":
      return "cashier";
    case "barista":
      return "barista";
    case "waiter":
      return "waiter";
    case "accountant":
      return "accountant";
    case "inventory_manager":
      return "inventory_manager";
  }
}

export function getPlanCapabilities(
  planId: string,
  status: TenantStatus,
): PlanCapabilities {
  // Appendix D: Trial grants Growth features during the trial window.
  const effectivePlan: "starter" | "growth" | "pro" =
    status === "trial"
      ? "growth"
      : planId === "pro" || planId === "enterprise"
        ? "pro"
        : planId === "growth"
          ? "growth"
          : "starter";

  const isReadOnly = status === "suspended" || status === "cancelled";

  if (effectivePlan === "starter") {
    return {
      effectivePlan,
      maxOutlets: 1,
      maxStaff: 3,
      auditLevel: "basic",
      isReadOnly,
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
    };
  }

  if (effectivePlan === "growth") {
    return {
      effectivePlan,
      maxOutlets: 3,
      maxStaff: 15,
      auditLevel: "standard",
      isReadOnly,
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
    };
  }

  return {
    effectivePlan,
    maxOutlets: 999,
    maxStaff: 9999,
    auditLevel: "full",
    isReadOnly,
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
  };
}

export const CASHIER_MAX_DISCOUNT_PERCENT = 10;
