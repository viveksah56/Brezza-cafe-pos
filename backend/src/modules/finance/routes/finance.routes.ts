import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { getFinanceOverviewHandler } from "../controller/finance.controller.js";

const FINANCE_ROLES = ["owner", "admin", "accountant", "manager"] as const;

export const financeRouter = Router();
financeRouter.use(requireAuth);

financeRouter.get(
  "/overview",
  requireRoles(...FINANCE_ROLES),
  getFinanceOverviewHandler,
);
