import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type { PushTokenInput, RegisterDeviceInput } from "../schema/device.schema.js";
import * as deviceService from "../services/device.service.js";

export async function registerDeviceHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as RegisterDeviceInput;
    const data = await deviceService.registerDevice(tenantId, userId, body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listDevicesHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = res.locals.auth as AuthContext;
    const data = await deviceService.listDevices(tenantId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function revokeDeviceHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const data = await deviceService.revokeDevice(tenantId, userId, slug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function savePushTokenHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const { pushToken } = res.locals.validatedBody as PushTokenInput;
    const data = await deviceService.savePushToken(tenantId, slug, pushToken);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
