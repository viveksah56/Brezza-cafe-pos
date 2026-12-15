import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";
import { type ApiFieldError, AppError } from "@/error/app-error.js";

interface RequestSchemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

function toFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>,
  fallbackField: string,
): ApiFieldError[] {
  return issues.map((issue) => ({
    field: issue.path.map(String).join(".") || fallbackField,
    message: issue.message,
  }));
}

export function validateRequest(schemas: RequestSchemas) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        const errors = toFieldErrors(parsed.error.issues, "params");
        return next(
          new AppError("VALIDATION_ERROR", {
            message: errors[0]?.message ?? "Invalid route parameters",
            errors,
          }),
        );
      }
      res.locals.validatedParams = parsed.data;
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        const errors = toFieldErrors(parsed.error.issues, "query");
        return next(
          new AppError("VALIDATION_ERROR", {
            message: errors[0]?.message ?? "Invalid query parameters",
            errors,
          }),
        );
      }
      res.locals.validatedQuery = parsed.data;
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        const errors = toFieldErrors(parsed.error.issues, "body");
        return next(
          new AppError("VALIDATION_ERROR", {
            message: errors[0]?.message ?? "Invalid request body",
            errors,
          }),
        );
      }
      res.locals.validatedBody = parsed.data;
    }

    return next();
  };
}
