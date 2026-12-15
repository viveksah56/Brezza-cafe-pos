import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { CUSTOMER_ROLES } from "../constants/customer-roles.constant.js";
import {
  addFeedbackHandler,
  createCustomerHandler,
  getCustomerDetailHandler,
  issueCreditChargeHandler,
  listCustomersHandler,
  recordCreditRepaymentHandler,
  updateConsentHandler,
  updateCreditPolicyHandler,
  writeOffCreditHandler,
} from "../controller/customer.controller.js";
import {
  createCreditChargeSchema,
  createCreditRepaymentSchema,
  createCustomerSchema,
  createFeedbackSchema,
  customerIdParamSchema,
  updateConsentSchema,
  updateCreditPolicySchema,
  writeOffCreditSchema,
} from "../schema/customer.schema.js";

export const customerRouter = Router();
customerRouter.use(requireAuth);

customerRouter.get("/", requireRoles(...CUSTOMER_ROLES.READ), listCustomersHandler);
customerRouter.post(
  "/",
  requireActiveTenantWrite(),
  requireRoles(...CUSTOMER_ROLES.WRITE),
  validateRequest({ body: createCustomerSchema }),
  createCustomerHandler,
);
customerRouter.get(
  "/:id",
  requireRoles(...CUSTOMER_ROLES.READ),
  validateRequest({ params: customerIdParamSchema }),
  getCustomerDetailHandler,
);
customerRouter.post(
  "/:id/consents",
  requireActiveTenantWrite(),
  requireRoles(...CUSTOMER_ROLES.WRITE),
  validateRequest({ params: customerIdParamSchema, body: updateConsentSchema }),
  updateConsentHandler,
);
customerRouter.post(
  "/:id/feedback",
  requireActiveTenantWrite(),
  requireRoles(...CUSTOMER_ROLES.WRITE),
  validateRequest({ params: customerIdParamSchema, body: createFeedbackSchema }),
  addFeedbackHandler,
);
customerRouter.patch(
  "/:id/credit-policy",
  requireActiveTenantWrite(),
  requireRoles(...CUSTOMER_ROLES.CREDIT_POLICY_MANAGE),
  validateRequest({ params: customerIdParamSchema, body: updateCreditPolicySchema }),
  updateCreditPolicyHandler,
);
customerRouter.post(
  "/:id/credit-charges",
  requireActiveTenantWrite(),
  requireRoles(...CUSTOMER_ROLES.WRITE),
  validateRequest({ params: customerIdParamSchema, body: createCreditChargeSchema }),
  issueCreditChargeHandler,
);
customerRouter.post(
  "/:id/credit-repayments",
  requireActiveTenantWrite(),
  requireRoles(...CUSTOMER_ROLES.WRITE),
  validateRequest({ params: customerIdParamSchema, body: createCreditRepaymentSchema }),
  recordCreditRepaymentHandler,
);
customerRouter.post(
  "/:id/credit-writeoff",
  requireActiveTenantWrite(),
  requireRoles(...CUSTOMER_ROLES.CREDIT_WRITE_OFF),
  validateRequest({ params: customerIdParamSchema, body: writeOffCreditSchema }),
  writeOffCreditHandler,
);
