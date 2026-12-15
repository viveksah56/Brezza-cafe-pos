import type { NextFunction, Request, Response } from "express";
import { AppError } from "@/error/app-error.js";
import {
  ACCESS_COOKIE_NAME,
  clearAuthCookies,
  REFRESH_COOKIE_NAME,
  REMEMBER_ME_COOKIE_NAME,
  setAuthCookies,
} from "@/lib/cookies.js";
import { verifyAccessToken, type AccessTokenPayload } from "@/lib/jwt.js";
import {
  getPlanCapabilities,
  normalizeRole,
  type CanonicalRole,
  type PlanCapabilities,
} from "@/lib/rbac.js";
import { withScopedTenantTx } from "@/lib/tenant-tx.js";
import * as authService from "@/modules/auth/services/auth.service.js";
import type { Role } from "@/modules/auth/enums/role.enum.js";
import {
  deriveMembershipLifecycleState,
  deriveTenantLifecycleState,
} from "@/modules/platform-admin/lifecycle/lifecycle.service.js";
import {
  isSecurityOrLegalReason,
  LifecycleState,
} from "@/modules/platform-admin/lifecycle/lifecycle.enums.js";
import type { TenantStatus, UserRole } from "../../generated/prisma/client.js";

export interface AuthContext {
  userId: string;
  userSlug: string;
  tenantId: string;
  tenantSlug: string;
  role: UserRole;
  canonicalRole: CanonicalRole;
  assignedOutletId: string | null;
  planId: string;
  tenantStatus: TenantStatus;
  capabilities: PlanCapabilities;
  deviceId?: string;
}

async function resolveServerAuthContext(
  req: Request,
  res: Response,
  payload: AccessTokenPayload,
) {
  const auth = await withScopedTenantTx(
    payload.tenantId,
    payload.sub,
    async (tx) => {
      const user = await tx.user.findFirst({
        where: {
          userId: payload.sub,
          tenantId: payload.tenantId,
          deletedAt: null,
        },
        select: {
          userId: true,
          slug: true,
          role: true,
          isActive: true,
          status: true,
          outletId: true,
          tenant: {
            select: {
              tenantId: true,
              slug: true,
              planId: true,
              status: true,
              settings: true,
            },
          },
        },
      });

      if (!user || !user.isActive || user.status !== "active") {
        throw new AppError("Account is inactive or not found", 401, "AUTH_INVALID");
      }

      if (user.tenant.status === "cancelled") {
        throw new AppError("Tenant subscription is cancelled", 403, "TENANT_CANCELLED");
      }

      // BREZZA-BUSINESS-LOGIC-FINAL-001 §7: Live lifecycle enforcement (blocks stale JWTs)
      const canonicalRole = normalizeRole(user.role);
      if (canonicalRole !== "platform_admin") {
        const tenantLc = deriveTenantLifecycleState(
          user.tenant.status,
          user.tenant.settings,
        );
        if (tenantLc.state === LifecycleState.ARCHIVED) {
          throw new AppError(
            "This workspace has been archived. Contact support for historical record requests.",
            403,
            "TENANT_ARCHIVED",
          );
        }
        if (
          tenantLc.state === LifecycleState.BLOCKED ||
          isSecurityOrLegalReason(tenantLc.policy?.reason)
        ) {
          throw new AppError(
            tenantLc.policy?.publicMessage ??
              "Access is temporarily paused pending a security or compliance review.",
            403,
            "TENANT_SECURITY_BLOCKED",
          );
        }

        const membershipLc = deriveMembershipLifecycleState(
          user.slug,
          user.tenant.settings,
        );
        if (
          membershipLc.state === LifecycleState.SUSPENDED ||
          membershipLc.state === LifecycleState.BLOCKED ||
          membershipLc.state === LifecycleState.ARCHIVED
        ) {
          throw new AppError(
            membershipLc.policy?.publicMessage ??
              "Your workspace membership is suspended.",
            403,
            "MEMBERSHIP_SUSPENDED",
          );
        }
      }

      if (payload.deviceId) {
        const device = await tx.device.findFirst({
          where: {
            deviceId: payload.deviceId,
            tenantId: payload.tenantId,
            revokedAt: null,
          },
          select: { deviceId: true },
        });
        if (!device) {
          throw new AppError("Device is revoked or not found", 401, "DEVICE_REVOKED");
        }
      }

      const capabilities = getPlanCapabilities(
        user.tenant.planId,
        user.tenant.status,
      );

      const resolved: AuthContext = {
        userId: user.userId,
        userSlug: user.slug,
        tenantId: user.tenant.tenantId,
        tenantSlug: user.tenant.slug,
        role: user.role,
        canonicalRole,
        assignedOutletId: user.outletId,
        planId: user.tenant.planId,
        tenantStatus: user.tenant.status,
        capabilities,
        ...(payload.deviceId ? { deviceId: payload.deviceId } : {}),
      };
      return resolved;
    },
  );

  const spoofedTenantHeader = req.header("x-tenant-id");
  if (spoofedTenantHeader && spoofedTenantHeader !== auth.tenantId) {
    throw new AppError(
      "Conflicting tenant selector rejected",
      403,
      "FORBIDDEN_TENANT_SCOPE",
    );
  }

  res.locals.auth = auth;
  res.locals.tenantContext = {
    tenantId: auth.tenantId,
    userId: auth.userId,
    outletId: auth.assignedOutletId,
  };
}

function extractAccessToken(req: Request): string | null {
  const cookieToken = req.cookies?.[ACCESS_COOKIE_NAME];
  if (typeof cookieToken === "string" && cookieToken.trim().length > 0) {
    return cookieToken.trim();
  }

  const authHeader = req.header("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const bearerToken = authHeader.slice("Bearer ".length).trim();
    if (bearerToken.length > 0) {
      return bearerToken;
    }
  }

  return null;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const accessToken = extractAccessToken(req);

  if (accessToken) {
    try {
      const payload = await verifyAccessToken(accessToken);
      await resolveServerAuthContext(req, res, payload);
      return next();
    } catch (err) {
      if (err instanceof AppError && err.statusCode === 403) {
        return next(err);
      }
      // Fall through to Remember Me / refresh cookie check if present
    }
  }

  const refreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
  if (typeof refreshToken === "string" && refreshToken.trim().length > 0) {
    try {
      const rotated = await authService.refreshSession(refreshToken.trim());
      const rememberMe = req.cookies?.[REMEMBER_ME_COOKIE_NAME] === "1";

      setAuthCookies(res, {
        accessToken: rotated.accessToken,
        refreshToken: rotated.refreshToken,
        rememberMe,
      });

      const payload = await verifyAccessToken(rotated.accessToken);
      await resolveServerAuthContext(req, res, payload);
      return next();
    } catch {
      clearAuthCookies(res);
      return next(
        new AppError("Session expired. Please sign in again.", 401, "TOKEN_EXPIRED"),
      );
    }
  }

  return next(new AppError("Authentication required", 401, "AUTH_REQUIRED"));
}

export function requireRoles(...allowedRoles: Array<UserRole | CanonicalRole | Role>) {
  return (_req: Request, res: Response, next: NextFunction) => {
    const auth = res.locals.auth as AuthContext | undefined;
    if (!auth) {
      return next(new AppError("Authentication required", 401, "AUTH_REQUIRED"));
    }
    if (
      !allowedRoles.includes(auth.role) &&
      !allowedRoles.includes(auth.canonicalRole)
    ) {
      return next(
        new AppError("Insufficient role permissions", 403, "FORBIDDEN_ROLE"),
      );
    }
    return next();
  };
}
