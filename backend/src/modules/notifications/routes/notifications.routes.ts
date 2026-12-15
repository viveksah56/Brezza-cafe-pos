import { Router } from "express";
import { z } from "zod";
import { ROLE_GROUPS } from "@/modules/auth/constants/role-groups.constant.js";
import {
  type AuthContext,
  requireAuth,
  requireRoles,
} from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  DevicePlatform,
  NotificationCategory,
} from "../enums/notification.enums.js";
import * as notificationService from "../services/notification.service.js";

const markAllSchema = z.object({
  cutoff: z.string().datetime().optional(),
});

const updatePreferencesSchema = z.object({
  inAppEnabled: z.boolean().optional(),
  pushEnabled: z.boolean().optional(),
  emailEnabled: z.boolean().optional(),
  smsEnabled: z.boolean().optional(),
  soundEnabled: z.boolean().optional(),
  quietHoursStart: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  quietHoursEnd: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  timezone: z.string().min(3).max(60).optional(),
  language: z.enum(["en", "ne"]).optional(),
  mutedCategories: z
    .array(
      z.enum([
        NotificationCategory.ORDERS,
        NotificationCategory.KITCHEN,
        NotificationCategory.PAYMENTS,
        NotificationCategory.INVENTORY,
        NotificationCategory.MANAGEMENT,
        NotificationCategory.CUSTOMERS,
        NotificationCategory.SAAS,
        NotificationCategory.SYSTEM,
      ]),
    )
    .optional(),
});

const registerDeviceSchema = z.object({
  platform: z.enum([DevicePlatform.WEB, DevicePlatform.ANDROID, DevicePlatform.IOS]),
  token: z.string().min(8).max(512),
  deviceName: z.string().trim().max(120).nullable().optional(),
});

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get("/", (req, res, next) => {
  try {
    const auth = res.locals.auth as AuthContext;
    const page = Number(req.query.page ?? 1) || 1;
    const pageSize = Number(req.query.pageSize ?? 20) || 20;
    const result = notificationService.listNotifications({
      tenantId: auth.tenantId,
      userId: auth.userId,
      page,
      pageSize,
      category: typeof req.query.category === "string" ? req.query.category : undefined,
      priority: typeof req.query.priority === "string" ? req.query.priority : undefined,
      unreadOnly: req.query.unreadOnly === "true",
      search: typeof req.query.q === "string" ? req.query.q : undefined,
    });
    res.status(200).json({
      success: true,
      data: result.items,
      meta: {
        pagination: result.pagination,
        unreadCount: result.unreadCount,
      },
    });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get("/unread-count", (_req, res, next) => {
  try {
    const auth = res.locals.auth as AuthContext;
    const unreadCount = notificationService.getUnreadCount(auth.tenantId, auth.userId);
    res.status(200).json({ success: true, data: { unreadCount } });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch(
  "/read-all",
  validateRequest({ body: markAllSchema }),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const body = res.locals.validatedBody as { cutoff?: string };
      const data = notificationService.markAllNotificationsRead(
        auth.tenantId,
        auth.userId,
        body.cutoff,
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

notificationsRouter.patch("/:id/read", (req, res, next) => {
  try {
    const auth = res.locals.auth as AuthContext;
    const id = String(req.params.id ?? "");
    const data = notificationService.setNotificationReadState(
      auth.tenantId,
      auth.userId,
      id,
      true,
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch("/:id/unread", (req, res, next) => {
  try {
    const auth = res.locals.auth as AuthContext;
    const id = String(req.params.id ?? "");
    const data = notificationService.setNotificationReadState(
      auth.tenantId,
      auth.userId,
      id,
      false,
    );
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get("/preferences", (_req, res, next) => {
  try {
    const auth = res.locals.auth as AuthContext;
    const data = notificationService.getUserPreferences(auth.tenantId, auth.userId);
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.patch(
  "/preferences",
  validateRequest({ body: updatePreferencesSchema }),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const body = res.locals.validatedBody as z.infer<typeof updatePreferencesSchema>;
      const data = notificationService.updateUserPreferences(
        auth.tenantId,
        auth.userId,
        body,
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

notificationsRouter.post(
  "/devices",
  validateRequest({ body: registerDeviceSchema }),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const body = res.locals.validatedBody as z.infer<typeof registerDeviceSchema>;
      const data = notificationService.registerNotificationDevice({
        tenantId: auth.tenantId,
        userId: auth.userId,
        platform: body.platform,
        token: body.token,
        deviceName: body.deviceName ?? null,
      });
      res.status(201).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

notificationsRouter.delete("/devices/:id", (req, res, next) => {
  try {
    const auth = res.locals.auth as AuthContext;
    notificationService.unregisterNotificationDevice(
      auth.tenantId,
      auth.userId,
      String(req.params.id ?? ""),
    );
    res.status(200).json({ success: true, data: { deleted: true } });
  } catch (err) {
    next(err);
  }
});

notificationsRouter.get(
  "/admin/deliveries",
  requireRoles(...ROLE_GROUPS.OWNER_AND_ADMIN),
  (req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const page = Number(req.query.page ?? 1) || 1;
      const pageSize = Number(req.query.pageSize ?? 20) || 20;
      const result = notificationService.listAdminDeliveries(
        auth.tenantId,
        page,
        pageSize,
      );
      res.status(200).json({
        success: true,
        data: result.items,
        meta: { pagination: result.pagination },
      });
    } catch (err) {
      next(err);
    }
  },
);

notificationsRouter.post(
  "/admin/deliveries/:id/retry",
  requireRoles(...ROLE_GROUPS.OWNER_AND_ADMIN),
  (req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const data = notificationService.retryAdminDelivery(
        auth.tenantId,
        String(req.params.id ?? ""),
      );
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);
