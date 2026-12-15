import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  getWaiterDashboardHandler,
  markTicketServedHandler,
  requestOrderBillHandler,
} from "./waiter.controller.js";

const WAITER_ROLES = [
  "owner",
  "admin",
  "manager",
  "branch_manager",
  "waiter",
] as const;

const outletQuerySchema = z.object({
  outletId: z.string().uuid().optional(),
});

const ticketParamSchema = z.object({
  ticketId: z.string().uuid(),
});

const orderParamSchema = z.object({
  orderId: z.string().uuid(),
});

const billRequestBodySchema = z
  .object({
    note: z.string().trim().max(200).optional(),
  })
  .strict();

export const waiterRouter = Router();
waiterRouter.use(requireAuth);
waiterRouter.use(requireRoles(...WAITER_ROLES));

waiterRouter.get(
  "/dashboard",
  validateRequest({ query: outletQuerySchema }),
  getWaiterDashboardHandler,
);

waiterRouter.post(
  "/tickets/:ticketId/serve",
  requireActiveTenantWrite(),
  validateRequest({ params: ticketParamSchema }),
  markTicketServedHandler,
);

waiterRouter.post(
  "/orders/:orderId/request-bill",
  requireActiveTenantWrite(),
  validateRequest({ params: orderParamSchema, body: billRequestBodySchema }),
  requestOrderBillHandler,
);
