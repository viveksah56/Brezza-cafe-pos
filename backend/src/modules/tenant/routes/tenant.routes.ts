import { Router } from "express";
import { ROLE_GROUPS } from "@/modules/auth/constants/role-groups.constant.js";
import { Role } from "@/modules/auth/enums/role.enum.js";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  assignStaffOutletHandler,
  createStaffHandler,
  getTenantHandler,
  listStaffHandler,
  resetStaffPinHandler,
  updateStaffStatusHandler,
  updateTenantHandler,
} from "../controller/tenant.controller.js";
import {
  assignStaffOutletSchema,
  createStaffSchema,
  resetStaffPinSchema,
  staffSlugParamsSchema,
  updateStaffStatusSchema,
  updateTenantSchema,
} from "../schema/tenant.schema.js";

export const tenantRouter = Router();

tenantRouter.use(requireAuth);

tenantRouter.get("/", getTenantHandler);

tenantRouter.patch(
  "/",
  requireRoles(...ROLE_GROUPS.OWNER_AND_ADMIN),
  validateRequest({ body: updateTenantSchema }),
  updateTenantHandler,
);

tenantRouter.get(
  "/staff",
  requireRoles(...ROLE_GROUPS.MANAGEMENT),
  listStaffHandler,
);

tenantRouter.post(
  "/staff",
  requireRoles(Role.OWNER),
  validateRequest({ body: createStaffSchema }),
  createStaffHandler,
);

tenantRouter.post(
  "/staff/:slug/reset-pin",
  requireRoles(Role.OWNER),
  validateRequest({
    params: staffSlugParamsSchema,
    body: resetStaffPinSchema,
  }),
  resetStaffPinHandler,
);

tenantRouter.patch(
  "/staff/:slug/status",
  requireRoles(Role.OWNER),
  validateRequest({
    params: staffSlugParamsSchema,
    body: updateStaffStatusSchema,
  }),
  updateStaffStatusHandler,
);

tenantRouter.patch(
  "/staff/:slug/outlet",
  requireRoles(Role.OWNER),
  validateRequest({
    params: staffSlugParamsSchema,
    body: assignStaffOutletSchema,
  }),
  assignStaffOutletHandler,
);
