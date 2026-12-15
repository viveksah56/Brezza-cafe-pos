import type { NextFunction, Request, Response } from "express";
import { AppError } from "@/error/app-error.js";
import type { PlanFeature } from "@/lib/rbac.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import { assertFeatureInTx, ensureDefaultPlanCatalog } from "@/modules/subscription/index.js";
import type { AuthContext } from "./auth.middleware.js";

const FEATURE_LABELS: Record<PlanFeature, string> = {
  kds: "Barista / Kitchen Display (KDS)",
  tableManagement: "Table Management & Floor Layout",
  inventory: "Recipe Inventory & Costing",
  multiOutlet: "Multi-Outlet Central Management",
  auditViewer: "Full Audit Log Viewer & Filters",
  auditExport: "Audit CSV Export",
  supportAccessLog: "Support Access Log",
  tamperVerify: "Audit Hash-Chain Verification",
};

export function requirePlanFeature(feature: PlanFeature) {
  return async (_req: Request, res: Response, next: NextFunction) => {
    const auth = res.locals.auth as AuthContext | undefined;
    if (!auth) {
      return next(new AppError("Authentication required", 401));
    }
    if (auth.canonicalRole === "platform_admin") {
      return next();
    }
    try {
      await ensureDefaultPlanCatalog();
      await withTenantTx(auth, async (tx) => {
        await assertFeatureInTx(tx, auth.tenantId, feature);
      });
      return next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      return next(
        new AppError(
          `${FEATURE_LABELS[feature]} is not available on your current subscription.`,
          403,
          "PLAN_FEATURE_LOCKED",
        ),
      );
    }
  };
}

export function requireActiveTenantWrite() {
  return (_req: Request, res: Response, next: NextFunction) => {
    const auth = res.locals.auth as AuthContext | undefined;
    if (!auth) {
      return next(new AppError("Authentication required", 401));
    }
    if (auth.capabilities.isReadOnly) {
      return next(
        new AppError(
          `Café account is ${auth.tenantStatus} and currently read-only. Renew your subscription to resume operations.`,
          403,
        ),
      );
    }
    return next();
  };
}

/**
 * Ensures managers/staff with an assigned outlet cannot access or mutate another outlet.
 */
export function resolveScopedOutletId(
  auth: AuthContext,
  requestedOutletId?: string | null,
): string | undefined {
  if (auth.canonicalRole === "owner" || auth.canonicalRole === "platform_admin") {
    return requestedOutletId ?? undefined;
  }

  if (auth.assignedOutletId) {
    if (requestedOutletId && requestedOutletId !== auth.assignedOutletId) {
      throw new AppError(
        "You are only authorized to access your assigned outlet",
        403,
      );
    }
    return auth.assignedOutletId;
  }

  return requestedOutletId ?? undefined;
}
