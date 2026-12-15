import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite, requirePlanFeature } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { INVENTORY_ROLES } from "../constants/inventory-roles.constant.js";
import {
  acknowledgeAlertHandler,
  approvePurchaseOrderHandler,
  createAdjustmentHandler,
  createIngredientHandler,
  createPurchaseOrderHandler,
  createRecipeHandler,
  createStockCountHandler,
  createSupplierHandler,
  createTransferHandler,
  dispatchTransferHandler,
  downloadInventoryWorkbookXlsxHandler,
  downloadPurchaseOrderGrnPdfHandler,
  getInventoryDashboardSummaryHandler,
  getInventoryValuationHandler,
  getProfitabilityHandler,
  listAlertsHandler,
  listBalancesHandler,
  listIngredientsHandler,
  listMovementsHandler,
  listPurchaseOrdersHandler,
  listRecipesHandler,
  listStockAdjustmentsHandler,
  listStockCountsHandler,
  listSuppliersHandler,
  listTransfersHandler,
  listWasteRecordsHandler,
  postStockCountHandler,
  publishRecipeHandler,
  receivePurchaseOrderHandler,
  receiveTransferHandler,
  recordOpeningStockHandler,
  recordWasteHandler,
  updateIngredientHandler,
} from "../controller/inventory.controller.js";
import {
  createAdjustmentSchema,
  createIngredientSchema,
  createPurchaseOrderSchema,
  createRecipeSchema,
  createStockCountSchema,
  createSupplierSchema,
  createTransferSchema,
  createWasteSchema,
  idParamSchema,
  openingStockSchema,
  postStockCountSchema,
  receivePurchaseOrderSchema,
  receiveTransferSchema,
  updateIngredientSchema,
} from "../schema/inventory.schema.js";

export const inventoryRouter = Router();
inventoryRouter.use(requireAuth);
inventoryRouter.use(requirePlanFeature("inventory"));

inventoryRouter.get(
  "/dashboard/summary",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  getInventoryDashboardSummaryHandler,
);

inventoryRouter.post(
  "/opening-stock",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ body: openingStockSchema }),
  recordOpeningStockHandler,
);

inventoryRouter.get(
  "/ingredients",
  requireRoles(...INVENTORY_ROLES.CATALOG_READ),
  listIngredientsHandler,
);
inventoryRouter.post(
  "/ingredients",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ body: createIngredientSchema }),
  createIngredientHandler,
);
inventoryRouter.patch(
  "/ingredients/:id",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ params: idParamSchema, body: updateIngredientSchema }),
  updateIngredientHandler,
);

inventoryRouter.get(
  "/recipes",
  requireRoles(...INVENTORY_ROLES.RECIPE_READ),
  listRecipesHandler,
);
inventoryRouter.post(
  "/recipes",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ body: createRecipeSchema }),
  createRecipeHandler,
);
inventoryRouter.post(
  "/recipes/:id/publish",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ params: idParamSchema }),
  publishRecipeHandler,
);

inventoryRouter.get(
  "/balances",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listBalancesHandler,
);
inventoryRouter.get(
  "/movements",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listMovementsHandler,
);

inventoryRouter.get(
  "/suppliers",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listSuppliersHandler,
);
inventoryRouter.post(
  "/suppliers",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ body: createSupplierSchema }),
  createSupplierHandler,
);

inventoryRouter.get(
  "/purchase-orders",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listPurchaseOrdersHandler,
);
inventoryRouter.post(
  "/purchase-orders",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ body: createPurchaseOrderSchema }),
  createPurchaseOrderHandler,
);
inventoryRouter.post(
  "/purchase-orders/:id/approve",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.APPROVE),
  validateRequest({ params: idParamSchema }),
  approvePurchaseOrderHandler,
);
inventoryRouter.post(
  "/purchase-orders/:id/receipts",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ params: idParamSchema, body: receivePurchaseOrderSchema }),
  receivePurchaseOrderHandler,
);
inventoryRouter.get(
  "/purchase-orders/:id/grn.pdf",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  validateRequest({ params: idParamSchema }),
  downloadPurchaseOrderGrnPdfHandler,
);

inventoryRouter.get(
  "/adjustments",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listStockAdjustmentsHandler,
);
inventoryRouter.post(
  "/adjustments",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.APPROVE),
  validateRequest({ body: createAdjustmentSchema }),
  createAdjustmentHandler,
);

inventoryRouter.get(
  "/counts",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listStockCountsHandler,
);
inventoryRouter.post(
  "/counts",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ body: createStockCountSchema }),
  createStockCountHandler,
);
inventoryRouter.post(
  "/counts/:id/post",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.APPROVE),
  validateRequest({ params: idParamSchema, body: postStockCountSchema }),
  postStockCountHandler,
);

inventoryRouter.get(
  "/transfers",
  requirePlanFeature("multiOutlet"),
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listTransfersHandler,
);
inventoryRouter.post(
  "/transfers",
  requireActiveTenantWrite(),
  requirePlanFeature("multiOutlet"),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ body: createTransferSchema }),
  createTransferHandler,
);
inventoryRouter.post(
  "/transfers/:id/dispatch",
  requireActiveTenantWrite(),
  requirePlanFeature("multiOutlet"),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ params: idParamSchema }),
  dispatchTransferHandler,
);
inventoryRouter.post(
  "/transfers/:id/receive",
  requireActiveTenantWrite(),
  requirePlanFeature("multiOutlet"),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ params: idParamSchema, body: receiveTransferSchema }),
  receiveTransferHandler,
);

inventoryRouter.get(
  "/waste",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  listWasteRecordsHandler,
);
inventoryRouter.post(
  "/waste",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.WASTE_RECORD),
  validateRequest({ body: createWasteSchema }),
  recordWasteHandler,
);

inventoryRouter.get(
  "/alerts",
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  listAlertsHandler,
);
inventoryRouter.post(
  "/alerts/:id/acknowledge",
  requireActiveTenantWrite(),
  requireRoles(...INVENTORY_ROLES.STOCK_WRITE),
  validateRequest({ params: idParamSchema }),
  acknowledgeAlertHandler,
);

export const inventoryReportsRouter = Router();
inventoryReportsRouter.use(requireAuth);
inventoryReportsRouter.use(requirePlanFeature("inventory"));
inventoryReportsRouter.get(
  "/inventory",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  getInventoryValuationHandler,
);
inventoryReportsRouter.get(
  "/inventory/export.xlsx",
  requireRoles(...INVENTORY_ROLES.STOCK_READ),
  downloadInventoryWorkbookXlsxHandler,
);
inventoryReportsRouter.get(
  "/profitability",
  requireRoles(...INVENTORY_ROLES.PROFITABILITY_READ),
  getProfitabilityHandler,
);
