import { z } from "zod";
import { AppError } from "@/error/app-error.js";
import { prisma } from "@/lib/dbConnect.js";
import type { Prisma } from "../../generated/prisma/client.js";

const uuidSchema = z.string().uuid();

export interface VerifiedTenantContext {
  tenantId: string;
  userId: string;
  assignedOutletId?: string | null;
  role?: string;
  deviceId?: string;
}

export function assertVerifiedTenantContext(
  ctx: VerifiedTenantContext | null | undefined,
): asserts ctx is VerifiedTenantContext {
  if (!ctx) {
    throw new AppError("Missing verified tenant context", 401, "AUTH_INVALID");
  }
  if (!uuidSchema.safeParse(ctx.tenantId).success) {
    throw new AppError("Malformed tenant identifier", 401, "AUTH_INVALID");
  }
  if (!uuidSchema.safeParse(ctx.userId).success) {
    throw new AppError("Malformed user identifier", 401, "AUTH_INVALID");
  }
  if (
    ctx.assignedOutletId &&
    !uuidSchema.safeParse(ctx.assignedOutletId).success
  ) {
    throw new AppError("Malformed outlet identifier", 401, "AUTH_INVALID");
  }
}

function isRetryableTxError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: unknown }).code;
  return code === "40001" || code === "40P01" || code === "P2034";
}

export async function withTenantTx<T>(
  ctx: VerifiedTenantContext,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
  maxAttempts = 2,
): Promise<T> {
  assertVerifiedTenantContext(ctx);

  let attempt = 0;
  while (true) {
    attempt += 1;
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT set_config('app.tenant_id', ${ctx.tenantId}, true)`;
        await tx.$queryRaw`SELECT set_config('app.user_id', ${ctx.userId}, true)`;
        await tx.$queryRaw`SELECT set_config('app.outlet_id', ${ctx.assignedOutletId ?? ""}, true)`;
        await tx.$queryRaw`SELECT set_config('app.role', ${ctx.role ?? ""}, true)`;
        return work(tx);
      });
    } catch (error) {
      if (attempt < maxAttempts && isRetryableTxError(error)) {
        continue;
      }
      throw error;
    }
  }
}

export async function withScopedTenantTx<T>(
  tenantId: string,
  userId: string,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  return withTenantTx({ tenantId, userId }, work);
}
