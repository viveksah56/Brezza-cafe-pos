import { httpClient } from "@/lib/api/http-client";
import type { DashboardDateRange } from "@/features/pos/api/pos.api";

export interface FinanceOverviewData {
  dateRange: DashboardDateRange;
  outlets: Array<{ slug: string; name: string }>;
  cogsAvailable: boolean;
  metrics: {
    grossSalesPaisa: string;
    grossSalesNpr: number;
    discountsPaisa: string;
    discountsNpr: number;
    returnsPaisa: string;
    returnsNpr: number;
    collectedTaxPaisa: string;
    collectedTaxNpr: number;
    netSalesExTaxPaisa: string;
    netSalesExTaxNpr: number;
    cogsPaisa: string;
    cogsNpr: number;
    grossProfitPaisa: string;
    grossProfitNpr: number;
    operatingExpensesPaisa: string;
    operatingExpensesNpr: number;
    estimatedOperatingProfitPaisa: string;
    estimatedOperatingProfitNpr: number;
    cashCollectedPaisa: string;
    cashCollectedNpr: number;
    digitalCollectedPaisa: string;
    digitalCollectedNpr: number;
    customerReceivablesPaisa: string;
    customerReceivablesNpr: number;
  };
  expenseByCategory: Array<{
    categoryName: string;
    amountPaisa: string;
    amountNpr: number;
  }>;
}

export async function fetchFinanceOverview(params?: {
  outletSlug?: string;
  dateRange?: DashboardDateRange;
}): Promise<FinanceOverviewData> {
  const res = await httpClient.get<{
    success: boolean;
    data: FinanceOverviewData;
  }>("/finance/overview", {
    params: {
      ...(params?.outletSlug && params.outletSlug !== "all"
        ? { outletSlug: params.outletSlug }
        : {}),
      ...(params?.dateRange ? { dateRange: params.dateRange } : {}),
    },
  });
  return res.data.data;
}
