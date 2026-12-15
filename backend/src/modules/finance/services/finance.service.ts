import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";

function resolveFinanceWindow(dateRange?: string): {
  rangeKey: "today" | "yesterday" | "7d" | "30d";
  gte: Date;
  lt?: Date;
} {
  const KTM_OFFSET_MS = 345 * 60 * 1000;
  const nowKtm = new Date(Date.now() + KTM_OFFSET_MS);
  const startOfTodayKtmUtc = new Date(
    Date.UTC(
      nowKtm.getUTCFullYear(),
      nowKtm.getUTCMonth(),
      nowKtm.getUTCDate(),
      0,
      0,
      0,
      0,
    ) - KTM_OFFSET_MS,
  );

  switch (dateRange) {
    case "yesterday": {
      const yesterdayStart = new Date(
        startOfTodayKtmUtc.getTime() - 24 * 60 * 60 * 1000,
      );
      return { rangeKey: "yesterday", gte: yesterdayStart, lt: startOfTodayKtmUtc };
    }
    case "7d":
      return {
        rangeKey: "7d",
        gte: new Date(startOfTodayKtmUtc.getTime() - 6 * 24 * 60 * 60 * 1000),
      };
    case "30d":
      return {
        rangeKey: "30d",
        gte: new Date(startOfTodayKtmUtc.getTime() - 29 * 24 * 60 * 60 * 1000),
      };
    case "today":
    default:
      return { rangeKey: "today", gte: startOfTodayKtmUtc };
  }
}

export async function getFinanceOverview(
  auth: AuthContext,
  params: { outletSlug?: string; dateRange?: string },
) {
  return withTenantTx(auth, async (tx) => {
    let requestedOutletId: string | null = null;
    if (params.outletSlug && params.outletSlug !== "all") {
      const outlet = await tx.outlet.findFirst({
        where: { tenantId: auth.tenantId, slug: params.outletSlug },
        select: { outletId: true },
      });
      if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
      requestedOutletId = outlet.outletId;
    }

    const scopedOutletId = resolveScopedOutletId(auth, requestedOutletId);
    const window = resolveFinanceWindow(params.dateRange);
    const dateFilter = window.lt
      ? { gte: window.gte, lt: window.lt }
      : { gte: window.gte };

    const [orders, expenses, consumptions, creditAgg, outlets] = await Promise.all([
      tx.cafeOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
          createdAt: dateFilter,
        },
        select: {
          status: true,
          paymentMethod: true,
          subtotalPaisa: true,
          discountPaisa: true,
          vatPaisa: true,
          totalPaisa: true,
          totalNpr: true,
          vatNpr: true,
          discountNpr: true,
          subtotalNpr: true,
        },
      }),
      tx.expense.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
          status: { in: ["approved", "paid"] },
          expenseDate: dateFilter,
        },
        select: {
          amountPaisa: true,
          status: true,
          category: { select: { categoryId: true, name: true } },
        },
      }),
      tx.stockMovement.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
          movementType: "consumption",
          postedAt: dateFilter,
        },
        select: { valueDeltaPaisa: true },
      }),
      tx.customerCreditAccount.aggregate({
        where: { tenantId: auth.tenantId },
        _sum: { outstandingPaisa: true },
      }),
      tx.outlet.findMany({
        where: { tenantId: auth.tenantId },
        select: { slug: true, name: true },
      }),
    ]);

    let grossSalesPaisa = 0n;
    let discountsPaisa = 0n;
    let returnsPaisa = 0n;
    let collectedTaxPaisa = 0n;
    let cashCollectedPaisa = 0n;
    let digitalCollectedPaisa = 0n;

    for (const o of orders) {
      const total = o.totalPaisa > 0n ? o.totalPaisa : BigInt(o.totalNpr * 100);
      const vat = o.vatPaisa > 0n ? o.vatPaisa : BigInt(o.vatNpr * 100);
      const disc = o.discountPaisa > 0n ? o.discountPaisa : BigInt(o.discountNpr * 100);
      const sub = o.subtotalPaisa > 0n ? o.subtotalPaisa : BigInt(o.subtotalNpr * 100);

      if (o.status === "paid") {
        grossSalesPaisa += sub;
        discountsPaisa += disc;
        collectedTaxPaisa += vat;
        if (o.paymentMethod === "cash") {
          cashCollectedPaisa += total;
        } else if (o.paymentMethod) {
          digitalCollectedPaisa += total;
        }
      } else if (o.status === "refunded") {
        returnsPaisa += total;
      }
    }

    const netSalesExTaxPaisa = grossSalesPaisa - discountsPaisa - returnsPaisa;
    const cogsAvailable = consumptions.length > 0;
    const cogsPaisa = consumptions.reduce(
      (sum, m) => sum + (m.valueDeltaPaisa < 0n ? -m.valueDeltaPaisa : m.valueDeltaPaisa),
      0n,
    );
    const grossProfitPaisa = netSalesExTaxPaisa - cogsPaisa;

    const categoryMap = new Map<string, bigint>();
    let operatingExpensesPaisa = 0n;
    for (const e of expenses) {
      operatingExpensesPaisa += e.amountPaisa;
      const name = e.category?.name ?? "General";
      categoryMap.set(name, (categoryMap.get(name) ?? 0n) + e.amountPaisa);
    }

    const estimatedOperatingProfitPaisa = grossProfitPaisa - operatingExpensesPaisa;
    const customerReceivablesPaisa = creditAgg._sum.outstandingPaisa ?? 0n;

    const toNum = (p: bigint) => Math.round(Number(p) / 100);

    return {
      dateRange: window.rangeKey,
      outlets,
      cogsAvailable,
      metrics: {
        grossSalesPaisa: grossSalesPaisa.toString(),
        grossSalesNpr: toNum(grossSalesPaisa),
        discountsPaisa: discountsPaisa.toString(),
        discountsNpr: toNum(discountsPaisa),
        returnsPaisa: returnsPaisa.toString(),
        returnsNpr: toNum(returnsPaisa),
        collectedTaxPaisa: collectedTaxPaisa.toString(),
        collectedTaxNpr: toNum(collectedTaxPaisa),
        netSalesExTaxPaisa: netSalesExTaxPaisa.toString(),
        netSalesExTaxNpr: toNum(netSalesExTaxPaisa),
        cogsPaisa: cogsPaisa.toString(),
        cogsNpr: toNum(cogsPaisa),
        grossProfitPaisa: grossProfitPaisa.toString(),
        grossProfitNpr: toNum(grossProfitPaisa),
        operatingExpensesPaisa: operatingExpensesPaisa.toString(),
        operatingExpensesNpr: toNum(operatingExpensesPaisa),
        estimatedOperatingProfitPaisa: estimatedOperatingProfitPaisa.toString(),
        estimatedOperatingProfitNpr: toNum(estimatedOperatingProfitPaisa),
        cashCollectedPaisa: cashCollectedPaisa.toString(),
        cashCollectedNpr: toNum(cashCollectedPaisa),
        digitalCollectedPaisa: digitalCollectedPaisa.toString(),
        digitalCollectedNpr: toNum(digitalCollectedPaisa),
        customerReceivablesPaisa: customerReceivablesPaisa.toString(),
        customerReceivablesNpr: toNum(customerReceivablesPaisa),
      },
      expenseByCategory: Array.from(categoryMap.entries())
        .map(([categoryName, paisa]) => ({
          categoryName,
          amountPaisa: paisa.toString(),
          amountNpr: toNum(paisa),
        }))
        .sort((a, b) => b.amountNpr - a.amountNpr),
    };
  });
}
