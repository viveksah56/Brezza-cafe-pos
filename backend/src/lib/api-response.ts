import type { NextFunction, Request, Response } from "express";
import type { ApiFieldError } from "@/error/app-error.js";

export interface PaginationMeta {
  page?: number;
  limit: number;
  total?: number;
  totalPages?: number;
  nextCursor?: string | null;
}

export interface ApiResponseEnvelope<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T | null;
  errorCode: string | null;
  errors: ApiFieldError[];
  meta: PaginationMeta | null;
  timestamp: string;
  path: string;
  requestId?: string;
}

export function buildSuccessEnvelope<T>(
  req: Request,
  options: {
    statusCode?: number;
    message?: string;
    data?: T | null;
    meta?: PaginationMeta | null;
    requestId?: string;
  },
): ApiResponseEnvelope<T> {
  const statusCode = options.statusCode ?? 200;
  return {
    success: true,
    statusCode,
    message: options.message ?? "Request successful",
    data: options.data ?? null,
    errorCode: null,
    errors: [],
    meta: options.meta ?? null,
    timestamp: new Date().toISOString(),
    path: req.originalUrl.split("?")[0] || req.path,
    ...(options.requestId ? { requestId: options.requestId } : {}),
  };
}

export function buildErrorEnvelope(
  req: Request,
  options: {
    statusCode: number;
    message: string;
    errorCode: string;
    errors?: ApiFieldError[];
    requestId?: string;
  },
): ApiResponseEnvelope<null> {
  return {
    success: false,
    statusCode: options.statusCode,
    message: options.message,
    data: null,
    errorCode: options.errorCode,
    errors: options.errors ?? [],
    meta: null,
    timestamp: new Date().toISOString(),
    path: req.originalUrl.split("?")[0] || req.path,
    ...(options.requestId ? { requestId: options.requestId } : {}),
  };
}

export function sendSuccess<T>(
  req: Request,
  res: Response,
  data: T,
  options: {
    statusCode?: number;
    message?: string;
    meta?: PaginationMeta | null;
  } = {},
) {
  const statusCode = options.statusCode ?? 200;
  const requestId =
    typeof res.locals.requestId === "string" ? res.locals.requestId : undefined;
  return res.status(statusCode).json(
    buildSuccessEnvelope(req, {
      statusCode,
      ...(options.message ? { message: options.message } : {}),
      data,
      meta: options.meta ?? null,
      ...(requestId ? { requestId } : {}),
    }),
  );
}

export function sendCreated<T>(
  req: Request,
  res: Response,
  data: T,
  message = "Resource created successfully",
) {
  return sendSuccess(req, res, data, { statusCode: 201, message });
}

export function sendNoContent(res: Response) {
  return res.status(204).send();
}

/**
 * Ensures every JSON response on /api/v1/* conforms to ApiResponseEnvelope,
 * preserving backwards-compatible `success` and `data` properties while adding
 * `statusCode`, `message`, `errorCode`, `errors`, `meta`, `timestamp`, `path`.
 */
export function standardizeApiResponseMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const originalJson = res.json.bind(res);
  res.json = ((body: unknown) => {
    if (
      body &&
      typeof body === "object" &&
      "statusCode" in body &&
      "timestamp" in body &&
      "errorCode" in body
    ) {
      return originalJson(body);
    }

    const requestId =
      typeof res.locals.requestId === "string"
        ? res.locals.requestId
        : undefined;
    const statusCode = res.statusCode || 200;

    if (statusCode >= 200 && statusCode < 400) {
      const hasSuccessFlag =
        body !== null &&
        typeof body === "object" &&
        "success" in body &&
        (body as { success?: unknown }).success === true;

      if (hasSuccessFlag) {
        const legacy = body as {
          data?: unknown;
          message?: string;
          meta?: PaginationMeta | null;
        };
        return originalJson(
          buildSuccessEnvelope(req, {
            statusCode,
            ...(legacy.message ? { message: legacy.message } : {}),
            data: legacy.data ?? null,
            meta: legacy.meta ?? null,
            ...(requestId ? { requestId } : {}),
          }),
        );
      }

      return originalJson(
        buildSuccessEnvelope(req, {
          statusCode,
          data: body ?? null,
          ...(requestId ? { requestId } : {}),
        }),
      );
    }

    return originalJson(body);
  }) as typeof res.json;

  next();
}
