import { Router } from "express";
import { z } from "zod";
import { ROLE_GROUPS } from "@/modules/auth/constants/role-groups.constant.js";
import { Role } from "@/modules/auth/enums/role.enum.js";
import {
  type AuthContext,
  requireAuth,
  requireRoles,
} from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { SettingScope } from "../enums/settings.enums.js";
import * as settingsService from "../services/settings.service.js";

const patchSettingSchema = z.object({
  key: z.string().min(3).max(120),
  value: z.unknown(),
  locked: z.boolean().optional(),
  expectedRevision: z.number().int().min(0).optional(),
  reason: z.string().trim().max(240).nullable().optional(),
});

const resetSettingSchema = z.object({
  key: z.string().min(3).max(120),
  scope: z.enum([SettingScope.TENANT, SettingScope.OUTLET, SettingScope.USER]),
  outletId: z.string().optional(),
});

export const settingsRouter = Router();
settingsRouter.use(requireAuth);

settingsRouter.get("/effective", (req, res, next) => {
  try {
    const auth = res.locals.auth as AuthContext;
    const outletId =
      typeof req.query.outletId === "string" ? req.query.outletId : null;
    const data = settingsService.getEffectiveSettings({
      tenantId: auth.tenantId,
      outletId: outletId ?? null,
      userId: auth.userId,
      targetScope: SettingScope.USER,
    });
    res.status(200).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

settingsRouter.get(
  "/tenant",
  requireRoles(...ROLE_GROUPS.OWNER_AND_ADMIN),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const data = settingsService.getEffectiveSettings({
        tenantId: auth.tenantId,
        targetScope: SettingScope.TENANT,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

settingsRouter.patch(
  "/tenant",
  requireRoles(...ROLE_GROUPS.OWNER_AND_ADMIN),
  validateRequest({ body: patchSettingSchema }),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const body = res.locals.validatedBody as z.infer<typeof patchSettingSchema>;
      const data = settingsService.upsertScopedSetting({
        tenantId: auth.tenantId,
        scope: SettingScope.TENANT,
        scopeId: auth.tenantId,
        key: body.key,
        value: body.value,
        ...(body.locked !== undefined ? { locked: body.locked } : {}),
        ...(body.expectedRevision !== undefined
          ? { expectedRevision: body.expectedRevision }
          : {}),
        actorUserId: auth.userId,
        reason: body.reason ?? null,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

settingsRouter.get(
  "/outlets/:outletId",
  requireRoles(...ROLE_GROUPS.MANAGEMENT),
  (req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const outletId = String(req.params.outletId ?? "");
      const data = settingsService.getEffectiveSettings({
        tenantId: auth.tenantId,
        outletId,
        targetScope: SettingScope.OUTLET,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

settingsRouter.patch(
  "/outlets/:outletId",
  requireRoles(...ROLE_GROUPS.MANAGEMENT),
  validateRequest({ body: patchSettingSchema }),
  (req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const outletId = String(req.params.outletId ?? "");
      const body = res.locals.validatedBody as z.infer<typeof patchSettingSchema>;
      const data = settingsService.upsertScopedSetting({
        tenantId: auth.tenantId,
        scope: SettingScope.OUTLET,
        scopeId: `${auth.tenantId}:${outletId}`,
        key: body.key,
        value: body.value,
        ...(body.expectedRevision !== undefined
          ? { expectedRevision: body.expectedRevision }
          : {}),
        actorUserId: auth.userId,
        reason: body.reason ?? null,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

settingsRouter.patch(
  "/preferences",
  validateRequest({ body: patchSettingSchema }),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const body = res.locals.validatedBody as z.infer<typeof patchSettingSchema>;
      const data = settingsService.upsertScopedSetting({
        tenantId: auth.tenantId,
        scope: SettingScope.USER,
        scopeId: `${auth.tenantId}:${auth.userId}`,
        key: body.key,
        value: body.value,
        ...(body.expectedRevision !== undefined
          ? { expectedRevision: body.expectedRevision }
          : {}),
        actorUserId: auth.userId,
        reason: body.reason ?? null,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

settingsRouter.post(
  "/reset",
  validateRequest({ body: resetSettingSchema }),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const body = res.locals.validatedBody as z.infer<typeof resetSettingSchema>;
      const scopeId =
        body.scope === SettingScope.TENANT
          ? auth.tenantId
          : body.scope === SettingScope.OUTLET
            ? `${auth.tenantId}:${body.outletId ?? ""}`
            : `${auth.tenantId}:${auth.userId}`;
      const data = settingsService.resetScopedSetting({
        tenantId: auth.tenantId,
        scope: body.scope,
        scopeId,
        key: body.key,
        actorUserId: auth.userId,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);

settingsRouter.get(
  "/history",
  requireRoles(...ROLE_GROUPS.OWNER_AND_ADMIN),
  (req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const page = Number(req.query.page ?? 1) || 1;
      const pageSize = Number(req.query.pageSize ?? 20) || 20;
      const result = settingsService.listSettingsHistory({
        tenantId: auth.tenantId,
        page,
        pageSize,
      });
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

settingsRouter.patch(
  "/admin",
  requireRoles(Role.PLATFORM_ADMIN),
  validateRequest({ body: patchSettingSchema }),
  (_req, res, next) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const body = res.locals.validatedBody as z.infer<typeof patchSettingSchema>;
      const data = settingsService.upsertScopedSetting({
        tenantId: null,
        scope: SettingScope.PLATFORM,
        scopeId: "platform",
        key: body.key,
        value: body.value,
        ...(body.locked !== undefined ? { locked: body.locked } : {}),
        ...(body.expectedRevision !== undefined
          ? { expectedRevision: body.expectedRevision }
          : {}),
        actorUserId: auth.userId,
        reason: body.reason ?? null,
      });
      res.status(200).json({ success: true, data });
    } catch (err) {
      next(err);
    }
  },
);
