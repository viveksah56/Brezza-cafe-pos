import { Router } from "express";
import { ROLE_GROUPS } from "@/modules/auth/constants/role-groups.constant.js";
import { Role } from "@/modules/auth/enums/role.enum.js";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  listDevicesHandler,
  registerDeviceHandler,
  revokeDeviceHandler,
  savePushTokenHandler,
} from "../controller/device.controller.js";
import {
  deviceSlugParamsSchema,
  pushTokenSchema,
  registerDeviceSchema,
} from "../schema/device.schema.js";

export const deviceRouter = Router();

deviceRouter.use(requireAuth);

deviceRouter.get("/", requireRoles(...ROLE_GROUPS.DEVICE_MANAGE), listDevicesHandler);

deviceRouter.post(
  "/register",
  requireRoles(...ROLE_GROUPS.DEVICE_MANAGE),
  validateRequest({ body: registerDeviceSchema }),
  registerDeviceHandler,
);

deviceRouter.delete(
  "/:slug",
  requireRoles(Role.OWNER),
  validateRequest({ params: deviceSlugParamsSchema }),
  revokeDeviceHandler,
);

deviceRouter.post(
  "/:slug/push-token",
  validateRequest({
    params: deviceSlugParamsSchema,
    body: pushTokenSchema,
  }),
  savePushTokenHandler,
);
