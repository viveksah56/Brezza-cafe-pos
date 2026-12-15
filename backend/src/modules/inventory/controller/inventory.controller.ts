import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as invService from "../services/inventory.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function listIngredientsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.listIngredients(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createIngredientHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.createIngredient(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateIngredientHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.updateIngredient(getAuth(res), String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listRecipesHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.listRecipes(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createRecipeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.createRecipeDraft(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function publishRecipeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.publishRecipeVersion(getAuth(res), String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listBalancesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.listStockBalances(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listMovementsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const ingredientId = typeof req.query.ingredientId === "string" ? req.query.ingredientId : undefined;
    const data = await invService.listStockMovements(getAuth(res), { outletId, ingredientId });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listSuppliersHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.listSuppliers(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createSupplierHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.createSupplier(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listPurchaseOrdersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.listPurchaseOrders(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createPurchaseOrderHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.createPurchaseOrder(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function approvePurchaseOrderHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.approvePurchaseOrder(getAuth(res), String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function receivePurchaseOrderHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.receivePurchaseOrder(getAuth(res), String(req.params.id), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createAdjustmentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.createStockAdjustment(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createStockCountHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.createStockCount(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function postStockCountHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.postStockCount(
      getAuth(res),
      String(req.params.id),
      req.body.expectedVersion,
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listTransfersHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.listStockTransfers(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createTransferHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.createStockTransfer(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function dispatchTransferHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.dispatchStockTransfer(getAuth(res), String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function receiveTransferHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.receiveStockTransfer(getAuth(res), String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function recordWasteHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.recordWaste(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listAlertsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.listInventoryAlerts(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function acknowledgeAlertHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await invService.acknowledgeInventoryAlert(getAuth(res), String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getInventoryValuationHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    if (req.query.format === "csv") {
      const csv = await invService.exportInventoryValuationCsv(getAuth(res), outletId);
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.send(csv);
      return;
    }
    const data = await invService.getInventoryValuationReport(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getProfitabilityHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.getProfitabilityReport(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getInventoryDashboardSummaryHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.getInventoryDashboardSummary(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function recordOpeningStockHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await invService.recordOpeningStock(
      getAuth(res),
      res.locals.validatedBody as Parameters<typeof invService.recordOpeningStock>[1],
    );
    res.status(data.idempotentReplay ? 200 : 201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listStockCountsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.listStockCounts(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listStockAdjustmentsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.listStockAdjustments(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listWasteRecordsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await invService.listWasteRecords(getAuth(res), outletId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function downloadPurchaseOrderGrnPdfHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { id } = res.locals.validatedParams as { id: string };
    const { buffer, filename } = await invService.generatePurchaseOrderGrnPdf(
      getAuth(res),
      id,
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function downloadInventoryWorkbookXlsxHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const { buffer, filename } = await invService.generateInventoryWorkbookXlsx(
      getAuth(res),
      outletId,
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}
