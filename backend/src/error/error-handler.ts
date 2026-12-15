import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";
import { AppError, isAppError } from "@/error/app-error.js";
import { ERROR_CODES } from "./error-code.js";

interface ErrorBody {
    success: false;
    error: {
        code: string;
        message: string;
        details?: unknown;
        requestId?: string;
    };
}

const isProduction = process.env.NODE_ENV === "production";

const hasType = (error: unknown, type: string): boolean =>
    typeof error === "object" && error !== null && (error as { type?: unknown }).type === type;

const normalize = (error: unknown): AppError => {
    if (isAppError(error)) return error;

    if (error instanceof ZodError) {
        return new AppError("VALIDATION_FAILED", {
            details: error.issues.map((issue) => ({
                path: issue.path.join("."),
                message: issue.message,
            })),
            cause: error,
        });
    }

    if (hasType(error, "entity.parse.failed")) {
        return new AppError("INVALID_JSON", { cause: error });
    }

    return new AppError("INTERNAL_ERROR", { cause: error });
};

export const notFoundHandler: RequestHandler = (req, _res, next) => {
    next(
        new AppError("ROUTE_NOT_FOUND", {
            message: `Route ${req.method} ${req.originalUrl} not found`,
        }),
    );
};

export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }

    const appError = normalize(error);
    const isServerError = appError.status >= 500;

    const requestId =
        typeof res.locals.requestId === "string" ? res.locals.requestId : undefined;

    if (isServerError) {
        console.error({
            ...(requestId ? { requestId } : {}),
            method: req.method,
            url: req.originalUrl,
            error: appError.cause ?? appError,
        });
    }

    const body: ErrorBody = {
        success: false,
        error: {
            code: appError.code,
            message:
                isServerError && isProduction ? ERROR_CODES.INTERNAL_ERROR.message : appError.message,
            ...(requestId ? { requestId } : {}),
            ...(appError.details !== undefined && !(isServerError && isProduction)
                ? { details: appError.details }
                : {}),
        },
    };

    res.status(appError.status).json(body);
};