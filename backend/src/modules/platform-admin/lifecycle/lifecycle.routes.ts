/**
 * BREZZA-BUSINESS-LOGIC-FINAL-001
 * Platform Admin Lifecycle Management Routes
 * Mounted under /api/v1/admin/cafes/:slug/lifecycle
 */

import { Router, type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  LifecycleState,
  LifecycleTargetType,
  SuspensionReason,
} from "./lifecycle.enums.js";
import * as lifecycleService from "./lifecycle.service.js";

const lifecycleStateEnum = z.enum([
  LifecycleState.ACTIVE,
  LifecycleState.RESTRICTED,
  LifecycleState.SUSPENDED,
  LifecycleState.BLOCKED,
  LifecycleState.ARCHIVED,
]);

const suspensionReasonEnum = z.enum([
  SuspensionReason.NONPAYMENT,
  SuspensionReason.SECURITY_INCIDENT,
  SuspensionReason.SUSPECTED_FRAUD,
  SuspensionReason.MERCHANT_CLOSURE,
  SuspensionReason.POLICY_VIOLATION,
  SuspensionReason.LEGAL_RESTRICTION,
  SuspensionReason.MAINTENANCE,
  SuspensionReason.BRANCH_CLOSURE,
]);

const impactPreviewBodySchema = z.object({
  targetType: z.enum([
    LifecycleTargetType.TENANT,
    LifecycleTargetType.OUTLET,
    LifecycleTargetType.USER,
    LifecycleTargetType.MEMBERSHIP,
  ]),
  targetSlug: z.string().trim().min(1).max(120).optional(),
  targetState: lifecycleStateEnum,
});

const tenantTransitionBodySchema = z.object({
  targetState: lifecycleStateEnum,
  reason: suspensionReasonEnum.nullable().optional(),
  internalNote: z.string().trim().max(500).optional(),
  approvalRef: z.string().trim().max(120).optional(),
  expiresAt: z.string().datetime().optional(),
  windDownAllowed: z.boolean().optional(),
});

const scheduleSuspensionBodySchema = z.object({
  targetState: z.enum(["RESTRICTED", "SUSPENDED"]),
  reason: suspensionReasonEnum,
  scheduledFor: z.string().datetime(),
  internalNote: z.string().trim().max(500).optional(),
  approvalRef: z.string().trim().max(120).optional(),
  windDownAllowed: z.boolean().optional(),
});

const cancelScheduledBodySchema = z.object({
  reason: z.string().trim().min(3).max(300),
});

const outletTransitionBodySchema = z.object({
  targetState: lifecycleStateEnum,
  reason: suspensionReasonEnum.nullable().optional(),
  internalNote: z.string().trim().max(500).optional(),
  approvalRef: z.string().trim().max(120).optional(),
});

const userTransitionBodySchema = z.object({
  scope: z.enum(["USER", "MEMBERSHIP"]).default("USER"),
  targetState: lifecycleStateEnum,
  reason: suspensionReasonEnum.nullable().optional(),
  internalNote: z.string().trim().max(500).optional(),
  recoveryApprovalRef: z.string().trim().max(120).optional(),
});

export const cafeLifecycleRouter = Router({ mergeParams: true });

cafeLifecycleRouter.get(
  "/",
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = String(req.params.slug);
      const data = await lifecycleService.getTenantLifecycleSnapshot(slug);
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
);

cafeLifecycleRouter.post(
  "/impact-preview",
  validateRequest({ body: impactPreviewBodySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const slug = String(req.params.slug);
      const body = res.locals.validatedBody as z.infer<typeof impactPreviewBodySchema>;
      const data = await lifecycleService.previewLifecycleImpact({
        tenantSlug: slug,
        targetType: body.targetType,
        ...(body.targetSlug ? { targetSlug: body.targetSlug } : {}),
        targetState: body.targetState,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
);

cafeLifecycleRouter.post(
  "/transition",
  validateRequest({ body: tenantTransitionBodySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const slug = String(req.params.slug);
      const body = res.locals.validatedBody as z.infer<typeof tenantTransitionBodySchema>;
      const data = await lifecycleService.transitionTenantLifecycle({
        tenantSlug: slug,
        targetState: body.targetState,
        reason: body.reason ?? null,
        ...(body.internalNote ? { internalNote: body.internalNote } : {}),
        ...(body.approvalRef ? { approvalRef: body.approvalRef } : {}),
        ...(body.expiresAt ? { expiresAt: body.expiresAt } : {}),
        ...(body.windDownAllowed !== undefined
          ? { windDownAllowed: body.windDownAllowed }
          : {}),
        actorUserId: auth.userId,
        actorRole: auth.role,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
);

cafeLifecycleRouter.post(
  "/schedule-suspension",
  validateRequest({ body: scheduleSuspensionBodySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const slug = String(req.params.slug);
      const body = res.locals.validatedBody as z.infer<typeof scheduleSuspensionBodySchema>;
      const data = await lifecycleService.scheduleTenantSuspension({
        tenantSlug: slug,
        targetState: body.targetState,
        reason: body.reason,
        scheduledFor: body.scheduledFor,
        ...(body.internalNote ? { internalNote: body.internalNote } : {}),
        ...(body.approvalRef ? { approvalRef: body.approvalRef } : {}),
        ...(body.windDownAllowed !== undefined
          ? { windDownAllowed: body.windDownAllowed }
          : {}),
        actorUserId: auth.userId,
        actorRole: auth.role,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
);

cafeLifecycleRouter.post(
  "/cancel-scheduled-suspension",
  validateRequest({ body: cancelScheduledBodySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const slug = String(req.params.slug);
      const body = res.locals.validatedBody as z.infer<typeof cancelScheduledBodySchema>;
      const data = await lifecycleService.cancelScheduledSuspension({
        tenantSlug: slug,
        reason: body.reason,
        actorUserId: auth.userId,
        actorRole: auth.role,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
);

cafeLifecycleRouter.post(
  "/outlets/:outletSlug",
  validateRequest({ body: outletTransitionBodySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const slug = String(req.params.slug);
      const outletSlug = String(req.params.outletSlug);
      const body = res.locals.validatedBody as z.infer<typeof outletTransitionBodySchema>;
      const data = await lifecycleService.transitionOutletLifecycle({
        tenantSlug: slug,
        outletSlug,
        targetState: body.targetState,
        reason: body.reason ?? null,
        ...(body.internalNote ? { internalNote: body.internalNote } : {}),
        ...(body.approvalRef ? { approvalRef: body.approvalRef } : {}),
        actorUserId: auth.userId,
        actorRole: auth.role,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
);

cafeLifecycleRouter.post(
  "/users/:userSlug",
  validateRequest({ body: userTransitionBodySchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const auth = res.locals.auth as AuthContext;
      const slug = String(req.params.slug);
      const userSlug = String(req.params.userSlug);
      const body = res.locals.validatedBody as z.infer<typeof userTransitionBodySchema>;
      const data = await lifecycleService.transitionUserLifecycle({
        tenantSlug: slug,
        userSlug,
        scope: body.scope,
        targetState: body.targetState,
        reason: body.reason ?? null,
        ...(body.internalNote ? { internalNote: body.internalNote } : {}),
        ...(body.recoveryApprovalRef
          ? { recoveryApprovalRef: body.recoveryApprovalRef }
          : {}),
        actorUserId: auth.userId,
        actorRole: auth.role,
      });
      res.status(200).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  },
);
