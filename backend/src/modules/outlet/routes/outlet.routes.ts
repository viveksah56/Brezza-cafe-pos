import { Router } from "express";
import { ROLE_GROUPS } from "@/modules/auth/constants/role-groups.constant.js";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  createOutletHandler,
  getMultiOutletSummaryHandler,
  listOutletsHandler,
  updateOutletHandler,
} from "../controller/outlet.controller.js";
import {
  createOutletSchema,
  outletSlugParamsSchema,
  updateOutletSchema,
} from "../schema/outlet.schema.js";

export const outletRouter = Router();

outletRouter.use(requireAuth);

outletRouter.get("/", listOutletsHandler);

outletRouter.get(
  "/multi-outlet-summary",
  requireRoles(...ROLE_GROUPS.MANAGEMENT),
  getMultiOutletSummaryHandler,
);

outletRouter.post(
  "/",
  requireRoles(...ROLE_GROUPS.OWNER_AND_ADMIN),
  validateRequest({ body: createOutletSchema }),
  createOutletHandler,
);

outletRouter.patch(
  "/:slug",
  requireRoles(...ROLE_GROUPS.MANAGEMENT),
  validateRequest({
    params: outletSlugParamsSchema,
    body: updateOutletSchema,
  }),
  updateOutletHandler,
);
