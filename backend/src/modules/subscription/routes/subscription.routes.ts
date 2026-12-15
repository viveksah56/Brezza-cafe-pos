import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  applyChangeHandler,
  archivePlanHandler,
  assignSubscriptionHandler,
  cancelSubscriptionHandler,
  clonePlanHandler,
  createPlanDraftHandler,
  createSupportGrantHandler,
  createTenantSupportGrantHandler,
  getEntitlementsHandler,
  getPlatformTenantEntitlementsHandler,
  getSubscriptionAnalyticsHandler,
  getSubscriptionHandler,
  getSubscriptionUsageHandler,
  grantTenantOverrideHandler,
  listFeaturesHandler,
  listInvoicesHandler,
  listPlatformInvoicesHandler,
  getPlatformInvoiceDetailHandler,
  downloadPlatformInvoiceReceiptPdfHandler,
  downloadPlatformInvoiceExcelHandler,
  exportPlatformInvoicesExcelHandler,
  exportPlatformInvoicesPdfHandler,
  listPlatformPlansHandler,
  listPlatformSubscriptionsHandler,
  listSupportGrantsHandler,
  listTenantSupportGrantsHandler,
  publishPlanHandler,
  quoteChangeHandler,
  reactivateSubscriptionHandler,
  revokeSupportGrantHandler,
  revokeTenantOverrideHandler,
  revokeTenantSupportGrantHandler,
  suspendSubscriptionHandler,
  updatePlanDraftHandler,
  verifyInvoicePaymentHandler,
} from "../controller/subscription.controller.js";
import { SUBSCRIPTION_ROLES } from "../constants/subscription-roles.constant.js";
import {
  applyPlanChangeSchema,
  assignSubscriptionSchema,
  cancelSubscriptionSchema,
  createPlanDraftSchema,
  createSupportGrantSchema,
  createTenantSupportGrantSchema,
  grantFeatureOverrideSchema,
  idParamSchema,
  quotePlanChangeSchema,
  reactivateSubscriptionSchema,
  suspendSubscriptionSchema,
  tenantOverrideParamSchema,
  updatePlanDraftSchema,
  verifyInvoicePaymentSchema,
} from "../schema/subscription.schema.js";

export const subscriptionRouter = Router();
subscriptionRouter.use(requireAuth);

subscriptionRouter.get("/", requireRoles(...SUBSCRIPTION_ROLES.READ), getSubscriptionHandler);
subscriptionRouter.get("/entitlements", getEntitlementsHandler);
subscriptionRouter.get("/usage", getSubscriptionUsageHandler);
subscriptionRouter.get("/plans", listPlatformPlansHandler);
subscriptionRouter.post(
  "/change/quote",
  requireRoles(...SUBSCRIPTION_ROLES.MANAGE),
  validateRequest({ body: quotePlanChangeSchema }),
  quoteChangeHandler,
);
subscriptionRouter.post(
  "/change",
  requireRoles(...SUBSCRIPTION_ROLES.MANAGE),
  validateRequest({ body: applyPlanChangeSchema }),
  applyChangeHandler,
);
subscriptionRouter.post(
  "/cancel",
  requireRoles(...SUBSCRIPTION_ROLES.MANAGE),
  validateRequest({ body: cancelSubscriptionSchema }),
  cancelSubscriptionHandler,
);
subscriptionRouter.get("/invoices", requireRoles(...SUBSCRIPTION_ROLES.INVOICES), listInvoicesHandler);
subscriptionRouter.get("/support-grants", requireRoles(...SUBSCRIPTION_ROLES.READ), listTenantSupportGrantsHandler);
subscriptionRouter.post(
  "/support-grants",
  requireRoles(...SUBSCRIPTION_ROLES.MANAGE),
  validateRequest({ body: createTenantSupportGrantSchema }),
  createTenantSupportGrantHandler,
);
subscriptionRouter.post(
  "/support-grants/:id/revoke",
  requireRoles(...SUBSCRIPTION_ROLES.MANAGE),
  validateRequest({ params: idParamSchema }),
  revokeTenantSupportGrantHandler,
);

export const platformRouter = Router();
platformRouter.use(requireAuth);
platformRouter.use(requireRoles(...SUBSCRIPTION_ROLES.PLATFORM));

platformRouter.get("/plans", listPlatformPlansHandler);
platformRouter.post(
  "/plans",
  validateRequest({ body: createPlanDraftSchema }),
  createPlanDraftHandler,
);
platformRouter.patch(
  "/plans/:id/draft",
  validateRequest({ params: idParamSchema, body: updatePlanDraftSchema }),
  updatePlanDraftHandler,
);
platformRouter.post(
  "/plans/:id/publish",
  validateRequest({ params: idParamSchema }),
  publishPlanHandler,
);
platformRouter.post(
  "/plans/:id/clone",
  validateRequest({ params: idParamSchema }),
  clonePlanHandler,
);
platformRouter.post(
  "/plans/:id/archive",
  validateRequest({ params: idParamSchema }),
  archivePlanHandler,
);
platformRouter.get("/features", listFeaturesHandler);
platformRouter.get("/subscriptions", listPlatformSubscriptionsHandler);
platformRouter.post(
  "/subscriptions/assign",
  validateRequest({ body: assignSubscriptionSchema }),
  assignSubscriptionHandler,
);
platformRouter.get(
  "/tenants/:tenantId/entitlements",
  validateRequest({ params: tenantOverrideParamSchema }),
  getPlatformTenantEntitlementsHandler,
);
platformRouter.post(
  "/tenants/:tenantId/overrides",
  validateRequest({ params: tenantOverrideParamSchema, body: grantFeatureOverrideSchema }),
  grantTenantOverrideHandler,
);
platformRouter.post(
  "/tenants/:tenantId/overrides/:overrideId/revoke",
  validateRequest({ params: tenantOverrideParamSchema }),
  revokeTenantOverrideHandler,
);
platformRouter.post(
  "/subscriptions/:id/suspend",
  validateRequest({ params: idParamSchema, body: suspendSubscriptionSchema }),
  suspendSubscriptionHandler,
);
platformRouter.post(
  "/subscriptions/:id/reactivate",
  validateRequest({ params: idParamSchema, body: reactivateSubscriptionSchema }),
  reactivateSubscriptionHandler,
);
platformRouter.get("/billing/invoices", listPlatformInvoicesHandler);
platformRouter.get("/billing/invoices/export.xlsx", exportPlatformInvoicesExcelHandler);
platformRouter.get("/billing/invoices/export.pdf", exportPlatformInvoicesPdfHandler);
platformRouter.get(
  "/billing/invoices/:id",
  validateRequest({ params: idParamSchema }),
  getPlatformInvoiceDetailHandler,
);
platformRouter.get(
  "/billing/invoices/:id/receipt.pdf",
  validateRequest({ params: idParamSchema }),
  downloadPlatformInvoiceReceiptPdfHandler,
);
platformRouter.get(
  "/billing/invoices/:id/report.xlsx",
  validateRequest({ params: idParamSchema }),
  downloadPlatformInvoiceExcelHandler,
);
platformRouter.post(
  "/billing/invoices/:id/verify-payment",
  validateRequest({ params: idParamSchema, body: verifyInvoicePaymentSchema }),
  verifyInvoicePaymentHandler,
);
platformRouter.get("/analytics/subscriptions", getSubscriptionAnalyticsHandler);
platformRouter.get("/support/grants", listSupportGrantsHandler);
platformRouter.post(
  "/support/grants",
  validateRequest({ body: createSupportGrantSchema }),
  createSupportGrantHandler,
);
platformRouter.post(
  "/support/grants/:id/revoke",
  validateRequest({ params: idParamSchema }),
  revokeSupportGrantHandler,
);
