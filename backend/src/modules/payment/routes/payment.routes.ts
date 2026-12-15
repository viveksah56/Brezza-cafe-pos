import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  activateConfigHandler,
  approveRefundHandler,
  cancelPaymentIntentHandler,
  createPaymentIntentHandler,
  createReconciliationRunHandler,
  getPaymentHealthHandler,
  getPaymentOperationsTelemetryHandler,
  getPaymentUatStatusHandler,
  getPaymentWorkspaceSummaryHandler,
  getRefundHandler,
  listConfigsHandler,
  listOrderBillsHandler,
  listOrderPaymentsHandler,
  listPaymentMethodsHandler,
  listPaymentRefundsHandler,
  listPaymentTransactionsHandler,
  listPendingPaymentIntentsHandler,
  listReconciliationRunsHandler,
  publicNotificationHandler,
  removeOutletOverrideHandler,
  requestRefundHandler,
  resolveReconciliationItemHandler,
  runPaymentRecoverySweepHandler,
  splitOrderBillsHandler,
  testConfigHandler,
  upsertConfigHandler,
  verifyPaymentIntentHandler,
} from "../controller/payment.controller.js";
import { PAYMENT_ROLES } from "../constants/payment-roles.constant.js";
import {
  activateGatewayConfigSchema,
  approveRefundSchema,
  createPaymentIntentSchema,
  createReconciliationRunSchema,
  providerNotificationParamsSchema,
  requestRefundSchema,
  resolveReconciliationItemSchema,
  splitBillSchema,
  upsertGatewayConfigSchema,
  uuidIdParamSchema,
  verifyPaymentIntentSchema,
} from "../schema/payment.schema.js";

export const paymentRouter = Router();

// Public provider notification callback (correlation-token scoped, no caller tenant headers trusted)
paymentRouter.post(
  "/payment-notifications/:provider/:correlation",
  validateRequest({ params: providerNotificationParamsSchema }),
  publicNotificationHandler,
);

paymentRouter.use(requireAuth);

// Merchant Gateway Configuration (Owner / Admin only)
paymentRouter.get(
  "/payments/methods",
  requireRoles(...PAYMENT_ROLES.CHECKOUT),
  listPaymentMethodsHandler,
);
paymentRouter.get(
  "/payments/health",
  requireRoles(...PAYMENT_ROLES.CONFIG_READ),
  getPaymentHealthHandler,
);
paymentRouter.get(
  "/payments/uat/status",
  requireRoles(...PAYMENT_ROLES.CONFIG_READ),
  getPaymentUatStatusHandler,
);
paymentRouter.get(
  "/payments/operations",
  requireRoles(...PAYMENT_ROLES.CONFIG_READ),
  getPaymentOperationsTelemetryHandler,
);
paymentRouter.post(
  "/payments/operations/recovery-sweep",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CONFIG_MANAGE),
  runPaymentRecoverySweepHandler,
);
paymentRouter.get(
  "/payments/workspace/summary",
  requireRoles(...PAYMENT_ROLES.REPORTS_READ),
  getPaymentWorkspaceSummaryHandler,
);
paymentRouter.get(
  "/payments/transactions",
  requireRoles(...PAYMENT_ROLES.REPORTS_READ),
  listPaymentTransactionsHandler,
);
paymentRouter.get(
  "/payments/pending",
  requireRoles(...PAYMENT_ROLES.CHECKOUT),
  listPendingPaymentIntentsHandler,
);
paymentRouter.get(
  "/payments/refunds",
  requireRoles(...PAYMENT_ROLES.REPORTS_READ),
  listPaymentRefundsHandler,
);
paymentRouter.get(
  "/payment-configs",
  requireRoles(...PAYMENT_ROLES.CONFIG_READ),
  listConfigsHandler,
);
paymentRouter.post(
  "/payment-configs",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CONFIG_MANAGE),
  validateRequest({ body: upsertGatewayConfigSchema }),
  upsertConfigHandler,
);
paymentRouter.post(
  "/payment-configs/:id/test",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CONFIG_MANAGE),
  validateRequest({ params: uuidIdParamSchema }),
  testConfigHandler,
);
paymentRouter.post(
  "/payment-configs/:id/activate",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CONFIG_MANAGE),
  validateRequest({ params: uuidIdParamSchema, body: activateGatewayConfigSchema }),
  activateConfigHandler,
);
paymentRouter.delete(
  "/payment-configs/:id/override",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CONFIG_MANAGE),
  validateRequest({ params: uuidIdParamSchema }),
  removeOutletOverrideHandler,
);

// Split Bills & Checkout Intents
paymentRouter.post(
  "/orders/:id/bills/split",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CHECKOUT),
  validateRequest({ params: uuidIdParamSchema, body: splitBillSchema }),
  splitOrderBillsHandler,
);
paymentRouter.get(
  "/orders/:id/bills",
  requireRoles(...PAYMENT_ROLES.BILLS_READ),
  validateRequest({ params: uuidIdParamSchema }),
  listOrderBillsHandler,
);
paymentRouter.post(
  "/bills/:id/payment-intents",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CHECKOUT),
  validateRequest({ params: uuidIdParamSchema, body: createPaymentIntentSchema }),
  createPaymentIntentHandler,
);
paymentRouter.post(
  "/payment-intents/:id/verify",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CHECKOUT),
  validateRequest({ params: uuidIdParamSchema, body: verifyPaymentIntentSchema }),
  verifyPaymentIntentHandler,
);
paymentRouter.post(
  "/payment-intents/:id/cancel",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CHECKOUT),
  validateRequest({ params: uuidIdParamSchema }),
  cancelPaymentIntentHandler,
);
paymentRouter.get(
  "/orders/:id/payments",
  requireRoles(...PAYMENT_ROLES.RECEIPT_READ),
  validateRequest({ params: uuidIdParamSchema }),
  listOrderPaymentsHandler,
);

// Refunds
paymentRouter.post(
  "/payments/:id/refunds",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.CHECKOUT),
  validateRequest({ params: uuidIdParamSchema, body: requestRefundSchema }),
  requestRefundHandler,
);
paymentRouter.post(
  "/refunds/:id/approve",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.REFUND_APPROVE),
  validateRequest({ params: uuidIdParamSchema, body: approveRefundSchema }),
  approveRefundHandler,
);
paymentRouter.get(
  "/refunds/:id",
  requireRoles(...PAYMENT_ROLES.RECEIPT_READ),
  validateRequest({ params: uuidIdParamSchema }),
  getRefundHandler,
);

// Reconciliation
paymentRouter.get(
  "/reconciliation/runs",
  requireRoles(...PAYMENT_ROLES.REPORTS_READ),
  listReconciliationRunsHandler,
);
paymentRouter.post(
  "/reconciliation/runs",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.REPORTS_READ),
  validateRequest({ body: createReconciliationRunSchema }),
  createReconciliationRunHandler,
);
paymentRouter.post(
  "/reconciliation/items/:id/resolve",
  requireActiveTenantWrite(),
  requireRoles(...PAYMENT_ROLES.REPORTS_READ),
  validateRequest({ params: uuidIdParamSchema, body: resolveReconciliationItemSchema }),
  resolveReconciliationItemHandler,
);
