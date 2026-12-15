import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Download,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import {
  ViewToggle,
  useViewMode,
} from "@/components/shared/data-display/view-toggle";
import { SearchInput } from "@/components/shared/form/search-input";
import { SelectField } from "@/components/shared/form/select-field";
import { AppPagination } from "@/components/shared/pagination/app-pagination";
import { PaymentGatewayLogo } from "@/components/shared/payments/payment-gateway-logo";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import { APP_CONSTANTS } from "@/lib/constants/app.constants";
import { RefundStatus, UserRole } from "@/lib/enums/domain.enum";
import { ApiError } from "@/lib/api/api-error";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import { normalizeClientRole } from "@/lib/rbac";
import {
  approveRefund,
  fetchPaymentHealth,
  fetchPaymentOperationsTelemetry,
  fetchPaymentRefunds,
  fetchPaymentTransactions,
  fetchPaymentUatStatus,
  fetchPaymentWorkspaceSummary,
  fetchPendingPaymentIntents,
  fetchReconciliationRuns,
  triggerPaymentRecoverySweep,
  type PaymentTransactionItem,
} from "../api/payments.api";
import { PaymentDetailSheet } from "../components/payment-detail-sheet";
import { PaymentRecoveryPanel } from "../components/payment-recovery-panel";
import {
  formatProviderDisplay,
  PaymentStatusBadge,
} from "../components/payment-status-badge";

export type PaymentWorkspaceTab =
  | "transactions"
  | "recovery"
  | "refunds"
  | "reconciliation";

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

export function PaymentsWorkspacePage({
  initialTab = "transactions",
}: {
  initialTab?: PaymentWorkspaceTab;
}) {
  const { user, tenant } = useAuth();
  const role = normalizeClientRole(user?.role);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<PaymentWorkspaceTab>(initialTab);
  const [viewMode, setViewMode] = useViewMode("brezza.payments.txView", "table");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("all");
  const [evidenceFilter, setEvidenceFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"settledAt" | "amountPaisa">("settledAt");
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 20 });
  const [selectedTx, setSelectedTx] = useState<PaymentTransactionItem | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPagination((prev) => ({ ...prev, pageIndex: 0 }));
    }, APP_CONSTANTS.SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const canApproveRefund = role === UserRole.OWNER || role === UserRole.MANAGER;
  const canManageConfig = role === UserRole.OWNER;

  const summaryQuery = useQuery({
    queryKey: ["payment-workspace-summary", tenant?.slug, providerFilter],
    queryFn: () =>
      fetchPaymentWorkspaceSummary({
        ...(providerFilter !== "all" ? { provider: providerFilter } : {}),
      }),
  });

  const transactionsQuery = useQuery({
    queryKey: [
      "payment-transactions",
      tenant?.slug,
      debouncedSearch,
      providerFilter,
      evidenceFilter,
      sortBy,
      pagination.pageIndex,
      pagination.pageSize,
    ],
    queryFn: () =>
      fetchPaymentTransactions({
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(providerFilter !== "all" ? { provider: providerFilter } : {}),
        ...(evidenceFilter !== "all" ? { evidenceType: evidenceFilter } : {}),
        sortBy,
        sortDir: "desc",
        page: pagination.pageIndex + 1,
        pageSize: pagination.pageSize,
      }),
    placeholderData: (prev) => prev,
  });

  const pendingQuery = useQuery({
    queryKey: ["payment-pending-intents", tenant?.slug],
    queryFn: () => fetchPendingPaymentIntents(),
  });

  const refundsQuery = useQuery({
    queryKey: ["payment-refunds", tenant?.slug],
    queryFn: () => fetchPaymentRefunds(),
  });

  const reconQuery = useQuery({
    queryKey: ["reconciliation-runs", tenant?.slug],
    queryFn: () => fetchReconciliationRuns(),
  });

  const healthQuery = useQuery({
    queryKey: ["payment-health", tenant?.slug],
    queryFn: fetchPaymentHealth,
    enabled: canManageConfig,
  });

  const uatQuery = useQuery({
    queryKey: ["payment-uat-status", tenant?.slug],
    queryFn: fetchPaymentUatStatus,
    enabled: canManageConfig,
  });

  const opsQuery = useQuery({
    queryKey: ["payment-operations-telemetry", tenant?.slug],
    queryFn: fetchPaymentOperationsTelemetry,
    enabled: canManageConfig,
  });

  const sweepMutation = useMutation({
    mutationFn: triggerPaymentRecoverySweep,
    onSuccess: (res) => {
      notify.success(
        `Recovery sweep complete: ${res.scanned} scanned, ${res.retainedUnknown} retained unknown, ${res.escalated} escalated`,
      );
      void queryClient.invalidateQueries({ queryKey: ["payment-operations-telemetry"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-pending-intents"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-workspace-summary"] });
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Recovery sweep failed"),
  });

  const approveRefundMutation = useMutation({
    mutationFn: (p: { refundId: string; decision: "approve" | "reject" }) =>
      approveRefund(p.refundId, {
        decision: p.decision,
        reason:
          p.decision === "approve"
            ? "Approved via Payment Workspace"
            : "Rejected via Payment Workspace",
      }),
    onSuccess: (_data, vars) => {
      notify.success(
        vars.decision === "approve"
          ? "Refund approved and submitted for settlement"
          : "Refund request rejected",
      );
      void queryClient.invalidateQueries({ queryKey: ["payment-refunds"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-transactions"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-workspace-summary"] });
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Refund action failed"),
  });

  const summary = summaryQuery.data;
  const txItems = transactionsQuery.data?.items ?? [];
  const txMeta = transactionsQuery.data?.meta ?? {
    page: 1,
    pageSize: pagination.pageSize,
    totalItems: 0,
    totalPages: 1,
  };

  const columns = useMemo<ColumnDef<PaymentTransactionItem>[]>(
    () => [
      {
        id: "merchantRef",
        header: "Reference / Order",
        accessorKey: "merchantRef",
        cell: ({ row: { original: tx } }) => (
          <div className="min-w-0">
            <p className="font-mono text-sm font-semibold whitespace-nowrap text-primary-ink">
              {tx.orderNumber}
            </p>
            <p className="max-w-[200px] truncate font-mono text-xs text-muted-foreground">
              {tx.merchantRef}
            </p>
          </div>
        ),
      },
      {
        id: "provider",
        header: "Method",
        accessorKey: "provider",
        cell: ({ row: { original: tx } }) => (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <PaymentGatewayLogo provider={tx.provider} size="sm" />
            <div>
              <p className="text-sm font-medium text-foreground">
                {formatProviderDisplay(tx.provider)}
              </p>
              <p className="text-[11px] capitalize text-muted-foreground">
                {tx.environment} · {tx.outletName}
              </p>
            </div>
          </div>
        ),
      },
      {
        id: "evidenceType",
        header: "Verification",
        accessorKey: "evidenceType",
        cell: ({ row: { original: tx } }) => (
          <PaymentStatusBadge status={tx.evidenceType} />
        ),
      },
      {
        id: "amountPaisa",
        header: "Amount",
        accessorKey: "amountPaisa",
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        cell: ({ row: { original: tx } }) => (
          <div className="text-right">
            <p className="font-semibold tabular-nums text-foreground">
              {formatPaisaToNpr(tx.amountPaisa)}
            </p>
            {BigInt(tx.refundablePaisa) < BigInt(tx.amountPaisa) ? (
              <p className="text-[11px] tabular-nums text-muted-foreground">
                Refundable: {formatPaisaToNpr(tx.refundablePaisa)}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "settledAt",
        header: "Settled At",
        accessorKey: "settledAt",
        cellClassName: "whitespace-nowrap text-xs text-muted-foreground tabular-nums",
        cell: ({ row: { original: tx } }) =>
          new Date(tx.settledAt).toLocaleString("en-NP"),
      },
    ],
    [],
  );

  const handleExportCsv = () => {
    if (txItems.length === 0) {
      notify.info("No transactions in the current view to export");
      return;
    }
    const headers = [
      "Order",
      "Bill",
      "Outlet",
      "Provider",
      "Environment",
      "Verification",
      "AmountNPR",
      "RefundableNPR",
      "MerchantRef",
      "ProviderTxnId",
      "SettledAt",
    ];
    const rows = txItems.map((tx) => [
      tx.orderNumber,
      tx.billNumber,
      tx.outletName,
      tx.provider,
      tx.environment,
      tx.evidenceType,
      (Number(tx.amountPaisa) / 100).toFixed(2),
      (Number(tx.refundablePaisa) / 100).toFixed(2),
      tx.merchantRef,
      tx.providerTxnId ?? "",
      tx.settledAt,
    ]);
    const csv = [headers, ...rows]
      .map((line) =>
        line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `brezza-payments-page-${txMeta.page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    notify.success(`Exported ${txItems.length} transactions to CSV`);
  };

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(role, tenant?.capabilities)}
      badgeLabel="Payments"
    >
      <div className="space-y-6">
        <PageHeader
          title="Payment Operations & Settlement"
          description="Authoritative collections, pending recovery, refund approvals, and gateway reconciliation across your authorized outlets."
          actions={
            canManageConfig ? (
              <Link
                to="/settings/payments"
                className={buttonVariants({
                  variant: "outline",
                  className: "gap-1.5",
                })}
              >
                <Settings2 className="size-4" aria-hidden="true" />
                Merchant Gateways
              </Link>
            ) : undefined
          }
        />

        {/* Real Aggregated KPIs (Collections, Cash vs Digital, Recovery, Refunds) */}
        <section
          aria-label="Payment workspace summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-4"
        >
          <StatCard
            label="Confirmed Collections"
            value={formatPaisaToNpr(summary?.confirmedCollectionsPaisa ?? "0")}
            hint={`${summary?.confirmedCount ?? 0} settled payments`}
            icon={Wallet}
            iconTone="primary"
          />
          <StatCard
            label="Cash vs Digital Verified"
            value={formatPaisaToNpr(summary?.cashCollectionsPaisa ?? "0")}
            hint={`Digital verified: ${formatPaisaToNpr(summary?.providerVerifiedCollectionsPaisa ?? "0")} · Manual: ${formatPaisaToNpr(summary?.manualCollectionsPaisa ?? "0")}`}
            icon={Banknote}
            iconTone="secondary"
          />
          <StatCard
            label="Pending & Uncertain"
            value={String((summary?.pendingCount ?? 0) + (summary?.unknownCount ?? 0))}
            hint={
              (summary?.unknownCount ?? 0) > 0
                ? `${summary?.unknownCount} uncertain (${formatPaisaToNpr(summary?.unknownPaisa ?? "0")}) — verify before retry`
                : `Pending: ${formatPaisaToNpr(summary?.pendingPaisa ?? "0")}`
            }
            icon={AlertTriangle}
            iconTone={(summary?.unknownCount ?? 0) > 0 ? "warning" : "tertiary"}
          />
          <StatCard
            label="Refunded & Discrepancies"
            value={formatPaisaToNpr(summary?.refundedPaisa ?? "0")}
            hint={`${summary?.pendingRefundsCount ?? 0} pending approvals · ${summary?.discrepancyCount ?? 0} recon discrepancies`}
            icon={RotateCcw}
            iconTone={(summary?.discrepancyCount ?? 0) > 0 ? "warning" : "tertiary"}
          />
        </section>

        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as PaymentWorkspaceTab)}
          className="space-y-4"
        >
          <TabsList className="h-auto flex-wrap justify-start gap-1 p-1">
            <TabsTrigger value="transactions" className="h-9 gap-1.5 px-3">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Transactions
              <Badge variant="secondary" className="ml-1 rounded-full tabular-nums">
                {txMeta.totalItems}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="recovery" className="h-9 gap-1.5 px-3">
              <AlertTriangle className="size-4" aria-hidden="true" />
              Pending &amp; Recovery
              {(pendingQuery.data?.length ?? 0) > 0 ? (
                <Badge variant="destructive" className="ml-1 rounded-full tabular-nums">
                  {pendingQuery.data?.length}
                </Badge>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="refunds" className="h-9 gap-1.5 px-3">
              <RotateCcw className="size-4" aria-hidden="true" />
              Refunds
              <Badge variant="secondary" className="ml-1 rounded-full tabular-nums">
                {refundsQuery.data?.length ?? 0}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="reconciliation" className="h-9 gap-1.5 px-3">
              <Activity className="size-4" aria-hidden="true" />
              Reconciliation &amp; Health
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Transactions (Server-paginated Table / Cards / List) */}
          <TabsContent value="transactions" className="space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <SearchInput
                  value={searchInput}
                  onChange={setSearchInput}
                  placeholder="Order #, merchant ref, txn ID..."
                  label="Search payment transactions"
                />
                <SelectField
                  label="Method"
                  value={providerFilter}
                  onValueChange={(val) => {
                    setProviderFilter(val);
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                  }}
                  options={[
                    { value: "all", label: "All Methods" },
                    { value: "cash", label: "Cash" },
                    { value: "fonepay", label: "Fonepay QR" },
                    { value: "esewa", label: "eSewa" },
                    { value: "khalti", label: "Khalti" },
                    { value: "nepalpay", label: "NEPALPAY QR" },
                    { value: "manual_card", label: "Manual Card" },
                  ]}
                />
                <SelectField
                  label="Verification"
                  value={evidenceFilter}
                  onValueChange={(val) => {
                    setEvidenceFilter(val);
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                  }}
                  options={[
                    { value: "all", label: "All Sources" },
                    { value: "cash_drawer", label: "Cash Drawer" },
                    { value: "manual_recorded", label: "Manual Evidence" },
                    { value: "fonepay_verified", label: "Fonepay Verified" },
                    { value: "esewa_epay_verified", label: "eSewa Verified" },
                    { value: "khalti_lookup", label: "Khalti Verified" },
                    { value: "nepalpay_verified", label: "NEPALPAY Verified" },
                  ]}
                />
                <SelectField
                  label="Sort By"
                  value={sortBy}
                  onValueChange={(val) => {
                    setSortBy(val as "settledAt" | "amountPaisa");
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                  }}
                  options={[
                    { value: "settledAt", label: "Newest Settled" },
                    { value: "amountPaisa", label: "Highest Amount" },
                  ]}
                />
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2">
                <ViewToggle
                  value={viewMode}
                  onChange={setViewMode}
                  ariaLabel="Payment transactions view mode"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleExportCsv}
                  className="gap-1.5"
                >
                  <Download className="size-4" aria-hidden="true" />
                  Export CSV
                </Button>
              </div>
            </div>

            {viewMode === "table" ? (
              <DataTable
                caption="Settled payment transactions"
                mode="server"
                data={txItems}
                columns={columns}
                getRowId={(tx) => tx.paymentId}
                onRowClick={(tx) => setSelectedTx(tx)}
                pagination={pagination}
                onPaginationChange={setPagination}
                rowCount={txMeta.totalItems}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                isLoading={transactionsQuery.isLoading}
                isFetching={transactionsQuery.isFetching}
                emptyMessage="No settled payments match your filters."
              />
            ) : txItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
                No settled payments match your filters.
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                {viewMode === "cards" ? (
                  <div className="grid grid-cols-1 gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
                    {txItems.map((tx) => (
                      <div
                        key={tx.paymentId}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedTx(tx)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedTx(tx);
                          }
                        }}
                        className="flex cursor-pointer flex-col justify-between gap-3 rounded-xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate font-mono text-sm font-semibold whitespace-nowrap text-primary-ink">
                            {tx.orderNumber}
                          </span>
                          <span className="shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums text-foreground">
                            {formatPaisaToNpr(tx.amountPaisa)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <PaymentGatewayLogo provider={tx.provider} size="sm" />
                          <span className="font-medium text-foreground">
                            {formatProviderDisplay(tx.provider)}
                          </span>
                          <span>· {tx.outletName}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-xs">
                          <PaymentStatusBadge status={tx.evidenceType} />
                          <span className="tabular-nums text-muted-foreground">
                            {new Date(tx.settledAt).toLocaleDateString("en-NP")}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {txItems.map((tx) => (
                      <li
                        key={tx.paymentId}
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedTx(tx)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedTx(tx);
                          }
                        }}
                        className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                      >
                        <div className="flex min-w-0 flex-wrap items-center gap-3">
                          <PaymentGatewayLogo provider={tx.provider} size="sm" />
                          <span className="font-mono text-sm font-semibold text-primary-ink">
                            {tx.orderNumber}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatProviderDisplay(tx.provider)} · {tx.outletName}
                          </span>
                          <PaymentStatusBadge status={tx.evidenceType} />
                        </div>
                        <div className="flex items-center gap-3 text-right">
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {new Date(tx.settledAt).toLocaleString("en-NP")}
                          </span>
                          <span className="font-semibold tabular-nums text-foreground">
                            {formatPaisaToNpr(tx.amountPaisa)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <AppPagination
                  page={pagination.pageIndex + 1}
                  pageSize={pagination.pageSize}
                  totalItems={txMeta.totalItems}
                  pageSizeOptions={PAGE_SIZE_OPTIONS}
                  isFetching={transactionsQuery.isFetching}
                  onPageChange={(nextPage) =>
                    setPagination((p) => ({
                      ...p,
                      pageIndex: Math.max(0, nextPage - 1),
                    }))
                  }
                  onPageSizeChange={(nextSize) =>
                    setPagination({ pageIndex: 0, pageSize: nextSize })
                  }
                />
              </div>
            )}
          </TabsContent>

          {/* TAB 2: Pending & Recovery */}
          <TabsContent value="recovery">
            <PaymentRecoveryPanel
              intents={pendingQuery.data ?? []}
              isLoading={pendingQuery.isLoading}
            />
          </TabsContent>

          {/* TAB 3: Refunds & Approvals */}
          <TabsContent value="refunds" className="space-y-3">
            {(refundsQuery.data ?? []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                No refund requests recorded for this tenant.
              </div>
            ) : (
              <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {(refundsQuery.data ?? []).map((ref) => (
                  <div
                    key={ref.refundId}
                    className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <PaymentGatewayLogo provider={ref.provider} size="sm" />
                        <span className="font-mono text-sm font-semibold text-foreground">
                          {ref.orderNumber}
                        </span>
                        <PaymentStatusBadge status={ref.status} />
                      </div>
                      <p className="text-sm text-foreground">{ref.reason}</p>
                      <p className="text-xs text-muted-foreground">
                        {ref.outletName} · Ref: {ref.merchantRef} ·{" "}
                        {new Date(ref.createdAt).toLocaleString("en-NP")}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <span className="mr-2 text-base font-semibold tabular-nums text-foreground">
                        {formatPaisaToNpr(ref.amountPaisa)}
                      </span>
                      {ref.status === RefundStatus.REQUESTED && canApproveRefund ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={approveRefundMutation.isPending}
                            onClick={() =>
                              approveRefundMutation.mutate({
                                refundId: ref.refundId,
                                decision: "reject",
                              })
                            }
                            className="gap-1.5"
                          >
                            <XCircle className="size-4" aria-hidden="true" />
                            Reject
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={approveRefundMutation.isPending}
                            onClick={() =>
                              approveRefundMutation.mutate({
                                refundId: ref.refundId,
                                decision: "approve",
                              })
                            }
                            className="gap-1.5"
                          >
                            <CheckCircle2 className="size-4" aria-hidden="true" />
                            Approve
                          </Button>
                        </>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* TAB 4: Reconciliation & Circuit Health */}
          <TabsContent value="reconciliation" className="space-y-4">
            {opsQuery.data ? (
              <section className="space-y-4 rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-title-md text-foreground">
                      Payment Operations, Worker Backlog &amp; Deduplicated Alerts
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Durable FOR UPDATE SKIP LOCKED recovery worker · Unknown intents are never auto-marked failed.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="rounded-full text-[11px]">
                      Worker: {opsQuery.data.workerStatus}
                    </Badge>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={sweepMutation.isPending}
                      onClick={() => sweepMutation.mutate()}
                      className="h-9 gap-1.5"
                    >
                      <RotateCcw className="size-3.5" aria-hidden="true" />
                      {sweepMutation.isPending ? "Sweeping..." : "Run Recovery Sweep"}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-[11px] text-muted-foreground">Verification Backlog</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {opsQuery.data.verificationBacklogCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-[11px] text-muted-foreground">SLA-Breached Unknown</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {opsQuery.data.slaBreachedUnknownCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-[11px] text-muted-foreground">Queued / Dead-Letter Jobs</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {opsQuery.data.queuedJobsCount} / {opsQuery.data.deadLetterJobsCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <p className="text-[11px] text-muted-foreground">Open Circuits</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
                      {opsQuery.data.openCircuitsCount}
                    </p>
                  </div>
                </div>

                {opsQuery.data.deduplicatedAlerts.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No active payment operations alerts. All circuits closed and recovery queues within SLA.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {opsQuery.data.deduplicatedAlerts.map((al) => (
                      <li
                        key={al.dedupeKey}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-warning/40 bg-warning-soft p-3.5 text-warning-ink sm:flex-row sm:items-center"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <Badge
                              variant={al.severity === "critical" ? "destructive" : "outline"}
                              className="rounded-full text-[10px] uppercase"
                            >
                              {al.severity}
                            </Badge>
                            <span className="text-sm font-semibold text-foreground">
                              {al.title}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">{al.detail}</p>
                          <p className="text-xs font-medium text-foreground">
                            Action: {al.recommendedAction}
                          </p>
                        </div>
                        <Badge variant="secondary" className="shrink-0 rounded-full tabular-nums">
                          {al.count}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}

            {healthQuery.data && (healthQuery.data.methods ?? []).length > 0 ? (
              <section className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-3 text-title-md text-foreground">
                  Live Gateway Circuit Health
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {(healthQuery.data.methods ?? []).map((p) => (
                    <div
                      key={p.provider}
                      className="flex items-center justify-between rounded-xl border border-border bg-background p-3.5"
                    >
                      <div className="flex items-center gap-2.5">
                        <PaymentGatewayLogo provider={p.provider} size="sm" />
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {formatProviderDisplay(p.provider)}
                          </p>
                          <p className="text-xs capitalize text-muted-foreground">
                            {p.environment} · {p.available ? "Available" : "Unavailable"}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={p.circuitState === "CLOSED" ? "secondary" : "destructive"}
                        className="rounded-full text-[11px]"
                      >
                        {p.circuitState}
                      </Badge>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            {uatQuery.data ? (
              <section className="rounded-xl border border-border bg-card p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-title-md text-foreground">
                      Gateway UAT Qualification Matrix
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Independent mock, sandbox, and production authorization gates · Secrets never exposed.
                    </p>
                  </div>
                  <Badge variant="secondary" className="rounded-full tabular-nums">
                    {uatQuery.data.suiteSummary.unitAndContractPassed} Unit/Contract ·{" "}
                    {uatQuery.data.suiteSummary.phase3IntegrationPassed} Integration PASS
                  </Badge>
                </div>
                <div className="divide-y divide-border rounded-xl border border-border">
                  {uatQuery.data.gateways.map((gw) => (
                    <div
                      key={gw.provider}
                      className="flex flex-col justify-between gap-3 bg-background/60 p-3.5 lg:flex-row lg:items-center"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <PaymentGatewayLogo provider={gw.provider} size="sm" />
                          <span className="text-sm font-semibold text-foreground">
                            {formatProviderDisplay(gw.provider)}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            · {gw.contractVersion}
                          </span>
                        </div>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {gw.sandboxEndpoint}
                        </p>
                        {gw.blocker ? (
                          <p className="text-xs text-warning-ink">
                            Blocker: {gw.blocker}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="rounded-full text-[11px]">
                          {gw.mockStatus}
                        </Badge>
                        <Badge
                          variant={
                            gw.sandboxStatus === "SANDBOX_VERIFIED"
                              ? "secondary"
                              : "outline"
                          }
                          className="rounded-full text-[11px]"
                        >
                          {gw.sandboxStatus}
                        </Badge>
                        <Badge
                          variant={
                            gw.productionStatus === "PRODUCTION_AUTHORIZED"
                              ? "default"
                              : "destructive"
                          }
                          className="rounded-full text-[11px]"
                        >
                          {gw.productionStatus}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}

            <section className="rounded-xl border border-border bg-card p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-title-md text-foreground">
                    Settlement &amp; Reconciliation Runs
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Provider statement matching against confirmed Brezza ledger collections.
                  </p>
                </div>
                <Badge variant="secondary" className="rounded-full tabular-nums">
                  {(reconQuery.data ?? []).length} Runs
                </Badge>
              </div>
              {(reconQuery.data ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No reconciliation runs recorded yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {(reconQuery.data ?? []).map((run) => (
                    <li
                      key={run.runId}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <PaymentGatewayLogo provider={run.provider} size="sm" />
                        <div>
                          <p className="font-medium text-foreground">
                            {run.businessDate} · {formatProviderDisplay(run.provider)}
                          </p>
                          <p className="text-xs capitalize text-muted-foreground">
                            {run.environment} · Gross {formatPaisaToNpr(run.grossPaisa)} · Refunds{" "}
                            {formatPaisaToNpr(run.refundPaisa)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold tabular-nums text-foreground">
                          Net {formatPaisaToNpr(run.netPaisa)}
                        </span>
                        <Badge
                          variant={run.discrepancyCount > 0 ? "destructive" : "secondary"}
                          className="rounded-full tabular-nums"
                        >
                          {run.discrepancyCount > 0
                            ? `${run.discrepancyCount} Discrepancy`
                            : "Matched"}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </TabsContent>
        </Tabs>
      </div>

      <PaymentDetailSheet
        transaction={selectedTx}
        open={Boolean(selectedTx)}
        onOpenChange={(open) => {
          if (!open) setSelectedTx(null);
        }}
        canRequestRefund
      />
    </AppSidebarLayout>
  );
}

export default PaymentsWorkspacePage;
