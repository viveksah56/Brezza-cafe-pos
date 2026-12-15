import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as financeService from "../services/finance.service.js";

export async function getFinanceOverviewHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const params: { outletSlug?: string; dateRange?: string } = {};
    if (typeof req.query.outletSlug === "string") params.outletSlug = req.query.outletSlug;
    if (typeof req.query.dateRange === "string") params.dateRange = req.query.dateRange;
    const data = await financeService.getFinanceOverview(auth, params);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
