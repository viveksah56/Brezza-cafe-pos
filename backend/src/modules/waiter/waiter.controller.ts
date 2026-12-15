import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as waiterService from "./waiter.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function getWaiterDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const data = await waiterService.getWaiterDashboard(getAuth(res), outletId);
    res.json({
      success: true,
      data,
      message: "Waiter dashboard retrieved",
    });
  } catch (err) {
    next(err);
  }
}

export async function markTicketServedHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await waiterService.markKitchenTicketServed(
      getAuth(res),
      String(req.params.ticketId),
    );
    res.json({
      success: true,
      data,
      message: "Ticket marked as served",
    });
  } catch (err) {
    next(err);
  }
}

export async function requestOrderBillHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const note = typeof req.body?.note === "string" ? req.body.note : undefined;
    const data = await waiterService.requestOrderBill(
      getAuth(res),
      String(req.params.orderId),
      note,
    );
    res.json({
      success: true,
      data,
      message: "Bill requested for cashier handover",
    });
  } catch (err) {
    next(err);
  }
}
