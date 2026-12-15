import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { formatPaisaString, parsePaisaString } from "@/modules/pricing/domain/money.js";
import * as pricingService from "@/modules/pricing/services/pricing.service.js";
import { generateSlug } from "@/utils/slug.js";

export async function openShiftV3(
  auth: AuthContext,
  input: {
    outletId?: string;
    registerId?: string;
    openingFloatPaisa: string;
  },
) {
  const openingFloatPaisa = parsePaisaString(input.openingFloatPaisa);
  const scopedOutletId = resolveScopedOutletId(auth, input.outletId ?? null);

  return withTenantTx(auth, async (tx) => {
    const outlet = scopedOutletId
      ? await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId, outletId: scopedOutletId },
        })
      : await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId },
          orderBy: { createdAt: "asc" },
        });
    if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");

    const existingUserShift = await tx.shift.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        closedAt: null,
      },
    });
    if (existingUserShift) {
      throw new AppError("You already have an open shift", 409, "SHIFT_ALREADY_OPEN");
    }

    if (input.registerId) {
      const existingRegShift = await tx.shift.findFirst({
        where: {
          tenantId: auth.tenantId,
          outletId: outlet.outletId,
          registerId: input.registerId,
          closedAt: null,
        },
      });
      if (existingRegShift) {
        throw new AppError(
          "Register already has an active shift",
          409,
          "SHIFT_ALREADY_OPEN",
        );
      }
    }

    const shift = await tx.shift.create({
      data: {
        slug: generateSlug("shf", outlet.name),
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        registerId: input.registerId ?? null,
        openingFloat: Number(openingFloatPaisa / 100n),
        openingFloatPaisa,
      },
    });

    await tx.cashMovement.create({
      data: {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        shiftId: shift.shiftId,
        actorId: auth.userId,
        type: "opening_float",
        amountPaisa: openingFloatPaisa,
        reason: "Shift opening float",
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "shift.opened",
        entity: "Shift",
        entityId: shift.shiftId,
        after: { openingFloatPaisa: formatPaisaString(openingFloatPaisa) },
        severity: "info",
      },
      tx,
    );

    return {
      shiftId: shift.shiftId,
      slug: shift.slug,
      outletId: shift.outletId,
      registerId: shift.registerId,
      openingFloatPaisa: formatPaisaString(shift.openingFloatPaisa),
      openedAt: shift.openedAt.toISOString(),
    };
  });
}

export async function recordCashMovement(
  auth: AuthContext,
  shiftId: string,
  input: {
    type: "cash_in" | "cash_out" | "safe_drop";
    amountPaisa: string;
    reason: string;
    managerPin?: string;
  },
) {
  const amountPaisa = parsePaisaString(input.amountPaisa);
  if (amountPaisa <= 0n) {
    throw new AppError("Cash movement amount must be positive", 422, "VALIDATION_ERROR");
  }

  return withTenantTx(auth, async (tx) => {
    await tx.$queryRaw`
      SELECT shift_id FROM public.shifts
      WHERE tenant_id = ${auth.tenantId}::uuid AND shift_id = ${shiftId}::uuid
      FOR UPDATE
    `;
    const shift = await tx.shift.findFirst({
      where: { tenantId: auth.tenantId, shiftId },
    });
    if (!shift) throw new AppError("Shift not found", 404, "SHIFT_NOT_FOUND");
    resolveScopedOutletId(auth, shift.outletId);
    if (shift.closedAt) {
      throw new AppError("Cannot record movement on closed shift", 409, "SHIFT_CLOSED");
    }

    let approvedById: string | null = null;
    if (input.managerPin) {
      approvedById = await pricingService.verifyManagerPinForDiscount(
        tx,
        auth.tenantId,
        shift.outletId,
        input.managerPin,
      );
    }

    const movement = await tx.cashMovement.create({
      data: {
        tenantId: auth.tenantId,
        outletId: shift.outletId,
        shiftId: shift.shiftId,
        actorId: auth.userId,
        approvedById,
        type: input.type,
        amountPaisa,
        reason: input.reason,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: shift.outletId,
        userId: auth.userId,
        role: auth.role,
        ...(approvedById ? { approvedBy: approvedById } : {}),
        action: `shift.${input.type}`,
        entity: "CashMovement",
        entityId: movement.movementId,
        after: { amountPaisa: formatPaisaString(amountPaisa) },
        reason: input.reason,
        severity: "notice",
      },
      tx,
    );

    return {
      movementId: movement.movementId,
      shiftId: movement.shiftId,
      type: movement.type,
      amountPaisa: formatPaisaString(movement.amountPaisa),
      reason: movement.reason,
      createdAt: movement.createdAt.toISOString(),
    };
  });
}

async function computeShiftSummaryInTx(
  tx: Parameters<Parameters<typeof withTenantTx>[1]>[0],
  tenantId: string,
  shift: {
    shiftId: string;
    outletId: string;
    openingFloatPaisa: bigint;
    countedCashPaisa: bigint | null;
    expectedCashPaisa: bigint | null;
    variancePaisa: bigint | null;
    openedAt: Date;
    closedAt: Date | null;
  },
) {
  const movements = await tx.cashMovement.findMany({
    where: { tenantId, shiftId: shift.shiftId },
    orderBy: { createdAt: "asc" },
  });

  let cashSalesPaisa = 0n;
  let cashRefundsPaisa = 0n;
  let cashInPaisa = 0n;
  let cashOutPaisa = 0n;
  let safeDropsPaisa = 0n;

  for (const m of movements) {
    if (m.type === "cash_sale") cashSalesPaisa += m.amountPaisa;
    else if (m.type === "cash_refund") cashRefundsPaisa += m.amountPaisa;
    else if (m.type === "cash_in") cashInPaisa += m.amountPaisa;
    else if (m.type === "cash_out") cashOutPaisa += m.amountPaisa;
    else if (m.type === "safe_drop") safeDropsPaisa += m.amountPaisa;
  }

  const expectedCashPaisa =
    shift.openingFloatPaisa +
    cashSalesPaisa -
    cashRefundsPaisa +
    cashInPaisa -
    cashOutPaisa -
    safeDropsPaisa;

  const digitalPayments = await tx.payment.groupBy({
    by: ["provider"],
    where: {
      tenantId,
      shiftId: shift.shiftId,
      provider: { not: "cash" },
    },
    _sum: { amountPaisa: true },
  });

  return {
    shiftId: shift.shiftId,
    outletId: shift.outletId,
    openedAt: shift.openedAt.toISOString(),
    closedAt: shift.closedAt ? shift.closedAt.toISOString() : null,
    openingFloatPaisa: formatPaisaString(shift.openingFloatPaisa),
    cashSalesPaisa: formatPaisaString(cashSalesPaisa),
    cashRefundsPaisa: formatPaisaString(cashRefundsPaisa),
    cashInPaisa: formatPaisaString(cashInPaisa),
    cashOutPaisa: formatPaisaString(cashOutPaisa),
    safeDropsPaisa: formatPaisaString(safeDropsPaisa),
    expectedCashPaisa: formatPaisaString(
      shift.expectedCashPaisa ?? expectedCashPaisa,
    ),
    countedCashPaisa:
      shift.countedCashPaisa !== null
        ? formatPaisaString(shift.countedCashPaisa)
        : null,
    variancePaisa:
      shift.variancePaisa !== null ? shift.variancePaisa.toString() : null,
    digitalBreakdown: digitalPayments.map((d) => ({
      provider: d.provider,
      amountPaisa: formatPaisaString(d._sum.amountPaisa ?? 0n),
    })),
  };
}

export async function getShiftSummary(auth: AuthContext, shiftId: string) {
  return withTenantTx(auth, async (tx) => {
    const shift = await tx.shift.findFirst({
      where: { tenantId: auth.tenantId, shiftId },
    });
    if (!shift) throw new AppError("Shift not found", 404, "SHIFT_NOT_FOUND");
    resolveScopedOutletId(auth, shift.outletId);
    return computeShiftSummaryInTx(tx, auth.tenantId, shift);
  });
}

export async function closeShiftV3(
  auth: AuthContext,
  shiftId: string,
  input: { countedCashPaisa: string; managerPin?: string },
) {
  const countedCashPaisa = parsePaisaString(input.countedCashPaisa);

  return withTenantTx(auth, async (tx) => {
    await tx.$queryRaw`
      SELECT shift_id FROM public.shifts
      WHERE tenant_id = ${auth.tenantId}::uuid AND shift_id = ${shiftId}::uuid
      FOR UPDATE
    `;
    const shift = await tx.shift.findFirst({
      where: { tenantId: auth.tenantId, shiftId },
    });
    if (!shift) throw new AppError("Shift not found", 404, "SHIFT_NOT_FOUND");
    resolveScopedOutletId(auth, shift.outletId);
    if (shift.closedAt) {
      throw new AppError("Shift is already closed", 409, "SHIFT_CLOSED");
    }

    const summary = await computeShiftSummaryInTx(tx, auth.tenantId, shift);
    const expectedCashPaisa = BigInt(summary.expectedCashPaisa);
    const variancePaisa = countedCashPaisa - expectedCashPaisa;

    let approvedById: string | null = null;
    if (variancePaisa !== 0n && input.managerPin) {
      approvedById = await pricingService.verifyManagerPinForDiscount(
        tx,
        auth.tenantId,
        shift.outletId,
        input.managerPin,
      );
    }

    const closed = await tx.shift.update({
      where: { shiftId: shift.shiftId },
      data: {
        countedCash: Number(countedCashPaisa / 100n),
        expectedCash: Number(expectedCashPaisa / 100n),
        countedCashPaisa,
        expectedCashPaisa,
        variancePaisa,
        approvedById,
        closedAt: new Date(),
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: shift.outletId,
        userId: auth.userId,
        role: auth.role,
        ...(approvedById ? { approvedBy: approvedById } : {}),
        action: "shift.closed",
        entity: "Shift",
        entityId: closed.shiftId,
        after: {
          expectedCashPaisa: formatPaisaString(expectedCashPaisa),
          countedCashPaisa: formatPaisaString(countedCashPaisa),
          variancePaisa: variancePaisa.toString(),
        },
        severity: variancePaisa === 0n ? "info" : "warning",
      },
      tx,
    );

    return computeShiftSummaryInTx(tx, auth.tenantId, closed);
  });
}
