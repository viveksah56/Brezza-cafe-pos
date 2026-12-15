import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import helmet from "helmet";
import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";
import { prisma } from "@/lib/dbConnect.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
  crossOriginResourcePolicy: { policy: "same-site" },
});

export function requestContextMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const incomingId = req.header("x-request-id")?.trim();
  const requestId =
    incomingId && incomingId.length <= 128 ? incomingId : randomUUID();
  const start = Date.now();

  res.locals.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);
  res.setHeader("Cache-Control", "no-store");

  res.on("finish", () => {
    const auth = res.locals.auth as AuthContext | undefined;
    const deviceId = req.header("x-device-id")?.trim();
    const outletId = req.header("x-outlet-id")?.trim();
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
        service: "chiyapos-api",
        environment: env.NODE_ENV,
        release: env.APP_VERSION,
        requestId,
        method: req.method,
        route: req.originalUrl.split("?")[0],
        statusCode: res.statusCode,
        durationMs: Date.now() - start,
        ...(auth ? { tenantId: auth.tenantId, userId: auth.userId } : {}),
        ...(outletId && outletId.length <= 128 ? { outletId } : {}),
        ...(deviceId && deviceId.length <= 128 ? { deviceId } : {}),
      }),
    );
  });

  next();
}

interface DurableRateLimitOptions {
  keyPrefix: string;
  windowMs: number;
  maxHits: number;
  identifierFromRequest?: (req: Request) => string | undefined;
}

/**
 * Durable PostgreSQL-backed rate limiter keyed by IP + account/device identifier.
 * In production, fails closed (503) if the rate-limit store is unreachable when
 * RATE_LIMIT_FAIL_CLOSED_IN_PROD=true.
 */
export function createDurableRateLimiter(options: DurableRateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || "unknown";
    const accountOrDevice = options.identifierFromRequest?.(req)?.trim().toLowerCase();
    const bucketKey = accountOrDevice
      ? `${options.keyPrefix}:${ip}:${accountOrDevice}`
      : `${options.keyPrefix}:${ip}`;
    const now = new Date();
    const nextExpiry = new Date(now.getTime() + options.windowMs);

    try {
      const rows = await prisma.$queryRaw<Array<{ hits: number; expires_at: Date }>>`
        INSERT INTO public.rate_limit_buckets (bucket_key, hits, window_start, expires_at, updated_at)
        VALUES (${bucketKey}, 1, ${now}, ${nextExpiry}, ${now})
        ON CONFLICT (bucket_key) DO UPDATE
        SET
          hits = CASE
            WHEN public.rate_limit_buckets.expires_at <= ${now} THEN 1
            ELSE public.rate_limit_buckets.hits + 1
          END,
          window_start = CASE
            WHEN public.rate_limit_buckets.expires_at <= ${now} THEN ${now}
            ELSE public.rate_limit_buckets.window_start
          END,
          expires_at = CASE
            WHEN public.rate_limit_buckets.expires_at <= ${now} THEN ${nextExpiry}
            ELSE public.rate_limit_buckets.expires_at
          END,
          updated_at = ${now}
        RETURNING hits, expires_at
      `;

      const row = rows[0];
      if (row && row.hits > options.maxHits) {
        const retryAfterSec = Math.max(
          1,
          Math.ceil((new Date(row.expires_at).getTime() - now.getTime()) / 1000),
        );
        res.setHeader("Retry-After", String(retryAfterSec));
        return next(
          new AppError(
            "Too many requests. Please try again later.",
            429,
            "RATE_LIMITED",
          ),
        );
      }

      return next();
    } catch (error) {
      if (env.NODE_ENV === "production" && env.RATE_LIMIT_FAIL_CLOSED_IN_PROD) {
        return next(
          new AppError(
            "Rate limiting service unavailable",
            503,
            "RATE_LIMITER_UNAVAILABLE",
          ),
        );
      }
      // In non-production local/test environments without rate_limit_buckets table,
      // log and allow request rather than blocking local dev if DB hasn't migrated yet.
      console.warn("Rate limiter fallback (non-prod):", (error as Error).message);
      return next();
    }
  };
}
