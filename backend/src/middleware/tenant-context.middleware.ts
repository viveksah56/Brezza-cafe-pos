import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "@/error/app-error.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";

const uuidSchema = z.string().uuid();

export interface VerifiedRequestTenantContext {
  tenantId: string;
  userId: string;
  outletId: string | null;
}

/**
 * Verifies tenant context strictly from authenticated server-side membership
 * (`res.locals.auth`), rejecting any spoofed or conflicting `x-tenant-id` header.
 */
export function requireVerifiedTenantContext(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const auth = res.locals.auth as AuthContext | undefined;
  if (!auth || !uuidSchema.safeParse(auth.tenantId).success) {
    return next(
      new AppError("Verified tenant authentication required", 401, "AUTH_INVALID"),
    );
  }

  const spoofedTenantHeader = req.header("x-tenant-id");
  if (spoofedTenantHeader && spoofedTenantHeader !== auth.tenantId) {
    return next(
      new AppError(
        "Conflicting tenant selector rejected",
        403,
        "FORBIDDEN_TENANT_SCOPE",
      ),
    );
  }

  const context: VerifiedRequestTenantContext = {
    tenantId: auth.tenantId,
    userId: auth.userId,
    outletId: auth.assignedOutletId,
  };

  res.locals.tenantContext = context;
  return next();
}
