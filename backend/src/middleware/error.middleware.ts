import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { env } from "@/config/env.js";
import { type ApiFieldError, AppError, isAppError } from "@/error/app-error.js";
import { getErrorCodeDefinition } from "@/error/error-code.js";
import { buildErrorEnvelope } from "@/lib/api-response.js";

function mapPrismaError(error: unknown): AppError | null {
  if (!error || typeof error !== "object") return null;
  const code = (error as { code?: unknown }).code;
  if (code === "P2002") {
    return new AppError("RESOURCE_ALREADY_EXISTS", {
      message: "A record with this unique value already exists",
      cause: error,
    });
  }
  if (code === "P2025") {
    return new AppError("RESOURCE_NOT_FOUND", {
      message: "Requested record was not found",
      cause: error,
    });
  }
  if (code === "P2003") {
    return new AppError("INVALID_REQUEST", {
      message: "Referenced resource does not exist or is invalid",
      cause: error,
    });
  }
  if (code === "P1001" || code === "P1002") {
    return new AppError("SERVICE_UNAVAILABLE", {
      message: "Database connection unavailable",
      cause: error,
    });
  }
  return null;
}

function normalizeError(error: unknown): AppError {
  if (isAppError(error)) return error;

  if (error instanceof ZodError) {
    const errors: ApiFieldError[] = error.issues.map((issue) => ({
      field: issue.path.join(".") || "request",
      message: issue.message,
    }));
    return new AppError("VALIDATION_ERROR", {
      message: errors[0]?.message ?? "Validation failed",
      errors,
      cause: error,
    });
  }

  if (
    typeof error === "object" &&
    error !== null &&
    (error as { type?: unknown }).type === "entity.parse.failed"
  ) {
    return new AppError("INVALID_JSON", { cause: error });
  }

  if (
    typeof error === "object" &&
    error !== null &&
    (error as { type?: unknown }).type === "entity.too.large"
  ) {
    return new AppError("Request payload too large", 413, "INVALID_REQUEST");
  }

  const prismaMapped = mapPrismaError(error);
  if (prismaMapped) return prismaMapped;

  return new AppError("INTERNAL_SERVER_ERROR", { cause: error });
}

export const errorHandlerMiddleware: ErrorRequestHandler = (
  error: unknown,
  req,
  res,
  next,
) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const requestId =
    typeof res.locals.requestId === "string" ? res.locals.requestId : undefined;
  const appError = normalizeError(error);
  const def = getErrorCodeDefinition(appError.code);
  const isServerError = appError.statusCode >= 500;
  const isProd = env.NODE_ENV === "production";

  console.error(
    JSON.stringify({
      level: def.severity,
      requestId,
      method: req.method,
      path: req.originalUrl.split("?")[0],
      statusCode: appError.statusCode,
      errorCode: appError.code,
      message: appError.message,
      ...(isServerError && !isProd && appError.cause instanceof Error
        ? { cause: appError.cause.message }
        : {}),
    }),
  );

  const publicMessage =
    isServerError && isProd ? def.message : appError.message;

  res.status(appError.statusCode).json(
    buildErrorEnvelope(req, {
      statusCode: appError.statusCode,
      message: publicMessage,
      errorCode: appError.code,
      errors: isServerError && isProd ? [] : appError.errors,
      ...(requestId ? { requestId } : {}),
    }),
  );
};
