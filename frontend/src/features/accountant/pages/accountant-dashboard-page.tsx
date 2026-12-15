import { useQuery } from "@tanstack/react-query";
import {
  Banknote,
  Calendar,
  CreditCard,
  Download,
  FileSpreadsheet,
  Info,
  PackageCheck,
  Receipt,
  Scale,
  ShieldCheck,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { DocumentActions } from "@/components/shared/documents/document-actions";
import { SelectField } from "@/components/shared/form/select-field";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { AppSheet } from "@/components/shared/sheet";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import { fetchFinanceOverview } from "@/features/finance/api/finance.api";
import {
  downloadInventoryWorkbookXlsx,
  fetchInventoryValuationReport,
  fetchProfitabilityReport,
} from "@/features/inventory/api/inventory.api";
import type { DashboardDateRange } from "@/features/pos/api/pos.api";
import {
  downloadOperationsReport,
  fetchPaymentsReport,
  fetchShiftsReport,
  type ShiftReportRow,
} from "@/features/reports/api/reports.api";
import { usePagination } from "@/hooks/use-pagination";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";

const DATE_RANGE_OPTIONS: Array<{ value: DashboardDateRange; label: string }> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

export default function AccountantDashboardPage() {
  const { user, tenant } = useAuth();
  const [dateRange, setDateRange] = useState<DashboardDateRange>("30d");
  const [outletSlug, setOutletSlug] = useState("all");
  const [exporting, setExporting] = useState(false);
  const [selectedShift, setSelectedShift] = useState<ShiftReportRow | null>(null);
  const shiftPagination = usePagination(10);
  const valPagination = usePagination(15);

  const inventoryEnabled = tenant?.capabilities?.features?.inventory ?? false;

  const financeQuery = useQuery({
    queryKey: ["accountant", "finance-overview", tenant?.slug, outletSlug, dateRange],
    queryFn: () => fetchFinanceOverview({ outletSlug, dateRange }),
  });

  const paymentsQuery = useQuery({
    queryKey: ["accountant", "payments", tenant?.slug],
    queryFn: () => fetchPaymentsReport(),
  });

  const shiftsQuery = useQuery({
    queryKey: ["accountant", "shifts", tenant?.slug],
    queryFn: () => fetchShiftsReport(),
  });

  const profitabilityQuery = useQuery({
    queryKey: ["accountant", "profitability", tenant?.slug],
    queryFn: () => fetchProfitabilityReport(),
    enabled: inventoryEnabled,
  });

  const valuationQuery = useQuery({
    queryKey: ["accountant", "valuation", tenant?.slug],
    queryFn: () => fetchInventoryValuationReport(),
    enabled: inventoryEnabled,
  });

  const m = financeQuery.data?.metrics;
  const outlets = financeQuery.data?.outlets ?? [];
  const shifts = useMemo(() => shiftsQuery.data ?? [], [shiftsQuery.data]);
  const valuationItems = useMemo(
    () => valuationQuery.data?.items ?? [],
    [valuationQuery.data],
  );

  const shiftColumns = useMemo<ColumnDef<ShiftReportRow>[]>(
    () => [
      {
        accessorKey: "operatorName",
        header: "Cashier / Operator",
        cell: ({ row }) => (
          <span className="font-medium text-foreground">
            {row.original.operatorName}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.closedAt ? "active" : "warning"}
            label={row.original.closedAt ? "Closed" : "Open"}
          />
        ),
      },
      {
        id: "float",
        header: "Opening Float",
        cell: ({ row }) => (
          <span className="breeze-money block text-right">
            {formatPaisaToNpr(row.original.openingFloatPaisa)}
          </span>
        ),
      },
      {
        id: "expected",
        header: "Expected Cash",
        cell: ({ row }) => (
          <span className="breeze-money block text-right">
            {row.original.expectedCashPaisa
              ? formatPaisaToNpr(row.original.expectedCashPaisa)
              : "—"}
          </span>
        ),
      },
      {
        id: "counted",
        header: "Counted Cash",
        cell: ({ row }) => (
          <span className="breeze-money block text-right font-semibold">
            {row.original.countedCashPaisa
              ? formatPaisaToNpr(row.original.countedCashPaisa)
              : "—"}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Accountant"
      headerTitle="Financial Control & Reconciliation"
    >
      <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
        <PageHeader
          eyebrow={`Accountant Workspace · ${tenant?.name ?? "Brezza Café"}`}
          title="Financial Dashboard & Reconciliation"
          description="Authoritative integer-paisa summary of sales, collections, operating expenses, COGS, and shift cash reconciliation."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <SelectField
                  aria-label="Date range"
                  icon={Calendar}
                  options={DATE_RANGE_OPTIONS}
                  value={dateRange}
                  onValueChange={(v) => setDateRange(v as DashboardDateRange)}
                />
              </div>
              {outlets.length > 1 ? (
                <div className="w-44">
                  <SelectField
                    aria-label="Outlet"
                    icon={Store}
                    options={[
                      { value: "all", label: "All Outlets" },
                      ...outlets.map((o) => ({ value: o.slug, label: o.name })),
                    ]}
                    value={outletSlug}
                    onValueChange={setOutletSlug}
                  />
                </div>
              ) : null}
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
                    notify.success("Downloaded financial operations PDF");
                  } catch (err) {
                    notify.error(
                      err instanceof Error ? err.message : "Failed to export PDF",
                    );
                  } finally {
                    setExporting(false);
                  }
                }}
                onDownloadExcel={async () => {
                  setExporting(true);
                  try {
                    await downloadOperationsReport("xlsx");
                    notify.success("Downloaded financial Excel workbook");
                  } catch (err) {
                    notify.error(
                      err instanceof Error ? err.message : "Failed to export Excel",
                    );
                  } finally {
                    setExporting(false);
                  }
                }}
                onPrint={() => window.print()}
              />
            </div>
          }
        />

        <Alert className="border-border bg-primary-soft/25">
          <Info className="size-4 text-primary-ink" />
          <AlertTitle className="text-foreground">
            Operational Financial Reporting Scope
          </AlertTitle>
          <AlertDescription className="text-muted-foreground">
            Figures reflect authoritative POS sales, verified payments, shift cash counts, recognized expenses, and weighted-average COGS. Statutory double-entry general ledger and IRD/CBMS remain outside active operational scope.
          </AlertDescription>
        </Alert>

        {financeQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Net Sales (Ex-Tax)"
              value={formatPaisaToNpr(m?.netSalesExTaxPaisa ?? "0")}
              hint={`Gross ${formatPaisaToNpr(m?.grossSalesPaisa ?? "0")}`}
              icon={TrendingUp}
            />
            <StatCard
              label="Cash & Digital Collections"
              value={formatPaisaToNpr(
                (
                  BigInt(m?.cashCollectedPaisa ?? "0") +
                  BigInt(m?.digitalCollectedPaisa ?? "0")
                ).toString(),
              )}
              hint={`Cash ${formatPaisaToNpr(m?.cashCollectedPaisa ?? "0")}`}
              icon={CreditCard}
            />
            <StatCard
              label="Operating Expenses"
              value={formatPaisaToNpr(m?.operatingExpensesPaisa ?? "0")}
              hint={`COGS ${formatPaisaToNpr(m?.cogsPaisa ?? "0")}`}
              icon={Receipt}
            />
            <StatCard
              label="Est. Operating Profit"
              value={formatPaisaToNpr(m?.estimatedOperatingProfitPaisa ?? "0")}
              hint={
                inventoryEnabled
                  ? `Stock val ${formatPaisaToNpr(valuationQuery.data?.totalValuationPaisa ?? "0")}`
                  : "Net of COGS & Expenses"
              }
              icon={Wallet}
            />
          </div>
        )}

        {/* Quick Navigation */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="min-h-10 gap-2"
            render={<Link to="/finance" />}
          >
            <Scale className="size-4" aria-hidden="true" />
            Profit &amp; Loss Breakdown
          </Button>
          <Button
            variant="outline"
            className="min-h-10 gap-2"
            render={<Link to="/expenses" />}
          >
            <Receipt className="size-4" aria-hidden="true" />
            Expense Register
          </Button>
          <Button
            variant="outline"
            className="min-h-10 gap-2"
            render={<Link to="/reports" />}
          >
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            Sales &amp; Shift Reports
          </Button>
          <Button
            variant="outline"
            className="min-h-10 gap-2"
            render={<Link to="/audit" />}
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            Financial Audit Log
          </Button>
        </div>

        <Tabs defaultValue="reconciliation" className="space-y-4">
          <TabsList className="flex !h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-muted/60 p-1">
            <TabsTrigger value="reconciliation" className="min-h-10 flex-none gap-2">
              <Banknote className="size-4" aria-hidden="true" />
              Shift &amp; Payment Reconciliation
            </TabsTrigger>
            {inventoryEnabled ? (
              <TabsTrigger value="valuation" className="min-h-10 flex-none gap-2">
                <PackageCheck className="size-4" aria-hidden="true" />
                Inventory Valuation &amp; COGS
              </TabsTrigger>
            ) : null}
          </TabsList>

          <TabsContent value="reconciliation" className="space-y-4">
            <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
              <div className="min-w-0">
                <DataTable
                  data={shifts}
                  columns={shiftColumns}
                  getRowId={(s) => s.shiftId}
                  pagination={shiftPagination.pagination}
                  onPaginationChange={shiftPagination.setPagination}
                  rowCount={shifts.length}
                  isLoading={shiftsQuery.isLoading}
                  onRowClick={setSelectedShift}
                  emptyMessage="No shifts recorded in this period."
                  caption="Shift Cash Reconciliation (Click row for variance details)"
                />
              </div>

              <section className="min-w-0 space-y-3 rounded-xl border border-border bg-card p-4">
                <h2 className="font-heading text-base font-semibold text-foreground">
                  Collections by Method
                </h2>
                <div className="space-y-2">
                  {(paymentsQuery.data?.byProvider ?? []).length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No payment collections recorded yet.
                    </p>
                  ) : (
                    (paymentsQuery.data?.byProvider ?? []).map((p) => (
                      <div
                        key={p.provider}
                        className="flex items-center justify-between rounded-lg border border-border/60 p-2.5 text-xs"
                      >
                        <span className="capitalize text-foreground">
                          {p.provider.replaceAll("_", " ")}
                        </span>
                        <span className="breeze-money font-semibold text-foreground">
                          {formatPaisaToNpr(p.amountPaisa)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </TabsContent>

          {inventoryEnabled ? (
            <TabsContent value="valuation" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-heading text-base font-semibold text-foreground">
                    Weighted-Average Inventory Valuation &amp; COGS
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Recognized COGS:{" "}
                    {formatPaisaToNpr(profitabilityQuery.data?.totalCogsPaisa ?? "0")} ·
                    Wastage Cost:{" "}
                    {formatPaisaToNpr(profitabilityQuery.data?.totalWastePaisa ?? "0")}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10 gap-2"
                  onClick={() => void downloadInventoryWorkbookXlsx()}
                >
                  <Download className="size-4" aria-hidden="true" />
                  Export Valuation Excel
                </Button>
              </div>

              <DataTable
                data={valuationItems}
                columns={
                  [
                    {
                      accessorKey: "outletName",
                      header: "Outlet",
                      cell: ({ row }) => <span>{row.original.outletName}</span>,
                    },
                    {
                      accessorKey: "ingredientName",
                      header: "Ingredient",
                      cell: ({ row }) => (
                        <span className="font-medium text-foreground">
                          {row.original.ingredientName}
                        </span>
                      ),
                    },
                    {
                      id: "onHand",
                      header: "On Hand",
                      cell: ({ row }) => (
                        <span className="breeze-money block text-right">
                          {(Number(row.original.onHandMilli) / 1000).toFixed(2)}{" "}
                          {row.original.baseUnit}
                        </span>
                      ),
                    },
                    {
                      id: "value",
                      header: "Stock Value",
                      cell: ({ row }) => (
                        <span className="breeze-money block text-right font-semibold">
                          {formatPaisaToNpr(row.original.stockValuePaisa)}
                        </span>
                      ),
                    },
                  ] satisfies ColumnDef<(typeof valuationItems)[number]>[]
                }
                getRowId={(r) => `${r.outletName}-${r.ingredientCode}`}
                pagination={valPagination.pagination}
                onPaginationChange={valPagination.setPagination}
                rowCount={valuationItems.length}
                isLoading={valuationQuery.isLoading}
                emptyMessage="No inventory valuation records."
                caption="Inventory Valuation by Outlet & Ingredient"
              />
            </TabsContent>
          ) : null}
        </Tabs>
      </div>

      <AppSheet
        open={Boolean(selectedShift)}
        onOpenChange={(open) => {
          if (!open) setSelectedShift(null);
        }}
        title="Shift Cash Reconciliation"
        description={
          selectedShift
            ? `${selectedShift.operatorName} · ${selectedShift.closedAt ? "Closed shift" : "Active shift"}`
            : ""
        }
      >
        {selectedShift ? (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Opening Float</p>
                <p className="breeze-money mt-1 text-base font-semibold">
                  {formatPaisaToNpr(selectedShift.openingFloatPaisa)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Expected Cash</p>
                <p className="breeze-money mt-1 text-base font-semibold">
                  {selectedShift.expectedCashPaisa
                    ? formatPaisaToNpr(selectedShift.expectedCashPaisa)
                    : "Pending close"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Counted Cash</p>
                <p className="breeze-money mt-1 text-base font-semibold">
                  {selectedShift.countedCashPaisa
                    ? formatPaisaToNpr(selectedShift.countedCashPaisa)
                    : "Pending close"}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground">Cash Variance</p>
                <p className="breeze-money mt-1 text-base font-semibold">
                  {selectedShift.expectedCashPaisa && selectedShift.countedCashPaisa
                    ? formatPaisaToNpr(
                        (
                          BigInt(selectedShift.countedCashPaisa) -
                          BigInt(selectedShift.expectedCashPaisa)
                        ).toString(),
                      )
                    : "—"}
                </p>
              </div>
            </div>
          </div>
        ) : null}
      </AppSheet>
    </AppSidebarLayout>
  );
}
