import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  exportCashierShiftPdfHandler,
  exportCashierShiftXlsxHandler,
  getCashierDashboardHandler,
  getCashierRegisterHandler,
} from "./cashier.controller.js";

const CASHIER_ROLES = [
  "owner",
  "admin",
  "manager",
  "branch_manager",
  "cashier",
  "employee",
] as const;

const outletQuerySchema = z.object({
  outletId: z.string().uuid().optional(),
});

export const cashierRouter = Router();
cashierRouter.use(requireAuth);
cashierRouter.use(requireRoles(...CASHIER_ROLES));

cashierRouter.get(
  "/dashboard",
  validateRequest({ query: outletQuerySchema }),
  getCashierDashboardHandler,
);

cashierRouter.get(
  "/register",
  validateRequest({ query: outletQuerySchema }),
  getCashierRegisterHandler,
);

cashierRouter.get(
  "/export/shift.pdf",
  validateRequest({ query: outletQuerySchema }),
  exportCashierShiftPdfHandler,
);

cashierRouter.get(
  "/export/shift.xlsx",
  validateRequest({ query: outletQuerySchema }),
  exportCashierShiftXlsxHandler,
);
