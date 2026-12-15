import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type { CreateOutletInput, UpdateOutletInput } from "../schema/outlet.schema.js";
import * as outletService from "../services/outlet.service.js";

export async function listOutletsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, assignedOutletId, canonicalRole } =
      res.locals.auth as AuthContext;
    const data = await outletService.listOutlets(
      tenantId,
      canonicalRole === "owner" ? null : assignedOutletId,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getMultiOutletSummaryHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = res.locals.auth as AuthContext;
    const data = await outletService.getMultiOutletSummary(tenantId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createOutletHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as CreateOutletInput;
    const data = await outletService.createOutlet(tenantId, userId, body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateOutletHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const body = res.locals.validatedBody as UpdateOutletInput;
    const data = await outletService.updateOutletBySlug(tenantId, userId, slug, body);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
