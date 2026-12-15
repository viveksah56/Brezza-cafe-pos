import { useQuery } from "@tanstack/react-query";
import { BarChart3 } from "lucide-react";
import { useState } from "react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { DocumentActions } from "@/components/shared/documents/document-actions";
import { AppPagination } from "@/components/shared/pagination";
import { PageHeader } from "@/components/shared/saas/page-header";
import { usePagination } from "@/hooks/use-pagination";
import { notify } from "@/lib/notifications/notification";
import { useAuth } from "@/context";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { normalizeClientRole } from "@/lib/rbac";
import {
  fetchInventoryValuationReport,
  fetchProfitabilityReport,
} from "@/features/inventory/api/inventory.api";
import {
  downloadOperationsReport,
  fetchPaymentsReport,
  fetchSalesReport,
  fetchShiftsReport,
} from "../api/reports.api";

export default function ReportsPage() {
  const { user, tenant } = useAuth();
  const role = normalizeClientRole(user?.role);
  const [exporting, setExporting] = useState(false);
  const shiftsPagination = usePagination(10);

  const salesQuery = useQuery({
    queryKey: ["reports", "sales", tenant?.slug],
    queryFn: () => fetchSalesReport(),
  });
  const paymentsQuery = useQuery({
    queryKey: ["reports", "payments", tenant?.slug],
    queryFn: () => fetchPaymentsReport(),
  });
  const shiftsQuery = useQuery({
    queryKey: ["reports", "shifts", tenant?.slug],
    queryFn: () => fetchShiftsReport(),
  });
  const inventoryEnabled = tenant?.capabilities?.features?.inventory ?? false;
  const profitabilityQuery = useQuery({
    queryKey: ["reports", "profitability", tenant?.slug],
    queryFn: () => fetchProfitabilityReport(),
    enabled: inventoryEnabled,
  });
  const valuationQuery = useQuery({
    queryKey: ["reports", "inventory-valuation", tenant?.slug],
    queryFn: () => fetchInventoryValuationReport(),
    enabled: inventoryEnabled,
  });

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(role, tenant?.capabilities)}
      badgeLabel="Reports"
    >
      <div className="space-y-6">
        <PageHeader
          title="Sales, Payment & Shift Reports"
          description="Authoritative paisa ledger aggregates (Asia/Kathmandu operational cutoffs)."
          actions={
            <DocumentActions
              canDownloadPdf
              canDownloadExcel
              canPrint
              isLoading={exporting}
              pdfLabel="Export PDF"
              excelLabel="Export Excel"
              onDownloadPdf={async () => {
                setExporting(true);
                try {
                  await downloadOperationsReport("pdf");
                  notify.success("Downloaded operations PDF report");
                } catch (err) {
                  notify.error(
                    err instanceof Error
                      ? err.message
                      : "Failed to export PDF report",
                  );
                } finally {
                  setExporting(false);
                }
              }}
              onDownloadExcel={async () => {
                setExporting(true);
                try {
                  await downloadOperationsReport("xlsx");
                  notify.success("Downloaded operations Excel report");
                } catch (err) {
                  notify.error(
                    err instanceof Error
                      ? err.message
                      : "Failed to export Excel report",
                  );
                } finally {
                  setExporting(false);
                }
              }}
              onPrint={() => window.print()}
            />
          }
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Gross Sales</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatPaisaToNpr(salesQuery.data?.grossSalesPaisa ?? "0")}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">VAT Collected</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatPaisaToNpr(salesQuery.data?.totalVatPaisa ?? "0")}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Net Payments Collected</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatPaisaToNpr(paymentsQuery.data?.netCollectedPaisa ?? "0")}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Total Refunded</p>
            <p className="mt-1 text-xl font-semibold tabular-nums">
              {formatPaisaToNpr(paymentsQuery.data?.totalRefundedPaisa ?? "0")}
            </p>
          </div>
        </div>

        {inventoryEnabled ? (
          <div className="space-y-3">
            <h2 className="text-title-lg">
              Inventory Valuation &amp; COGS Profitability
              {profitabilityQuery.data?.isProvisional ? (
                <span className="ml-2 text-xs font-normal text-warning-soft-foreground">
                  (Provisional — some orders lack recipe consumption)
                </span>
              ) : null}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Stock Valuation</p>
                <p className="breeze-money mt-1 text-xl font-semibold">
                  {formatPaisaToNpr(valuationQuery.data?.totalValuationPaisa ?? "0")}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Recognized Net Sales</p>
                <p className="breeze-money mt-1 text-xl font-semibold">
                  {formatPaisaToNpr(
                    profitabilityQuery.data?.recognizedNetSalesPaisa ?? "0",
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Total COGS</p>
                <p className="breeze-money mt-1 text-xl font-semibold">
                  {formatPaisaToNpr(profitabilityQuery.data?.totalCogsPaisa ?? "0")}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-4">
                <p className="text-xs text-muted-foreground">Gross Profit</p>
                <p className="breeze-money mt-1 text-xl font-semibold text-success-ink">
                  {formatPaisaToNpr(profitabilityQuery.data?.grossProfitPaisa ?? "0")}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          <div className="min-w-0 rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <BarChart3 className="size-4 text-primary-ink" />
              <h2 className="text-title-lg">By Payment Method</h2>
            </div>
            <div className="space-y-2">
              {(paymentsQuery.data?.byProvider ?? []).map((row) => (
                <div
                  key={row.provider}
                  className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                >
                  <span className="capitalize">{row.provider.replace("_", " ")}</span>
                  <span className="breeze-money font-medium">
                    {formatPaisaToNpr(row.amountPaisa)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="min-w-0 rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 text-title-lg">Recent Shifts</h2>
            <div className="space-y-2">
              {(shiftsQuery.data ?? [])
                .slice(
                  shiftsPagination.pagination.pageIndex *
                    shiftsPagination.pagination.pageSize,
                  (shiftsPagination.pagination.pageIndex + 1) *
                    shiftsPagination.pagination.pageSize,
                )
                .map((s) => (
                  <div
                    key={s.shiftId}
                    className="flex items-center justify-between rounded-lg border border-border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{s.operatorName}</p>
                      <p className="text-xs text-muted-foreground">
                        {s.closedAt ? "Closed" : "Open"} · Float{" "}
                        {formatPaisaToNpr(s.openingFloatPaisa)}
                      </p>
                    </div>
                    <div className="text-right text-xs">
                      <p>
                        Expected:{" "}
                        {s.expectedCashPaisa
                          ? formatPaisaToNpr(s.expectedCashPaisa)
                          : "—"}
                      </p>
                      <p>
                        Counted:{" "}
                        {s.countedCashPaisa
                          ? formatPaisaToNpr(s.countedCashPaisa)
                          : "—"}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
            {(shiftsQuery.data?.length ?? 0) > 0 && (
              <div className="mt-4">
                <AppPagination
                  page={shiftsPagination.pagination.pageIndex + 1}
                  pageSize={shiftsPagination.pagination.pageSize}
                  totalItems={shiftsQuery.data?.length ?? 0}
                  onPageChange={(page) =>
                    shiftsPagination.setPagination((prev) => ({
                      ...prev,
                      pageIndex: Math.max(0, page - 1),
                    }))
                  }
                  onPageSizeChange={(pageSize) =>
                    shiftsPagination.setPagination({ pageIndex: 0, pageSize })
                  }
                  pageSizeOptions={[10, 20, 50]}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
