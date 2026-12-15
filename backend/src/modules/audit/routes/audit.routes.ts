import { Router } from "express";
import { ROLE_GROUPS } from "@/modules/auth/constants/role-groups.constant.js";
import { Role } from "@/modules/auth/enums/role.enum.js";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requirePlanFeature } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  exportEventsHandler,
  getEventBySlugHandler,
  getExceptionsHandler,
  getOrderTimelineHandler,
  listAlertsHandler,
  listEventsHandler,
  listRulesHandler,
  updateAlertStatusHandler,
  upsertRuleHandler,
  verifyChainHandler,
} from "../controller/audit.controller.js";
import {
  auditSlugParamsSchema,
  exportAuditEventsBodySchema,
  listAuditAlertsQuerySchema,
  listAuditEventsQuerySchema,
  listExceptionsQuerySchema,
  orderTimelineParamsSchema,
  updateAuditAlertBodySchema,
  updateAuditAlertParamsSchema,
  upsertAuditRuleBodySchema,
  upsertAuditRuleParamsSchema,
} from "../schema/audit.schema.js";

export const auditRouter = Router();

auditRouter.use(requireAuth);
auditRouter.use(requireRoles(...ROLE_GROUPS.AUDIT_READ));

auditRouter.get(
  "/events",
  requirePlanFeature("auditViewer"),
  validateRequest({ query: listAuditEventsQuerySchema }),
  listEventsHandler,
);

auditRouter.get(
  "/events/:slug",
  requirePlanFeature("auditViewer"),
  validateRequest({ params: auditSlugParamsSchema }),
  getEventBySlugHandler,
);

auditRouter.get(
  "/orders/:orderSlug/timeline",
  validateRequest({ params: orderTimelineParamsSchema }),
  getOrderTimelineHandler,
);

auditRouter.get(
  "/exceptions",
  requirePlanFeature("auditViewer"),
  validateRequest({ query: listExceptionsQuerySchema }),
  getExceptionsHandler,
);

auditRouter.get("/rules", requirePlanFeature("auditViewer"), listRulesHandler);

auditRouter.put(
  "/rules/:slug",
  requireRoles(Role.OWNER),
  requirePlanFeature("auditViewer"),
  validateRequest({
    params: upsertAuditRuleParamsSchema,
    body: upsertAuditRuleBodySchema,
  }),
  upsertRuleHandler,
);

auditRouter.get(
  "/alerts",
  requirePlanFeature("auditViewer"),
  validateRequest({ query: listAuditAlertsQuerySchema }),
  listAlertsHandler,
);

auditRouter.patch(
  "/alerts/:slug",
  validateRequest({
    params: updateAuditAlertParamsSchema,
    body: updateAuditAlertBodySchema,
  }),
  updateAlertStatusHandler,
);

auditRouter.get(
  "/verify",
  requireRoles(Role.OWNER),
  requirePlanFeature("tamperVerify"),
  verifyChainHandler,
);

auditRouter.post(
  "/exports",
  requireRoles(...ROLE_GROUPS.AUDIT_EXPORT),
  requirePlanFeature("auditExport"),
  validateRequest({ body: exportAuditEventsBodySchema }),
  exportEventsHandler,
);
