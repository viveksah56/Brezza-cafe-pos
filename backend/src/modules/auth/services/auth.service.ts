import { randomUUID } from "node:crypto";
import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";
import { prisma } from "@/lib/dbConnect.js";
import {
  signAccessToken,
  signPasswordResetToken,
  signRefreshToken,
  verifyPasswordResetToken,
  verifyRefreshToken,
} from "@/lib/jwt.js";
import { getPlanCapabilities, normalizeRole } from "@/lib/rbac.js";
import { withScopedTenantTx } from "@/lib/tenant-tx.js";
import { AuditAction } from "@/modules/audit/index.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import {
  hashSecret,
  hashToken,
  verifyPin,
  verifySecret,
} from "@/utils/password.js";
import { generateSlug } from "@/utils/slug.js";
import type {
  Prisma,
  TenantStatus,
  UserRole,
} from "../../../../generated/prisma/client.js";
import type {
  ForgotPasswordInput,
  LoginInput,
  PinLoginInput,
  RegisterTenantInput,
  ResetPasswordInput,
} from "../schema/auth.schema.js";

const MAX_PIN_ATTEMPTS = 5;
const PIN_LOCK_MINUTES = 15;
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface LookupUserRow {
  user_id: string;
  slug: string;
  tenant_id: string;
  tenant_slug: string;
  tenant_name: string;
  plan_id: string;
  tenant_status: TenantStatus;
  name: string;
  email: string | null;
  role: UserRole;
  password_hash: string | null;
  is_active: boolean;
  status: string;
  outlet_id: string | null;
}

interface LookupDeviceRow {
  device_id: string;
  slug: string;
  tenant_id: string;
  tenant_slug: string;
  tenant_name: string;
  plan_id: string;
  tenant_status: TenantStatus;
  outlet_id: string | null;
  outlet_slug: string | null;
  outlet_name: string | null;
  device_key_hash: string | null;
  revoked_at: Date | null;
}

interface LookupRefreshRow {
  token_id: string;
  family_id: string;
  tenant_id: string;
  user_id: string;
  device_id: string | null;
  token_hash: string;
  expires_at: Date;
  revoked_at: Date | null;
  reused_at: Date | null;
}

async function issueTokenPair(
  tx: Prisma.TransactionClient,
  params: {
    userId: string;
    userSlug: string;
    tenantId: string;
    tenantSlug: string;
    role: UserRole;
    deviceId?: string;
    familyId?: string;
    tokenId?: string;
  },
) {
  const tokenId = params.tokenId ?? randomUUID();
  const familyId = params.familyId ?? randomUUID();

  const [accessToken, refreshToken] = await Promise.all([
    signAccessToken({
      sub: params.userId,
      userSlug: params.userSlug,
      tenantId: params.tenantId,
      tenantSlug: params.tenantSlug,
      role: params.role,
      ...(params.deviceId ? { deviceId: params.deviceId } : {}),
    }),
    signRefreshToken({
      sub: params.userId,
      tenantId: params.tenantId,
      tokenId,
      familyId,
    }),
  ]);

  await tx.refreshToken.create({
    data: {
      tokenId,
      familyId,
      tenantId: params.tenantId,
      userId: params.userId,
      deviceId: params.deviceId ?? null,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  return { accessToken, refreshToken, tokenId, familyId };
}

export async function registerTenant(input: RegisterTenantInput) {
  const normalizedEmail = input.email.toLowerCase();
  const existingRows = await prisma.$queryRaw<Array<{ user_id: string }>>`
    SELECT user_id FROM public.fn_auth_lookup_user_by_email(${normalizedEmail})
  `;

  if (existingRows.length > 0) {
    throw new AppError(
      "An account with this email already exists",
      409,
      "EMAIL_CONFLICT",
    );
  }

  const passwordHash = await hashSecret(input.password);
  const trialEndsAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  const tenantId = randomUUID();
  const userId = randomUUID();

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT set_config('app.tenant_id', ${tenantId}, true)`;
    await tx.$queryRaw`SELECT set_config('app.user_id', ${userId}, true)`;

    const tenant = await tx.tenant.create({
      data: {
        tenantId,
        slug: generateSlug("ten", input.businessName),
        name: input.businessName,
        panVatNo: input.panVatNo ?? null,
        planId: "starter",
        status: "trial",
        trialEndsAt,
      },
    });

    const outlet = await tx.outlet.create({
      data: {
        slug: generateSlug("out", input.outletName),
        tenantId: tenant.tenantId,
        name: input.outletName,
        address: input.outletAddress ?? null,
      },
    });

    const user = await tx.user.create({
      data: {
        userId,
        slug: generateSlug("usr", input.ownerName),
        tenantId: tenant.tenantId,
        name: input.ownerName,
        email: normalizedEmail,
        phone: input.phone ?? null,
        role: "owner",
        passwordHash,
      },
    });

    const tokens = await issueTokenPair(tx, {
      userId: user.userId,
      userSlug: user.slug,
      tenantId: tenant.tenantId,
      tenantSlug: tenant.slug,
      role: user.role,
    });

    await auditService.recordAuditEvent(
      {
        tenantId: tenant.tenantId,
        outletId: outlet.outletId,
        userId: user.userId,
        role: user.role,
        action: AuditAction.CREATE,
        entity: "tenant",
        entityId: tenant.tenantId,
        entitySlug: tenant.slug,
        after: {
          businessName: tenant.name,
          outletSlug: outlet.slug,
        },
        severity: "info",
      },
      tx,
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        slug: user.slug,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      tenant: {
        slug: tenant.slug,
        name: tenant.name,
        planId: tenant.planId,
        status: tenant.status,
      },
      outlet: {
        slug: outlet.slug,
        name: outlet.name,
      },
    };
  });
}

export async function loginWithPassword(input: LoginInput) {
  const rows = await prisma.$queryRaw<LookupUserRow[]>`
    SELECT * FROM public.fn_auth_lookup_user_by_email(${input.email.toLowerCase()})
  `;
  const user = rows[0];

  if (!user || !user.password_hash) {
    throw new AppError("Invalid email or password", 401, "AUTH_INVALID");
  }

  const valid = await verifySecret(user.password_hash, input.password);
  if (!valid) {
    await auditService.recordAuditEvent({
      tenantId: user.tenant_id,
      userId: user.user_id,
      role: user.role,
      action: AuditAction.LOGIN_FAILED,
      entity: "user",
      entityId: user.user_id,
      entitySlug: user.slug,
      severity: "notice",
    });
    throw new AppError("Invalid email or password", 401, "AUTH_INVALID");
  }

  if (!user.is_active || user.status !== "active") {
    throw new AppError("User account is not active", 403, "ACCOUNT_INACTIVE");
  }

  if (user.tenant_status === "cancelled") {
    throw new AppError(
      "Tenant subscription is cancelled",
      403,
      "TENANT_CANCELLED",
    );
  }

  const tokens = await withScopedTenantTx(
    user.tenant_id,
    user.user_id,
    async (tx) => {
      const pair = await issueTokenPair(tx, {
        userId: user.user_id,
        userSlug: user.slug,
        tenantId: user.tenant_id,
        tenantSlug: user.tenant_slug,
        role: user.role,
      });

      await auditService.recordAuditEvent(
        {
          tenantId: user.tenant_id,
          userId: user.user_id,
          role: user.role,
          action: AuditAction.LOGIN_SUCCESS,
          entity: "user",
          entityId: user.user_id,
          entitySlug: user.slug,
          severity: "info",
        },
        tx,
      );

      return pair;
    },
  );

  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    user: {
      slug: user.slug,
      name: user.name,
      email: user.email,
      role: user.role,
      canonicalRole: normalizeRole(user.role),
    },
    tenant: {
      slug: user.tenant_slug,
      name: user.tenant_name,
      planId: user.plan_id,
      status: user.tenant_status,
      capabilities: getPlanCapabilities(user.plan_id, user.tenant_status),
    },
  };
}

export async function loginWithPin(input: PinLoginInput, deviceKey?: string) {
  const deviceRows = await prisma.$queryRaw<LookupDeviceRow[]>`
    SELECT * FROM public.fn_auth_lookup_device(${input.deviceSlug})
  `;
  const device = deviceRows[0];

  if (!device || device.revoked_at) {
    throw new AppError(
      "Device is not registered or has been revoked",
      401,
      "DEVICE_REVOKED",
    );
  }

  // Verify device possession when device_key_hash is configured
  if (device.device_key_hash) {
    if (deviceKey) {
      if (hashToken(deviceKey) !== device.device_key_hash) {
        throw new AppError(
          "Invalid device credentials",
          401,
          "DEVICE_CREDENTIALS_INVALID",
        );
      }
    } else if (env.NODE_ENV === "production") {
      throw new AppError(
        "Device key required for PIN login",
        401,
        "DEVICE_CREDENTIALS_REQUIRED",
      );
    }
  }

  return withScopedTenantTx(device.tenant_id, device.device_id, async (tx) => {
    const user = await tx.user.findFirst({
      where: {
        slug: input.userSlug,
        tenantId: device.tenant_id,
        deletedAt: null,
      },
    });

    if (!user || !user.pinHash || !user.isActive || user.status !== "active") {
      throw new AppError("Invalid staff PIN", 401, "AUTH_INVALID");
    }

    if (user.pinLockedUntil && user.pinLockedUntil > new Date()) {
      throw new AppError(
        "PIN login temporarily locked due to failed attempts",
        429,
        "PIN_LOCKED",
      );
    }

    const valid = await verifyPin(user.pinHash, input.pin);
    if (!valid) {
      const nextAttempts = user.failedPinAttempts + 1;
      const shouldLock = nextAttempts >= MAX_PIN_ATTEMPTS;

      // Persist lockout outside rollback by running a separate scoped tx
      await withScopedTenantTx(device.tenant_id, user.userId, async (lockTx) => {
        await lockTx.user.update({
          where: { userId: user.userId },
          data: {
            failedPinAttempts: shouldLock ? 0 : nextAttempts,
            pinLockedUntil: shouldLock
              ? new Date(Date.now() + PIN_LOCK_MINUTES * 60 * 1000)
              : null,
          },
        });

        await auditService.recordAuditEvent(
          {
            tenantId: device.tenant_id,
            ...(device.outlet_id ? { outletId: device.outlet_id } : {}),
            userId: user.userId,
            role: user.role,
            deviceId: device.device_id,
            action: shouldLock
              ? AuditAction.ACCOUNT_LOCKED
              : AuditAction.LOGIN_FAILED,
            entity: "user",
            entityId: user.userId,
            entitySlug: user.slug,
            severity: shouldLock ? "warning" : "notice",
          },
          lockTx,
        );
      });

      throw new AppError(
        shouldLock
          ? "Too many failed PIN attempts; account locked"
          : "Invalid staff PIN",
        shouldLock ? 429 : 401,
        shouldLock ? "PIN_LOCKED" : "AUTH_INVALID",
      );
    }

    if (user.failedPinAttempts > 0 || user.pinLockedUntil) {
      await tx.user.update({
        where: { userId: user.userId },
        data: { failedPinAttempts: 0, pinLockedUntil: null },
      });
    }

    await tx.device.update({
      where: { deviceId: device.device_id },
      data: { lastSeenAt: new Date() },
    });

    const tokens = await issueTokenPair(tx, {
      userId: user.userId,
      userSlug: user.slug,
      tenantId: device.tenant_id,
      tenantSlug: device.tenant_slug,
      role: user.role,
      deviceId: device.device_id,
    });

    await auditService.recordAuditEvent(
      {
        tenantId: device.tenant_id,
        ...(device.outlet_id ? { outletId: device.outlet_id } : {}),
        userId: user.userId,
        role: user.role,
        deviceId: device.device_id,
        action: AuditAction.LOGIN_SUCCESS,
        entity: "user",
        entityId: user.userId,
        entitySlug: user.slug,
        severity: "info",
      },
      tx,
    );

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        slug: user.slug,
        name: user.name,
        role: user.role,
        canonicalRole: normalizeRole(user.role),
      },
      tenant: {
        slug: device.tenant_slug,
        name: device.tenant_name,
        planId: device.plan_id,
        status: device.tenant_status,
        capabilities: getPlanCapabilities(device.plan_id, device.tenant_status),
      },
    };
  });
}

export async function refreshSession(refreshToken: string) {
  const payload = await verifyRefreshToken(refreshToken);
  const rows = await prisma.$queryRaw<LookupRefreshRow[]>`
    SELECT * FROM public.fn_auth_lookup_refresh_token(${payload.tokenId}::uuid)
  `;
  const stored = rows[0];

  if (!stored || stored.token_hash !== hashToken(refreshToken)) {
    throw new AppError(
      "Refresh token is invalid or expired",
      401,
      "TOKEN_INVALID",
    );
  }

  const now = new Date();

  // Replay detection: if token was already revoked, revoke entire token family!
  if (stored.revoked_at) {
    await withScopedTenantTx(stored.tenant_id, stored.user_id, async (tx) => {
      await tx.refreshToken.updateMany({
        where: { familyId: stored.family_id, revokedAt: null },
        data: { revokedAt: now },
      });
      await tx.refreshToken.update({
        where: { tokenId: stored.token_id },
        data: { reusedAt: now },
      });
      await auditService.recordAuditEvent(
        {
          tenantId: stored.tenant_id,
          userId: stored.user_id,
          ...(stored.device_id ? { deviceId: stored.device_id } : {}),
          action: AuditAction.REFRESH_TOKEN_REUSED,
          entity: "refresh_token",
          entityId: stored.token_id,
          after: { familyId: stored.family_id },
          severity: "critical",
        },
        tx,
      );
    });
    throw new AppError(
      "Refresh token reuse detected; session family revoked",
      401,
      "REFRESH_TOKEN_REUSED",
    );
  }

  if (stored.expires_at <= now) {
    throw new AppError(
      "Refresh token is invalid or expired",
      401,
      "TOKEN_EXPIRED",
    );
  }

  return withScopedTenantTx(stored.tenant_id, stored.user_id, async (tx) => {
    const [user, tenant] = await Promise.all([
      tx.user.findFirst({
        where: { userId: stored.user_id, tenantId: stored.tenant_id, deletedAt: null },
      }),
      tx.tenant.findUnique({ where: { tenantId: stored.tenant_id } }),
    ]);

    if (!user || !user.isActive || user.status !== "active") {
      throw new AppError("User account is not active", 403, "ACCOUNT_INACTIVE");
    }

    if (!tenant || tenant.status === "cancelled") {
      throw new AppError(
        "Tenant subscription is cancelled",
        403,
        "TENANT_CANCELLED",
      );
    }

    if (stored.device_id) {
      const device = await tx.device.findFirst({
        where: {
          deviceId: stored.device_id,
          tenantId: stored.tenant_id,
          revokedAt: null,
        },
      });
      if (!device) {
        throw new AppError("Device has been revoked", 401, "DEVICE_REVOKED");
      }
    }

    const nextTokenId = randomUUID();

    // Atomic compare-and-set rotation: only one concurrent refresh can win.
    const rotated = await tx.refreshToken.updateMany({
      where: { tokenId: stored.token_id, revokedAt: null },
      data: { revokedAt: now, replacedByTokenId: nextTokenId },
    });

    if (rotated.count === 0) {
      await tx.refreshToken.updateMany({
        where: { familyId: stored.family_id, revokedAt: null },
        data: { revokedAt: now },
      });
      throw new AppError(
        "Concurrent refresh conflict; session family revoked",
        401,
        "REFRESH_TOKEN_REUSED",
      );
    }

    const pair = await issueTokenPair(tx, {
      userId: user.userId,
      userSlug: user.slug,
      tenantId: stored.tenant_id,
      tenantSlug: tenant.slug,
      role: user.role,
      familyId: stored.family_id,
      tokenId: nextTokenId,
      ...(stored.device_id ? { deviceId: stored.device_id } : {}),
    });

    return {
      accessToken: pair.accessToken,
      refreshToken: pair.refreshToken,
    };
  });
}

export async function logoutSession(refreshToken: string) {
  try {
    const payload = await verifyRefreshToken(refreshToken);
    await withScopedTenantTx(payload.tenantId, payload.sub, async (tx) => {
      await tx.refreshToken.updateMany({
        where: {
          tokenHash: hashToken(refreshToken),
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    });
  } catch {
    // Best-effort logout if token is already invalid/expired
  }
}

export async function getMe(tenantId: string, userId: string) {
  return withScopedTenantTx(tenantId, userId, async (tx) => {
    const user = await tx.user.findFirst({
      where: { tenantId, userId, deletedAt: null },
      select: {
        slug: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        outlet: {
          select: {
            slug: true,
            name: true,
          },
        },
        tenant: {
          select: {
            slug: true,
            name: true,
            planId: true,
            status: true,
            trialEndsAt: true,
            subscriptionEndsAt: true,
            outlets: {
              select: {
                slug: true,
                name: true,
                address: true,
                vatRateBp: true,
                serviceChargeBp: true,
                timezone: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    return {
      slug: user.slug,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      canonicalRole: normalizeRole(user.role),
      status: user.status,
      assignedOutlet: user.outlet,
      tenant: {
        ...user.tenant,
        capabilities: getPlanCapabilities(user.tenant.planId, user.tenant.status),
      },
    };
  });
}

export async function forgotPassword(input: ForgotPasswordInput) {
  const email = input.email.trim().toLowerCase();
  const rows = await prisma.$queryRaw<LookupUserRow[]>`
    SELECT * FROM public.fn_auth_lookup_user_by_email(${email})
  `;
  const user = rows[0];

  if (!user || !user.is_active || user.status !== "active" || !user.password_hash) {
    return {
      message:
        "If an active account exists for that email, recovery instructions have been issued.",
    };
  }

  const pwdFp = hashToken(user.password_hash).slice(0, 16);
  const resetToken = await signPasswordResetToken({
    sub: user.user_id,
    tenantId: user.tenant_id,
    pwdFp,
  });

  await withScopedTenantTx(user.tenant_id, user.user_id, async (tx) => {
    await auditService.recordAuditEvent(
      {
        tenantId: user.tenant_id,
        ...(user.outlet_id ? { outletId: user.outlet_id } : {}),
        userId: user.user_id,
        role: user.role,
        action: AuditAction.LOGIN_SUCCESS,
        entity: "user",
        entityId: user.user_id,
        reason: "Password recovery requested",
      },
      tx,
    );
  });

  return {
    message:
      "If an active account exists for that email, recovery instructions have been issued.",
    ...(env.NODE_ENV !== "production" ? { devResetToken: resetToken } : {}),
  };
}

export async function resetPassword(input: ResetPasswordInput) {
  const payload = await verifyPasswordResetToken(input.token.trim());
  const newPasswordHash = await hashSecret(input.newPassword);

  return withScopedTenantTx(payload.tenantId, payload.sub, async (tx) => {
    const user = await tx.user.findUnique({
      where: { userId: payload.sub },
      select: {
        userId: true,
        tenantId: true,
        outletId: true,
        role: true,
        email: true,
        passwordHash: true,
        isActive: true,
        status: true,
      },
    });

    if (!user || !user.isActive || user.status !== "active" || !user.passwordHash) {
      throw new AppError(
        "Password reset token is invalid or expired",
        400,
        "INVALID_RESET_TOKEN",
      );
    }

    const currentFp = hashToken(user.passwordHash).slice(0, 16);
    if (currentFp !== payload.pwdFp) {
      throw new AppError(
        "Password reset token has already been used",
        400,
        "INVALID_RESET_TOKEN",
      );
    }

    await tx.user.update({
      where: { userId: user.userId },
      data: { passwordHash: newPasswordHash },
    });

    await tx.refreshToken.updateMany({
      where: { userId: user.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: user.tenantId,
        ...(user.outletId ? { outletId: user.outletId } : {}),
        userId: user.userId,
        role: user.role,
        action: AuditAction.LOGIN_SUCCESS,
        entity: "user",
        entityId: user.userId,
        reason: "Password reset completed",
      },
      tx,
    );

    return {
      message: "Password updated. You can now sign in with your new password.",
    };
  });
}
