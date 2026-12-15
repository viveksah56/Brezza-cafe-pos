import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as cashierService from "./cashier.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function getCashierDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const data = await cashierService.getCashierDashboard(getAuth(res), outletId);
    res.json({
      success: true,
      data,
      message: "Cashier dashboard retrieved",
    });
  } catch (err) {
    next(err);
  }
}

export async function getCashierRegisterHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const data = await cashierService.getCashierRegister(getAuth(res), outletId);
    res.json({
      success: true,
      data,
      message: "Cashier register retrieved",
    });
  } catch (err) {
    next(err);
  }
}

export async function exportCashierShiftPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const pdfBuffer = await cashierService.exportCashierShiftPdf(
      getAuth(res),
      outletId,
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="brezza-cashier-shift.pdf"',
    );
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function exportCashierShiftXlsxHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const xlsxBuffer = await cashierService.exportCashierShiftXlsx(
      getAuth(res),
      outletId,
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="brezza-cashier-shift.xlsx"',
    );
    res.send(xlsxBuffer);
  } catch (err) {
    next(err);
  }
}
