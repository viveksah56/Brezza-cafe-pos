import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import {
  requireActiveTenantWrite,
  requirePlanFeature,
} from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { ORDER_ROLES } from "../constants/order-roles.constant.js";
import {
  cancelOrderHandler,
  closeShiftHandler,
  confirmOrderHandler,
  createOrderHandler,
  createTableHandler,
  getDashboardHandler,
  getOrderDetailHandler,
  getPosCatalogHandler,
  getShiftHandler,
  holdOrderHandler,
  listKdsHandler,
  listOrdersHandler,
  listTablesHandler,
  openShiftHandler,
  payOrderHandler,
  quoteOrderHandler,
  refundOrderHandler,
  resumeOrderHandler,
  updateKdsStatusHandler,
  updateOrderHandler,
  voidOrderHandler,
} from "../controller/pos.controller.js";
import {
  closeShiftSchema,
  createOrderSchema,
  createTableSchema,
  listOrdersQuerySchema,
  openShiftSchema,
  orderIdParamSchema,
  payOrderSchema,
  quoteOrderSchema,
  refundOrderSchema,
  slugParamSchema,
  transitionOrderSchema,
  updateKdsStatusSchema,
  updateOrderSchema,
  voidOrderSchema,
} from "../schema/pos.schema.js";

export const posRouter = Router();

posRouter.use(requireAuth);

posRouter.get(
  "/dashboard",
  requireRoles(...ORDER_ROLES.DASHBOARD),
  getDashboardHandler,
);

posRouter.get(
  "/catalog",
  requireRoles(...ORDER_ROLES.POS_ORDER),
  getPosCatalogHandler,
);

posRouter.post(
  "/orders/quote",
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ body: quoteOrderSchema }),
  quoteOrderHandler,
);

posRouter.get(
  "/orders",
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ query: listOrdersQuerySchema }),
  listOrdersHandler,
);

posRouter.post(
  "/orders",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ body: createOrderSchema }),
  createOrderHandler,
);

posRouter.get(
  "/orders/:id",
  requireRoles(...ORDER_ROLES.POS_ORDER),
  getOrderDetailHandler,
);

posRouter.patch(
  "/orders/:id",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ params: orderIdParamSchema, body: updateOrderSchema }),
  updateOrderHandler,
);

posRouter.post(
  "/orders/:id/hold",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ params: orderIdParamSchema, body: transitionOrderSchema }),
  holdOrderHandler,
);

posRouter.post(
  "/orders/:id/resume",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ params: orderIdParamSchema, body: transitionOrderSchema }),
  resumeOrderHandler,
);

posRouter.post(
  "/orders/:id/confirm",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ params: orderIdParamSchema, body: transitionOrderSchema }),
  confirmOrderHandler,
);

posRouter.post(
  "/orders/:id/cancel",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_ORDER),
  validateRequest({ params: orderIdParamSchema, body: transitionOrderSchema }),
  cancelOrderHandler,
);

posRouter.post(
  "/orders/:id/void",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_SETTLE),
  validateRequest({ body: voidOrderSchema }),
  voidOrderHandler,
);

posRouter.post(
  "/orders/:slug/pay",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_LEGACY_PAY),
  validateRequest({ params: slugParamSchema, body: payOrderSchema }),
  payOrderHandler,
);

posRouter.post(
  "/orders/:slug/refund",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.POS_REFUND),
  validateRequest({ params: slugParamSchema, body: refundOrderSchema }),
  refundOrderHandler,
);

posRouter.get(
  "/kds",
  requireRoles(...ORDER_ROLES.KDS),
  requirePlanFeature("kds"),
  listKdsHandler,
);

posRouter.patch(
  "/kds/:slug/status",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.KDS),
  requirePlanFeature("kds"),
  validateRequest({ params: slugParamSchema, body: updateKdsStatusSchema }),
  updateKdsStatusHandler,
);

posRouter.get(
  "/tables",
  requireRoles(...ORDER_ROLES.TABLE_READ),
  requirePlanFeature("tableManagement"),
  listTablesHandler,
);

posRouter.post(
  "/tables",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.TABLE_MANAGE),
  requirePlanFeature("tableManagement"),
  validateRequest({ body: createTableSchema }),
  createTableHandler,
);

posRouter.get(
  "/shift",
  requireRoles(...ORDER_ROLES.SHIFT),
  getShiftHandler,
);

posRouter.post(
  "/shift/open",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.SHIFT),
  validateRequest({ body: openShiftSchema }),
  openShiftHandler,
);

posRouter.post(
  "/shift/close",
  requireActiveTenantWrite(),
  requireRoles(...ORDER_ROLES.SHIFT),
  validateRequest({ body: closeShiftSchema }),
  closeShiftHandler,
);
