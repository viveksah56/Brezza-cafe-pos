import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  approveExpenseHandler,
  createCategoryHandler,
  createExpenseHandler,
  listCategoriesHandler,
  listExpensesHandler,
  payExpenseHandler,
  rejectExpenseHandler,
  reverseExpenseHandler,
} from "../controller/expense.controller.js";
import {
  createExpenseCategorySchema,
  createExpenseSchema,
  reverseExpenseSchema,
} from "../schema/expense.schema.js";

const EXPENSE_READ_ROLES = ["owner", "admin", "accountant", "manager"] as const;
const EXPENSE_APPROVE_ROLES = ["owner", "accountant", "manager"] as const;

export const expenseRouter = Router();
expenseRouter.use(requireAuth);

expenseRouter.get(
  "/categories",
  requireRoles(...EXPENSE_READ_ROLES),
  listCategoriesHandler,
);

expenseRouter.post(
  "/categories",
  requireRoles(...EXPENSE_READ_ROLES),
  requireActiveTenantWrite(),
  validateRequest({ body: createExpenseCategorySchema }),
  createCategoryHandler,
);

expenseRouter.get(
  "/",
  requireRoles(...EXPENSE_READ_ROLES),
  listExpensesHandler,
);

expenseRouter.post(
  "/",
  requireRoles(...EXPENSE_READ_ROLES),
  requireActiveTenantWrite(),
  validateRequest({ body: createExpenseSchema }),
  createExpenseHandler,
);

expenseRouter.post(
  "/:slug/approve",
  requireRoles(...EXPENSE_APPROVE_ROLES),
  requireActiveTenantWrite(),
  approveExpenseHandler,
);

expenseRouter.post(
  "/:slug/reject",
  requireRoles(...EXPENSE_APPROVE_ROLES),
  requireActiveTenantWrite(),
  rejectExpenseHandler,
);

expenseRouter.post(
  "/:slug/pay",
  requireRoles(...EXPENSE_APPROVE_ROLES),
  requireActiveTenantWrite(),
  payExpenseHandler,
);

expenseRouter.post(
  "/:slug/reverse",
  requireRoles(...EXPENSE_APPROVE_ROLES),
  requireActiveTenantWrite(),
  validateRequest({ body: reverseExpenseSchema }),
  reverseExpenseHandler,
);
