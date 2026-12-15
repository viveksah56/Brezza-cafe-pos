import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as loyaltyService from "../services/loyalty.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function getProgramHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await loyaltyService.getActiveProgram(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateProgramHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await loyaltyService.updateProgram(getAuth(res), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function earnPointsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await loyaltyService.awardLoyaltyPoints(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function redeemPointsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await loyaltyService.redeemLoyaltyPoints(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function reversePointsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await loyaltyService.reverseLoyaltyPoints(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function adjustPointsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await loyaltyService.adjustLoyaltyPoints(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
