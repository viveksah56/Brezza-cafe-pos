import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { Role } from "@/modules/auth/enums/role.enum.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { cafeLifecycleRouter } from "../lifecycle/lifecycle.routes.js";
import {
  addCafeBranchHandler,
  createAnnouncementHandler,
  createPlatformPlanHandler,
  createPromotionHandler,
  createSupportCaseHandler,
  getAdminCafeDetailHandler,
  getAdminDeviceDetailsHandler,
  getEmailConfigHandler,
  getPlatformMonitoringHandler,
  getPlatformOverviewHandler,
  getPlatformSettingsHandler,
  inviteAdminUserHandler,
  listAdminActivityHandler,
  listAdminCafesHandler,
  listAdminDevicesHandler,
  listAdminUsersHandler,
  listAnnouncementsHandler,
  listCafePaymentsHandler,
  listPlatformPlansHandler,
  listPromotionsHandler,
  listSupportCasesHandler,
  onboardCafeHandler,
  publishAnnouncementHandler,
  recordCafePaymentHandler,
  resendCafeInviteHandler,
  revokeAdminDeviceHandler,
  startSupportSessionHandler,
  togglePromotionHandler,
  updateAdminUserStatusHandler,
  updateCafeSubscriptionHandler,
  updateEmailConfigHandler,
  updatePlatformPlanHandler,
  updatePlatformSettingsHandler,
} from "../controller/platform-admin.controller.js";
import {
  addCafeBranchBodySchema,
  adminDeviceSlugParamsSchema,
  adminRevokeDeviceBodySchema,
  createAnnouncementBodySchema,
  createPlanBodySchema,
  createPromotionBodySchema,
  createSupportCaseBodySchema,
  idSlugParamsSchema,
  inviteAdminUserBodySchema,
  listAdminActivityQuerySchema,
  listAdminCafesQuerySchema,
  listAdminDevicesQuerySchema,
  onboardCafeBodySchema,
  planIdParamsSchema,
  recordPaymentBodySchema,
  startSupportSessionBodySchema,
  togglePromotionBodySchema,
  updateAdminUserStatusBodySchema,
  updateEmailConfigBodySchema,
  updatePlanBodySchema,
  updatePlatformSettingsBodySchema,
  updateSubscriptionBodySchema,
} from "../schema/platform-admin.schema.js";

export const platformAdminRouter = Router();

platformAdminRouter.use(requireAuth);
platformAdminRouter.use(requireRoles(Role.PLATFORM_ADMIN));

platformAdminRouter.get("/overview", getPlatformOverviewHandler);
platformAdminRouter.get("/monitoring", getPlatformMonitoringHandler);

platformAdminRouter.get(
  "/cafes",
  validateRequest({ query: listAdminCafesQuerySchema }),
  listAdminCafesHandler,
);

platformAdminRouter.post(
  "/cafes",
  validateRequest({ body: onboardCafeBodySchema }),
  onboardCafeHandler,
);

platformAdminRouter.get(
  "/cafes/:slug",
  validateRequest({ params: adminDeviceSlugParamsSchema }),
  getAdminCafeDetailHandler,
);

platformAdminRouter.use("/cafes/:slug/lifecycle", cafeLifecycleRouter);

platformAdminRouter.post(
  "/cafes/:slug/branches",
  validateRequest({
    params: adminDeviceSlugParamsSchema,
    body: addCafeBranchBodySchema,
  }),
  addCafeBranchHandler,
);

platformAdminRouter.post(
  "/cafes/:slug/resend-invite",
  validateRequest({ params: adminDeviceSlugParamsSchema }),
  resendCafeInviteHandler,
);

platformAdminRouter.patch(
  "/cafes/:slug/subscription",
  validateRequest({
    params: adminDeviceSlugParamsSchema,
    body: updateSubscriptionBodySchema,
  }),
  updateCafeSubscriptionHandler,
);

platformAdminRouter.get(
  "/cafes/:slug/payments",
  validateRequest({ params: adminDeviceSlugParamsSchema }),
  listCafePaymentsHandler,
);

platformAdminRouter.post(
  "/cafes/:slug/payments",
  validateRequest({
    params: adminDeviceSlugParamsSchema,
    body: recordPaymentBodySchema,
  }),
  recordCafePaymentHandler,
);

platformAdminRouter.get("/plans", listPlatformPlansHandler);

platformAdminRouter.post(
  "/plans",
  validateRequest({ body: createPlanBodySchema }),
  createPlatformPlanHandler,
);

platformAdminRouter.patch(
  "/plans/:planId",
  validateRequest({
    params: planIdParamsSchema,
    body: updatePlanBodySchema,
  }),
  updatePlatformPlanHandler,
);

platformAdminRouter.get("/support", listSupportCasesHandler);

platformAdminRouter.post(
  "/support",
  validateRequest({ body: createSupportCaseBodySchema }),
  createSupportCaseHandler,
);

platformAdminRouter.post(
  "/support/:slug/session",
  validateRequest({
    params: adminDeviceSlugParamsSchema,
    body: startSupportSessionBodySchema,
  }),
  startSupportSessionHandler,
);

platformAdminRouter.get("/users", listAdminUsersHandler);

platformAdminRouter.post(
  "/users",
  validateRequest({ body: inviteAdminUserBodySchema }),
  inviteAdminUserHandler,
);

platformAdminRouter.patch(
  "/users/:slug/status",
  validateRequest({
    params: adminDeviceSlugParamsSchema,
    body: updateAdminUserStatusBodySchema,
  }),
  updateAdminUserStatusHandler,
);

platformAdminRouter.get("/settings", getPlatformSettingsHandler);

platformAdminRouter.patch(
  "/settings",
  validateRequest({ body: updatePlatformSettingsBodySchema }),
  updatePlatformSettingsHandler,
);

platformAdminRouter.get(
  "/activity",
  validateRequest({ query: listAdminActivityQuerySchema }),
  listAdminActivityHandler,
);

platformAdminRouter.get(
  "/devices",
  validateRequest({ query: listAdminDevicesQuerySchema }),
  listAdminDevicesHandler,
);

platformAdminRouter.get(
  "/devices/:slug",
  validateRequest({ params: adminDeviceSlugParamsSchema }),
  getAdminDeviceDetailsHandler,
);

platformAdminRouter.post(
  "/devices/:slug/revoke",
  validateRequest({
    params: adminDeviceSlugParamsSchema,
    body: adminRevokeDeviceBodySchema,
  }),
  revokeAdminDeviceHandler,
);

platformAdminRouter.get("/promotions", listPromotionsHandler);
platformAdminRouter.post(
  "/promotions",
  validateRequest({ body: createPromotionBodySchema }),
  createPromotionHandler,
);
platformAdminRouter.patch(
  "/promotions/:id/toggle",
  validateRequest({
    params: idSlugParamsSchema,
    body: togglePromotionBodySchema,
  }),
  togglePromotionHandler,
);

platformAdminRouter.get("/announcements", listAnnouncementsHandler);
platformAdminRouter.post(
  "/announcements",
  validateRequest({ body: createAnnouncementBodySchema }),
  createAnnouncementHandler,
);
platformAdminRouter.patch(
  "/announcements/:id/publish",
  validateRequest({ params: idSlugParamsSchema }),
  publishAnnouncementHandler,
);

platformAdminRouter.get("/email-config", getEmailConfigHandler);
platformAdminRouter.patch(
  "/email-config",
  validateRequest({ body: updateEmailConfigBodySchema }),
  updateEmailConfigHandler,
);
