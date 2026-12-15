import crypto from "node:crypto";
import { AppError } from "@/error/app-error.js";
import type { Prisma } from "../../../../generated/prisma/client.js";

const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value !== null && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(obj).sort()) {
      if (obj[key] !== undefined) {
        sorted[key] = canonicalize(obj[key]);
      }
    }
    return sorted;
  }
  return value;
}

export function hashCanonicalRequest(payload: unknown): string {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(canonicalize(payload)))
    .digest("hex");
}

export async function checkIdempotency(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    outletId: string;
    actorId: string;
    operation: string;
    idempotencyKey: string;
    requestHash: string;
  },
): Promise<{ hit: true; status: number; body: unknown } | { hit: false }> {
  const existing = await tx.idempotencyRecord.findUnique({
    where: {
      tenantId_outletId_actorId_operation_idempotencyKey: {
        tenantId: params.tenantId,
        outletId: params.outletId,
        actorId: params.actorId,
        operation: params.operation,
        idempotencyKey: params.idempotencyKey,
      },
    },
  });

  if (!existing) {
    return { hit: false };
  }

  if (existing.expiresAt <= new Date()) {
    await tx.idempotencyRecord.delete({
      where: { idempotencyId: existing.idempotencyId },
    });
    return { hit: false };
  }

  if (existing.requestHash !== params.requestHash) {
    throw new AppError(
      "Idempotency key reused with a different request payload",
      409,
      "IDEMPOTENCY_CONFLICT",
    );
  }

  return {
    hit: true,
    status: existing.responseStatus,
    body: existing.responseBody,
  };
}

export async function storeIdempotencyRecord(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    outletId: string;
    actorId: string;
    operation: string;
    idempotencyKey: string;
    requestHash: string;
    responseStatus: number;
    responseBody: Prisma.InputJsonValue;
    resourceId?: string;
  },
): Promise<void> {
  await tx.idempotencyRecord.create({
    data: {
      tenantId: params.tenantId,
      outletId: params.outletId,
      actorId: params.actorId,
      operation: params.operation,
      idempotencyKey: params.idempotencyKey,
      requestHash: params.requestHash,
      responseStatus: params.responseStatus,
      responseBody: params.responseBody,
      resourceId: params.resourceId ?? null,
      expiresAt: new Date(Date.now() + IDEMPOTENCY_TTL_MS),
    },
  });
}
