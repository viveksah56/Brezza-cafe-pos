import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import { formatPaisaString } from "@/modules/pricing/domain/money.js";

/**
 * Formula-injection-safe CSV cell escaping for spreadsheet exports.
 */
export function sanitizeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export async function getSalesReport(auth: AuthContext, outletId?: string) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, outletId ?? null);
    const orders = await tx.cafeOrder.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
        lifecycleStatus: { in: ["confirmed", "completed"] },
      },
      select: {
        orderId: true,
        subtotalPaisa: true,
        discountPaisa: true,
        serviceChargePaisa: true,
        vatPaisa: true,
        totalPaisa: true,
        paymentStatus: true,
      },
    });

    let grossSalesPaisa = 0n;
    let totalDiscountPaisa = 0n;
    let totalServiceChargePaisa = 0n;
    let totalVatPaisa = 0n;
    let settledOrderCount = 0;

    for (const o of orders) {
      grossSalesPaisa += o.totalPaisa;
      totalDiscountPaisa += o.discountPaisa;
      totalServiceChargePaisa += o.serviceChargePaisa;
      totalVatPaisa += o.vatPaisa;
      if (o.paymentStatus === "paid") settledOrderCount += 1;
    }

    return {
      orderCount: orders.length,
      settledOrderCount,
      grossSalesPaisa: formatPaisaString(grossSalesPaisa),
      totalDiscountPaisa: formatPaisaString(totalDiscountPaisa),
      totalServiceChargePaisa: formatPaisaString(totalServiceChargePaisa),
      totalVatPaisa: formatPaisaString(totalVatPaisa),
    };
  });
}

export async function getPaymentsReport(auth: AuthContext, outletId?: string) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, outletId ?? null);
    const [payments, refunds] = await Promise.all([
      tx.payment.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
        },
        select: { provider: true, amountPaisa: true },
      }),
      tx.refund.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
          status: "succeeded",
        },
        select: { amountPaisa: true },
      }),
    ]);

    const byProvider = new Map<string, bigint>();
    let totalCollectedPaisa = 0n;
    for (const p of payments) {
      totalCollectedPaisa += p.amountPaisa;
      byProvider.set(p.provider, (byProvider.get(p.provider) ?? 0n) + p.amountPaisa);
    }

    let totalRefundedPaisa = 0n;
    for (const r of refunds) {
      totalRefundedPaisa += r.amountPaisa;
    }

    return {
      totalCollectedPaisa: formatPaisaString(totalCollectedPaisa),
      totalRefundedPaisa: formatPaisaString(totalRefundedPaisa),
      netCollectedPaisa: formatPaisaString(totalCollectedPaisa - totalRefundedPaisa),
      byProvider: Array.from(byProvider.entries()).map(([provider, amount]) => ({
        provider,
        amountPaisa: formatPaisaString(amount),
      })),
    };
  });
}

export async function getShiftsReport(auth: AuthContext, outletId?: string) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, outletId ?? null);
    const shifts = await tx.shift.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      },
      include: { user: { select: { name: true, role: true } } },
      orderBy: { openedAt: "desc" },
      take: 50,
    });

    return shifts.map((s) => ({
      shiftId: s.shiftId,
      slug: s.slug,
      operatorName: s.user.name,
      openingFloatPaisa: formatPaisaString(s.openingFloatPaisa),
      expectedCashPaisa:
        s.expectedCashPaisa !== null ? formatPaisaString(s.expectedCashPaisa) : null,
      countedCashPaisa:
        s.countedCashPaisa !== null ? formatPaisaString(s.countedCashPaisa) : null,
      variancePaisa: s.variancePaisa !== null ? s.variancePaisa.toString() : null,
      openedAt: s.openedAt.toISOString(),
      closedAt: s.closedAt ? s.closedAt.toISOString() : null,
    }));
  });
}
