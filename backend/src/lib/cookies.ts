import crypto from "node:crypto";
import type { CookieOptions, Response } from "express";
import { env } from "@/config/env.js";

export const ACCESS_COOKIE_NAME = "brezza_access_token";
export const REFRESH_COOKIE_NAME = "brezza_refresh_token";
export const REMEMBER_ME_COOKIE_NAME = "brezza_remember_me";
export const CSRF_COOKIE_NAME = "brezza_csrf_token";

const ACCESS_COOKIE_MAX_AGE_MS = 15 * 60 * 1000;
const REMEMBER_ME_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function getBaseCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };
}

export function setAuthCookies(
  res: Response,
  params: {
    accessToken: string;
    refreshToken: string;
    rememberMe: boolean;
  },
) {
  const base = getBaseCookieOptions();

  res.cookie(ACCESS_COOKIE_NAME, params.accessToken, {
    ...base,
    ...(params.rememberMe ? { maxAge: ACCESS_COOKIE_MAX_AGE_MS } : {}),
  });

  res.cookie(REFRESH_COOKIE_NAME, params.refreshToken, {
    ...base,
    ...(params.rememberMe ? { maxAge: REMEMBER_ME_MAX_AGE_MS } : {}),
  });

  if (params.rememberMe) {
    res.cookie(REMEMBER_ME_COOKIE_NAME, "1", {
      ...base,
      maxAge: REMEMBER_ME_MAX_AGE_MS,
    });
  } else {
    res.clearCookie(REMEMBER_ME_COOKIE_NAME, base);
  }
}

export function issueCsrfCookie(res: Response): string {
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
  return token;
}

export function clearAuthCookies(res: Response) {
  const base = getBaseCookieOptions();
  res.clearCookie(ACCESS_COOKIE_NAME, base);
  res.clearCookie(REFRESH_COOKIE_NAME, base);
  res.clearCookie(REMEMBER_ME_COOKIE_NAME, base);
  res.clearCookie(CSRF_COOKIE_NAME, {
    httpOnly: false,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });
}
