import { jwtVerify, SignJWT } from "jose";
import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";
import type { UserRole } from "../../generated/prisma/client.js";

export interface AccessTokenPayload {
  sub: string;
  userSlug: string;
  tenantId: string;
  tenantSlug: string;
  role: UserRole;
  deviceId?: string;
}

export interface RefreshTokenPayload {
  sub: string;
  tenantId: string;
  tokenId: string;
  familyId?: string;
}

const accessSecret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);
const refreshSecret = new TextEncoder().encode(env.JWT_REFRESH_SECRET);

export async function signAccessToken(payload: AccessTokenPayload): Promise<string> {
  return new SignJWT({
    userSlug: payload.userSlug,
    tenantId: payload.tenantId,
    tenantSlug: payload.tenantSlug,
    role: payload.role,
    ...(payload.deviceId ? { deviceId: payload.deviceId } : {}),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(env.JWT_ACCESS_EXPIRES_IN)
    .sign(accessSecret);
}

export interface PasswordResetTokenPayload {
  sub: string;
  tenantId: string;
  pwdFp: string;
}

export async function signPasswordResetToken(
  payload: PasswordResetTokenPayload,
): Promise<string> {
  return new SignJWT({
    purpose: "password_reset",
    tenantId: payload.tenantId,
    pwdFp: payload.pwdFp,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(env.JWT_ISSUER)
    .setAudience("chiyapos-password-reset")
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(accessSecret);
}

export async function verifyPasswordResetToken(
  token: string,
): Promise<PasswordResetTokenPayload> {
  try {
    const { payload } = await jwtVerify(token, accessSecret, {
      issuer: env.JWT_ISSUER,
      audience: "chiyapos-password-reset",
    });
    if (
      payload.purpose !== "password_reset" ||
      typeof payload.sub !== "string" ||
      typeof payload.tenantId !== "string" ||
      typeof payload.pwdFp !== "string"
    ) {
      throw new AppError("Invalid password reset token", 400, "INVALID_RESET_TOKEN");
    }
    return {
      sub: payload.sub,
      tenantId: payload.tenantId,
      pwdFp: payload.pwdFp,
    };
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(
      "Password reset token is invalid or expired",
      400,
      "INVALID_RESET_TOKEN",
    );
  }
}

export async function signRefreshToken(payload: RefreshTokenPayload): Promise<string> {
  return new SignJWT({
    tenantId: payload.tenantId,
    tokenId: payload.tokenId,
    ...(payload.familyId ? { familyId: payload.familyId } : {}),
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(env.JWT_REFRESH_EXPIRES_IN)
    .sign(refreshSecret);
}

export async function verifyAccessToken(token: string): Promise<AccessTokenPayload> {
  try {
    const { payload } = await jwtVerify(token, accessSecret, {
      algorithms: ["HS256"],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.userSlug !== "string" ||
      typeof payload.tenantId !== "string" ||
      typeof payload.tenantSlug !== "string" ||
      typeof payload.role !== "string"
    ) {
      throw new AppError("Invalid access token payload", 401, "AUTH_INVALID");
    }

    return {
      sub: payload.sub,
      userSlug: payload.userSlug,
      tenantId: payload.tenantId,
      tenantSlug: payload.tenantSlug,
      role: payload.role as UserRole,
      ...(typeof payload.deviceId === "string" ? { deviceId: payload.deviceId } : {}),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Invalid or expired access token", 401, "TOKEN_EXPIRED");
  }
}

export async function verifyRefreshToken(token: string): Promise<RefreshTokenPayload> {
  try {
    const { payload } = await jwtVerify(token, refreshSecret, {
      algorithms: ["HS256"],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
    });
    if (
      typeof payload.sub !== "string" ||
      typeof payload.tenantId !== "string" ||
      typeof payload.tokenId !== "string"
    ) {
      throw new AppError("Invalid refresh token payload", 401, "AUTH_INVALID");
    }

    return {
      sub: payload.sub,
      tenantId: payload.tenantId,
      tokenId: payload.tokenId,
      ...(typeof payload.familyId === "string" ? { familyId: payload.familyId } : {}),
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError("Invalid or expired refresh token", 401, "TOKEN_EXPIRED");
  }
}
