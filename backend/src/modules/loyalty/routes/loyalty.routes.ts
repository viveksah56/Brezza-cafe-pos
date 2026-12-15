import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { LOYALTY_ROLES } from "../constants/loyalty-roles.constant.js";
import {
  adjustPointsHandler,
  earnPointsHandler,
  getProgramHandler,
  redeemPointsHandler,
  reversePointsHandler,
  updateProgramHandler,
} from "../controller/loyalty.controller.js";
import {
  adjustLoyaltySchema,
  customerIdParamSchema,
  earnLoyaltySchema,
  redeemLoyaltySchema,
  reverseLoyaltySchema,
  updateLoyaltyProgramSchema,
} from "../schema/loyalty.schema.js";

export const loyaltyRouter = Router();
loyaltyRouter.use(requireAuth);

loyaltyRouter.get("/program", requireRoles(...LOYALTY_ROLES.READ), getProgramHandler);
loyaltyRouter.patch(
  "/program",
  requireActiveTenantWrite(),
  requireRoles(...LOYALTY_ROLES.PROGRAM_MANAGE),
  validateRequest({ body: updateLoyaltyProgramSchema }),
  updateProgramHandler,
);
loyaltyRouter.post(
  "/customers/:id/earn",
  requireActiveTenantWrite(),
  requireRoles(...LOYALTY_ROLES.REDEEM),
  validateRequest({ params: customerIdParamSchema, body: earnLoyaltySchema }),
  earnPointsHandler,
);
loyaltyRouter.post(
  "/customers/:id/redeem",
  requireActiveTenantWrite(),
  requireRoles(...LOYALTY_ROLES.REDEEM),
  validateRequest({ params: customerIdParamSchema, body: redeemLoyaltySchema }),
  redeemPointsHandler,
);
loyaltyRouter.post(
  "/customers/:id/reverse",
  requireActiveTenantWrite(),
  requireRoles(...LOYALTY_ROLES.ADJUST),
  validateRequest({ params: customerIdParamSchema, body: reverseLoyaltySchema }),
  reversePointsHandler,
);
loyaltyRouter.post(
  "/customers/:id/adjust",
  requireActiveTenantWrite(),
  requireRoles(...LOYALTY_ROLES.ADJUST),
  validateRequest({ params: customerIdParamSchema, body: adjustLoyaltySchema }),
  adjustPointsHandler,
);
