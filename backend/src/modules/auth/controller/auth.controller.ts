import type { NextFunction, Request, Response } from "express";
import { AppError } from "@/error/app-error.js";
import {
  clearAuthCookies,
  issueCsrfCookie,
  REFRESH_COOKIE_NAME,
  REMEMBER_ME_COOKIE_NAME,
  setAuthCookies,
} from "@/lib/cookies.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type {
  ForgotPasswordInput,
  LoginInput,
  LogoutInput,
  PinLoginInput,
  RefreshTokenInput,
  RegisterTenantInput,
  ResetPasswordInput,
} from "../schema/auth.schema.js";
import * as authService from "../services/auth.service.js";

export async function registerHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = res.locals.validatedBody as RegisterTenantInput;
    const data = await authService.registerTenant(body);
    setAuthCookies(res, {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      rememberMe: true,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function loginHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = res.locals.validatedBody as LoginInput;
    const data = await authService.loginWithPassword(body);
    setAuthCookies(res, {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      rememberMe: Boolean(body.rememberMe),
    });
    issueCsrfCookie(res);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function pinLoginHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = res.locals.validatedBody as PinLoginInput;
    const headerDeviceKey = req.header("x-device-key")?.trim();
    const data = await authService.loginWithPin(
      body,
      headerDeviceKey || body.deviceKey,
    );
    setAuthCookies(res, {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      rememberMe: Boolean(body.rememberMe),
    });
    issueCsrfCookie(res);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function refreshHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = (res.locals.validatedBody ?? {}) as RefreshTokenInput;
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const refreshToken =
      typeof cookieToken === "string" && cookieToken.trim().length > 0
        ? cookieToken.trim()
        : body.refreshToken;

    if (!refreshToken) {
      throw new AppError("Refresh token is required", 401);
    }

    const data = await authService.refreshSession(refreshToken);
    const rememberMe = req.cookies?.[REMEMBER_ME_COOKIE_NAME] === "1";

    setAuthCookies(res, {
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      rememberMe,
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
}

export async function logoutHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = (res.locals.validatedBody ?? {}) as LogoutInput;
    const cookieToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const refreshToken =
      typeof cookieToken === "string" && cookieToken.trim().length > 0
        ? cookieToken.trim()
        : body.refreshToken;

    if (refreshToken) {
      await authService.logoutSession(refreshToken);
    }

    clearAuthCookies(res);
    res.status(200).json({ success: true });
  } catch (error) {
    clearAuthCookies(res);
    next(error);
  }
}

export async function csrfHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const csrfToken = issueCsrfCookie(res);
    res.status(200).json({ success: true, data: { csrfToken } });
  } catch (error) {
    next(error);
  }
}

export async function meHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = res.locals.auth as AuthContext;
    const data = await authService.getMe(tenantId, userId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function forgotPasswordHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = res.locals.validatedBody as ForgotPasswordInput;
    const data = await authService.forgotPassword(body);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function resetPasswordHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const body = res.locals.validatedBody as ResetPasswordInput;
    const data = await authService.resetPassword(body);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
