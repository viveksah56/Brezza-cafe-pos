import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  decideManagerApprovalHandler,
  exportManagerOperationsPdfHandler,
  exportManagerOperationsXlsxHandler,
  getManagerDashboardHandler,
  getManagerOperationsHandler,
  getManagerOutletsHandler,
  listManagerApprovalsHandler,
} from "./manager.controller.js";

const MANAGER_ROLES = ["owner", "admin", "manager", "branch_manager"] as const;

const outletQuerySchema = z.object({
  outletId: z.string().uuid().optional(),
});

const approvalListQuerySchema = z.object({
  outletId: z.string().uuid().optional(),
  status: z.enum(["pending", "history", "all"]).optional(),
});

const decisionParamsSchema = z.object({
  type: z.enum(["expense", "purchase_order"]),
  id: z.string().min(1).max(120),
});

const decisionBodySchema = z
  .object({
    decision: z.enum(["approve", "reject"]),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const managerRouter = Router();
managerRouter.use(requireAuth);
managerRouter.use(requireRoles(...MANAGER_ROLES));

managerRouter.get(
  "/dashboard",
  validateRequest({ query: outletQuerySchema }),
  getManagerDashboardHandler,
);

managerRouter.get("/outlets", getManagerOutletsHandler);

managerRouter.get(
  "/operations",
  validateRequest({ query: outletQuerySchema }),
  getManagerOperationsHandler,
);

managerRouter.get(
  "/approvals",
  validateRequest({ query: approvalListQuerySchema }),
  listManagerApprovalsHandler,
);

managerRouter.post(
  "/approvals/:type/:id/decision",
  requireActiveTenantWrite(),
  validateRequest({ params: decisionParamsSchema, body: decisionBodySchema }),
  decideManagerApprovalHandler,
);

managerRouter.get(
  "/export/operations.pdf",
  validateRequest({ query: outletQuerySchema }),
  exportManagerOperationsPdfHandler,
);

managerRouter.get(
  "/export/operations.xlsx",
  validateRequest({ query: outletQuerySchema }),
  exportManagerOperationsXlsxHandler,
);
