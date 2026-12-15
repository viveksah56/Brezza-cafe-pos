import { AppError } from "@/error/app-error.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { LoyaltyEntryType, LoyaltyReservationStatus } from "../enums/loyalty.enum.js";

export async function getActiveProgram(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    let prog = await tx.loyaltyProgramVersion.findFirst({
      where: { tenantId: auth.tenantId, isActive: true },
      orderBy: { version: "desc" },
    });
    if (!prog) {
      prog = await tx.loyaltyProgramVersion.create({
        data: {
          tenantId: auth.tenantId,
          version: 1,
          isActive: true,
        },
      });
    }
    return {
      programVersionId: prog.programVersionId,
      version: prog.version,
      earnRatePointsPer100: prog.earnRatePointsPer100,
      minSpendPaisa: prog.minSpendPaisa.toString(),
      pointValuePaisa: prog.pointValuePaisa.toString(),
      minRedeemPoints: prog.minRedeemPoints.toString(),
      maxRedeemPct: prog.maxRedeemPct,
      expiryDays: prog.expiryDays,
    };
  });
}

export async function updateProgram(
  auth: AuthContext,
  input: {
    earnRatePointsPer100: number;
    minSpendPaisa: string;
    pointValuePaisa: string;
    minRedeemPoints: number;
    maxRedeemPct: number;
    expiryDays: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const latest = await tx.loyaltyProgramVersion.findFirst({
      where: { tenantId: auth.tenantId },
      orderBy: { version: "desc" },
    });
    const nextVersion = (latest?.version ?? 0) + 1;
    await tx.loyaltyProgramVersion.updateMany({
      where: { tenantId: auth.tenantId, isActive: true },
      data: { isActive: false },
    });

    const created = await tx.loyaltyProgramVersion.create({
      data: {
        tenantId: auth.tenantId,
        version: nextVersion,
        isActive: true,
        earnRatePointsPer100: input.earnRatePointsPer100,
        minSpendPaisa: BigInt(input.minSpendPaisa),
        pointValuePaisa: BigInt(input.pointValuePaisa),
        minRedeemPoints: BigInt(input.minRedeemPoints),
        maxRedeemPct: input.maxRedeemPct,
        expiryDays: input.expiryDays,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "loyalty.program_updated",
        entity: "loyalty_program_version",
        entityId: created.programVersionId,
        after: { version: created.version, earnRatePointsPer100: created.earnRatePointsPer100 },
        severity: "info",
      },
      tx,
    );

    return {
      programVersionId: created.programVersionId,
      version: created.version,
      earnRatePointsPer100: created.earnRatePointsPer100,
      minSpendPaisa: created.minSpendPaisa.toString(),
      pointValuePaisa: created.pointValuePaisa.toString(),
      minRedeemPoints: created.minRedeemPoints.toString(),
      maxRedeemPct: created.maxRedeemPct,
      expiryDays: created.expiryDays,
    };
  });
}

export async function awardLoyaltyPoints(
  auth: AuthContext,
  customerId: string,
  input: {
    eligibleSpendPaisa: string;
    operationKey: string;
    sourceRef?: string | undefined;
  },
) {
  const spend = BigInt(input.eligibleSpendPaisa);
  if (spend <= 0n) {
    throw new AppError("Eligible spend must be positive", 400, "INVALID_AMOUNT");
  }

  return withTenantTx(auth, async (tx) => {
    const existing = await tx.loyaltyLedgerEntry.findUnique({
      where: {
        tenantId_operationKey: {
          tenantId: auth.tenantId,
          operationKey: input.operationKey,
        },
      },
    });
    if (existing) {
      const acct = await tx.loyaltyAccount.findUnique({
        where: { loyaltyAccountId: existing.loyaltyAccountId },
      });
      return {
        entryId: existing.entryId,
        duplicate: true,
        pointsAwarded: existing.points.toString(),
        availablePoints: (acct?.availablePoints ?? 0n).toString(),
      };
    }

    const prog = await tx.loyaltyProgramVersion.findFirst({
      where: { tenantId: auth.tenantId, isActive: true },
      orderBy: { version: "desc" },
    });
    const earnRate = BigInt(prog?.earnRatePointsPer100 ?? 10);
    const minSpend = prog?.minSpendPaisa ?? 10000n;
    if (spend < minSpend) {
      return {
        entryId: null,
        duplicate: false,
        pointsAwarded: "0",
        availablePoints: "0",
      };
    }

    // Deterministic integer points: floor((spendPaisa / 10000) * earnRate)
    const points = (spend * earnRate) / 10000n;
    if (points <= 0n) {
      return {
        entryId: null,
        duplicate: false,
        pointsAwarded: "0",
        availablePoints: "0",
      };
    }

    const acct = await tx.loyaltyAccount.upsert({
      where: { customerId },
      create: {
        tenantId: auth.tenantId,
        customerId,
        availablePoints: points,
        lifetimeEarned: points,
      },
      update: {
        availablePoints: { increment: points },
        lifetimeEarned: { increment: points },
        version: { increment: 1 },
      },
    });

    const entry = await tx.loyaltyLedgerEntry.create({
      data: {
        tenantId: auth.tenantId,
        loyaltyAccountId: acct.loyaltyAccountId,
        entryType: LoyaltyEntryType.earned,
        points,
        sourceRef: input.sourceRef ?? null,
        operationKey: input.operationKey,
        programVersion: prog?.version ?? 1,
        actorUserId: auth.userId,
      },
    });

    return {
      entryId: entry.entryId,
      duplicate: false,
      pointsAwarded: points.toString(),
      availablePoints: acct.availablePoints.toString(),
    };
  });
}

export async function redeemLoyaltyPoints(
  auth: AuthContext,
  customerId: string,
  input: { points: number; orderRef: string; operationKey: string },
) {
  const pts = BigInt(input.points);
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.loyaltyLedgerEntry.findUnique({
      where: {
        tenantId_operationKey: {
          tenantId: auth.tenantId,
          operationKey: input.operationKey,
        },
      },
    });
    if (existing) {
      const acct = await tx.loyaltyAccount.findUnique({
        where: { loyaltyAccountId: existing.loyaltyAccountId },
      });
      return {
        entryId: existing.entryId,
        duplicate: true,
        availablePoints: (acct?.availablePoints ?? 0n).toString(),
      };
    }

    const acct = await tx.loyaltyAccount.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!acct) throw new AppError("Loyalty account not found", 404, "LOYALTY_ACCOUNT_NOT_FOUND");

    // Atomic conditional balance debit preventing concurrent overspend
    const updatedCount = await tx.$executeRaw`
      UPDATE public.loyalty_accounts
      SET available_points = available_points - ${pts},
          version = version + 1,
          updated_at = NOW()
      WHERE loyalty_account_id = ${acct.loyaltyAccountId}::uuid
        AND tenant_id = ${auth.tenantId}::uuid
        AND available_points >= ${pts}
    `;
    if (updatedCount === 0) {
      throw new AppError("Insufficient loyalty points", 409, "INSUFFICIENT_LOYALTY_POINTS");
    }

    await tx.loyaltyReservation.create({
      data: {
        tenantId: auth.tenantId,
        loyaltyAccountId: acct.loyaltyAccountId,
        orderRef: input.orderRef,
        points: pts,
        status: LoyaltyReservationStatus.committed,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    });

    const entry = await tx.loyaltyLedgerEntry.create({
      data: {
        tenantId: auth.tenantId,
        loyaltyAccountId: acct.loyaltyAccountId,
        entryType: LoyaltyEntryType.redeemed,
        points: pts,
        sourceRef: input.orderRef,
        operationKey: input.operationKey,
        actorUserId: auth.userId,
      },
    });

    const refreshed = await tx.loyaltyAccount.findUniqueOrThrow({
      where: { loyaltyAccountId: acct.loyaltyAccountId },
    });

    return {
      entryId: entry.entryId,
      duplicate: false,
      availablePoints: refreshed.availablePoints.toString(),
    };
  });
}

export async function reverseLoyaltyPoints(
  auth: AuthContext,
  customerId: string,
  input: {
    points: number;
    operationKey: string;
    sourceRef?: string | undefined;
    reason: string;
  },
) {
  const pts = BigInt(input.points);
  return withTenantTx(auth, async (tx) => {
    const acct = await tx.loyaltyAccount.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!acct) throw new AppError("Loyalty account not found", 404, "LOYALTY_ACCOUNT_NOT_FOUND");

    const updated = await tx.loyaltyAccount.update({
      where: { loyaltyAccountId: acct.loyaltyAccountId },
      data: {
        availablePoints: acct.availablePoints - pts,
        version: { increment: 1 },
      },
    });

    const entry = await tx.loyaltyLedgerEntry.create({
      data: {
        tenantId: auth.tenantId,
        loyaltyAccountId: acct.loyaltyAccountId,
        entryType: LoyaltyEntryType.reversed,
        points: pts,
        sourceRef: input.sourceRef ?? null,
        operationKey: input.operationKey,
        reason: input.reason,
        actorUserId: auth.userId,
      },
    });

    return {
      entryId: entry.entryId,
      availablePoints: updated.availablePoints.toString(),
    };
  });
}

export async function adjustLoyaltyPoints(
  auth: AuthContext,
  customerId: string,
  input: { pointsDelta: number; operationKey: string; reason: string },
) {
  const delta = BigInt(input.pointsDelta);
  return withTenantTx(auth, async (tx) => {
    const acct = await tx.loyaltyAccount.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!acct) throw new AppError("Loyalty account not found", 404, "LOYALTY_ACCOUNT_NOT_FOUND");

    const updated = await tx.loyaltyAccount.update({
      where: { loyaltyAccountId: acct.loyaltyAccountId },
      data: {
        availablePoints: acct.availablePoints + delta,
        version: { increment: 1 },
      },
    });

    const entry = await tx.loyaltyLedgerEntry.create({
      data: {
        tenantId: auth.tenantId,
        loyaltyAccountId: acct.loyaltyAccountId,
        entryType: LoyaltyEntryType.adjusted,
        points: delta < 0n ? -delta : delta,
        operationKey: input.operationKey,
        reason: input.reason,
        actorUserId: auth.userId,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "loyalty.points_adjusted",
        entity: "loyalty_ledger_entry",
        entityId: entry.entryId,
        after: { delta: delta.toString(), availablePoints: updated.availablePoints.toString() },
        reason: input.reason,
        severity: "notice",
      },
      tx,
    );

    return {
      entryId: entry.entryId,
      availablePoints: updated.availablePoints.toString(),
    };
  });
}
