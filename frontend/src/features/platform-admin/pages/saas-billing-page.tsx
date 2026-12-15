import { notify } from "@/lib/notifications/notification";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Plus,
  Receipt,
  RefreshCw,
  Store,
  Tag,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { TableActionButton } from "@/components/shared/data-table/table-action-button";
import { SearchInput } from "@/components/shared/form/search-input";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import {
  type ColumnDef,
  DataTable,
} from "@/components/shared/saas/data-table";
import { AppTabs } from "@/components/shared/saas/app-tabs";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { useListQueryState } from "@/hooks/use-list-query-state";
import {
  fetchAdminCafesPage,
  type AdminCafeSummary,
} from "../api/admin-cafes.api";
import {
  createPlatformPromotion,
  downloadPlatformInvoicesReport,
  fetchPlatformBillingInvoicesPage,
  fetchPlatformPromotions,
  fetchPlatformSubscriptionAnalytics,
  formatPaisaAsNpr,
  type PlatformBillingInvoice,
  togglePlatformPromotion,
  verifyPlatformInvoicePayment,
} from "../api/platform-saas.api";
import { formatTimestamp } from "../utils/device-formatters";

const SubscriptionSheet = lazy(() =>
  import("../components/subscription-sheet").then((m) => ({
    default: m.SubscriptionSheet,
  })),
);

export function SaasBillingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const invoiceList = useListQueryState<"issuedAt" | "dueAt" | "totalPaisa" | "status">({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "issuedAt",
    defaultSortOrder: "desc",
    debounceMs: 300,
  });

  const cafeList = useListQueryState<"name" | "planId" | "status" | "createdAt">({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
    debounceMs: 300,
  });

  const cafesQuery = useQuery({
    queryKey: ["admin-cafes-billing", cafeList.queryParams],
    queryFn: ({ signal }) =>
      fetchAdminCafesPage(
        {
          page: cafeList.page,
          pageSize: cafeList.pageSize,
          search: cafeList.debouncedSearch,
          sortBy: cafeList.sortBy,
          sortOrder: cafeList.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });

  const invoicesQuery = useQuery({
    queryKey: ["platform-billing-invoices", invoiceList.queryParams],
    queryFn: ({ signal }) =>
      fetchPlatformBillingInvoicesPage(
        {
          page: invoiceList.page,
          pageSize: invoiceList.pageSize,
          search: invoiceList.debouncedSearch,
          sortBy: invoiceList.sortBy,
          sortOrder: invoiceList.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });

  const analyticsQuery = useQuery({
    queryKey: ["platform-subscription-analytics"],
    queryFn: fetchPlatformSubscriptionAnalytics,
    enabled: isAuthenticated,
  });

  const promotionsQuery = useQuery({
    queryKey: ["platform-promotions"],
    queryFn: fetchPlatformPromotions,
    enabled: isAuthenticated,
  });

  const [promoOpen, setPromoOpen] = useState(false);
  const [promoCode, setPromoCode] = useState("");
  const [promoType, setPromoType] = useState<"percentage_bps" | "fixed_paisa">(
    "percentage_bps",
  );
  const [promoValue, setPromoValue] = useState("15");
  const [promoInterval, setPromoInterval] = useState<
    "all" | "monthly" | "yearly"
  >("all");
  const [promoMaxRedemptions, setPromoMaxRedemptions] = useState("100");

  const createPromoMutation = useMutation({
    mutationFn: () =>
      createPlatformPromotion({
        code: promoCode.trim().toUpperCase(),
        discountType: promoType,
        value:
          promoType === "percentage_bps"
            ? Math.round(Number(promoValue) * 100)
            : Math.round(Number(promoValue) * 100),
        billingInterval: promoInterval,
        maxRedemptions: promoMaxRedemptions
          ? Number(promoMaxRedemptions)
          : null,
      }),
    onSuccess: (created) => {
      notify.success(`Promotion "${created.code}" created`);
      setPromoOpen(false);
      setPromoCode("");
      queryClient.invalidateQueries({ queryKey: ["platform-promotions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => notify.error(err.message || "Failed to create promotion"),
  });

  const togglePromoMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      togglePlatformPromotion(id, isActive),
    onSuccess: (updated) => {
      notify.success(
        `Promotion "${updated.code}" ${updated.isActive ? "activated" : "paused"}`,
      );
      queryClient.invalidateQueries({ queryKey: ["platform-promotions"] });
    },
    onError: (err) => notify.error(err.message || "Failed to toggle promotion"),
  });

  const [selectedCafe, setSelectedCafe] = useState<AdminCafeSummary | null>(
    null,
  );
  const [sheetOpen, setSheetOpen] = useState(false);

  const [selectedInvoice, setSelectedInvoice] =
    useState<PlatformBillingInvoice | null>(null);
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [payMethod, setPayMethod] = useState<
    "bank_transfer" | "cash" | "fonepay" | "khalti" | "esewa"
  >("bank_transfer");
  const [payAmountNpr, setPayAmountNpr] = useState("");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");

  const verifyMutation = useMutation({
    mutationFn: (invoice: PlatformBillingInvoice) => {
      const paisa = Math.round(Number(payAmountNpr) * 100);
      return verifyPlatformInvoicePayment(invoice.invoiceId, {
        method: payMethod,
        amountPaisa: String(paisa),
        referenceNo: payRef.trim(),
        idempotencyKey: `plat-inv-${invoice.invoiceId}-${Date.now()}`,
        notes: payNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      notify.success("Invoice payment verified and applied");
      setSelectedInvoice(null);
      setPayAmountNpr("");
      setPayRef("");
      setPayNotes("");
      queryClient.invalidateQueries({ queryKey: ["platform-billing-invoices"] });
      queryClient.invalidateQueries({
        queryKey: ["platform-subscription-analytics"],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-cafes-billing"] });
    },
    onError: (err) => {
      notify.error(err.message || "Failed to verify invoice payment");
    },
  });

  const cafes = cafesQuery.data?.items ?? [];
  const invoices = invoicesQuery.data?.items ?? [];
  const analytics = analyticsQuery.data;

  const activeCount = analytics?.activeCount ?? cafes.filter((c) => c.status === "active").length;
  const trialCount = analytics?.trialingCount ?? cafes.filter((c) => c.status === "trial").length;
  const overdueCount =
    (analytics?.pastDueCount ?? 0) + (analytics?.suspendedCount ?? 0) ||
    cafes.filter((c) => c.status === "past_due" || c.status === "suspended")
      .length;
  const mrrDisplay = analytics
    ? formatPaisaAsNpr(analytics.mrrPaisa)
    : `NPR ${cafes
        .reduce((sum, c) => sum + (c.latestPayment?.amountNpr ?? 0), 0)
        .toLocaleString()}`;

  const isRefreshing =
    cafesQuery.isFetching ||
    invoicesQuery.isFetching ||
    analyticsQuery.isFetching;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Revenue & Plans"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Revenue & Plans"
          title="SaaS Billing (NPR)"
          description="Track café subscription status, authoritative SaaS invoices, MRR, and record verified NPR settlements."
          actions={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                notify.promise(
                  Promise.all([
                    cafesQuery.refetch(),
                    invoicesQuery.refetch(),
                    analyticsQuery.refetch(),
                  ]),
                  {
                    loading: "Refreshing billing...",
                    success: "Billing data updated",
                    error: "Failed to refresh billing",
                  },
                );
              }}
              disabled={isRefreshing}
              className="gap-2 rounded-full bg-background"
            >
              <span
                className={isRefreshing ? "animate-spin" : undefined}
                aria-hidden="true"
              >
                <RefreshCw className="size-4" />
              </span>
              <span>Refresh</span>
            </Button>
          }
        />

        {/* Summary KPIs */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Active Subscriptions"
            value={activeCount}
            icon={CheckCircle2}
            iconTone="tertiary"
          />
          <StatCard
            label="On Trial"
            value={trialCount}
            icon={Clock}
            iconTone="primary"
          />
          <StatCard
            label="Past Due / Suspended"
            value={overdueCount}
            icon={AlertTriangle}
            iconTone="warning"
          />
          <StatCard
            label="Monthly Recurring Revenue"
            value={mrrDisplay}
            icon={CreditCard}
            iconTone="secondary"
          />
        </section>

        <AppTabs
          defaultValue="invoices"
          items={[
            {
              value: "invoices",
              label: "SaaS Invoices",
              icon: Receipt,
              badge: invoicesQuery.data?.pagination.totalItems ?? invoices.length,
              content: (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SearchInput
                      value={invoiceList.search}
                      onChange={invoiceList.setSearch}
                      placeholder="Search invoice # or café..."
                      label="Search invoices"
                      isLoading={invoicesQuery.isFetching}
                      className="w-full max-w-sm"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedInvoiceIds.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3 py-1.5 text-body-sm">
                          <span className="font-medium text-foreground tabular-nums">
                            {selectedInvoiceIds.length} selected
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                await downloadPlatformInvoicesReport("xlsx", {
                                  ids: selectedInvoiceIds,
                                });
                                notify.success(
                                  "Exported selected invoices (Excel)",
                                );
                              } catch (err) {
                                notify.error(
                                  err instanceof Error
                                    ? err.message
                                    : "Failed to export Excel report",
                                );
                              }
                            }}
                            className="min-h-9 gap-1.5"
                          >
                            <FileSpreadsheet
                              className="size-4"
                              aria-hidden="true"
                            />
                            <span>Excel</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                await downloadPlatformInvoicesReport("pdf", {
                                  ids: selectedInvoiceIds,
                                });
                                notify.success(
                                  "Exported selected invoices (PDF)",
                                );
                              } catch (err) {
                                notify.error(
                                  err instanceof Error
                                    ? err.message
                                    : "Failed to export PDF report",
                                );
                              }
                            }}
                            className="min-h-9 gap-1.5"
                          >
                            <FileText className="size-4" aria-hidden="true" />
                            <span>PDF</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const selectedSet = new Set(selectedInvoiceIds);
                              const rows = invoices.filter((inv) =>
                                selectedSet.has(inv.invoiceId),
                              );
                              if (rows.length === 0) {
                                notify.info(
                                  "No selected invoices on this page to export",
                                );
                                return;
                              }
                              const header = [
                                "Invoice #",
                                "Café",
                                "Type",
                                "Status",
                                "Total (NPR)",
                                "Paid (NPR)",
                                "Due Date",
                              ].join(",");
                              const body = rows
                                .map((r) =>
                                  [
                                    r.invoiceNumber,
                                    `"${r.tenantName.replace(/"/g, '""')}"`,
                                    r.kind,
                                    r.status,
                                    (Number(r.totalPaisa) / 100).toFixed(2),
                                    (Number(r.paidPaisa) / 100).toFixed(2),
                                    r.dueAt ?? "",
                                  ].join(","),
                                )
                                .join("\n");
                              const blob = new Blob([`${header}\n${body}`], {
                                type: "text/csv;charset=utf-8;",
                              });
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement("a");
                              a.href = url;
                              a.download = `saas-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
                              a.click();
                              URL.revokeObjectURL(url);
                              notify.success(
                                `Exported ${rows.length} invoice(s)`,
                              );
                            }}
                            className="min-h-9 gap-1.5"
                          >
                            <Download className="size-4" aria-hidden="true" />
                            <span>CSV</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedInvoiceIds([])}
                            className="min-h-9"
                          >
                            Clear
                          </Button>
                        </div>
                      ) : (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                await downloadPlatformInvoicesReport("xlsx", {
                                  search: invoiceList.debouncedSearch,
                                });
                                notify.success(
                                  "Exported SaaS invoices Excel report",
                                );
                              } catch (err) {
                                notify.error(
                                  err instanceof Error
                                    ? err.message
                                    : "Failed to export Excel report",
                                );
                              }
                            }}
                            className="min-h-10 gap-1.5"
                          >
                            <FileSpreadsheet
                              className="size-4"
                              aria-hidden="true"
                            />
                            <span>Export Excel</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              try {
                                await downloadPlatformInvoicesReport("pdf", {
                                  search: invoiceList.debouncedSearch,
                                });
                                notify.success(
                                  "Exported SaaS invoices PDF report",
                                );
                              } catch (err) {
                                notify.error(
                                  err instanceof Error
                                    ? err.message
                                    : "Failed to export PDF report",
                                );
                              }
                            }}
                            className="min-h-10 gap-1.5"
                          >
                            <FileText className="size-4" aria-hidden="true" />
                            <span>Export PDF</span>
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {invoicesQuery.isLoading ? (
                    <Skeleton className="h-48 w-full rounded-xl" />
                  ) : (
                    <SaasInvoicesDataTable
                      invoices={invoices}
                      page={invoiceList.page}
                      pageSize={invoiceList.pageSize}
                      totalItems={
                        invoicesQuery.data?.pagination.totalItems ??
                        invoices.length
                      }
                      sortBy={invoiceList.sortBy ?? "issuedAt"}
                      sortOrder={invoiceList.sortOrder ?? "desc"}
                      selectedIds={selectedInvoiceIds}
                      onSelectedIdsChange={setSelectedInvoiceIds}
                      isFetching={invoicesQuery.isFetching}
                      onPageChange={invoiceList.setPage}
                      onPageSizeChange={invoiceList.setPageSize}
                      onSortChange={(nextSortBy, nextSortOrder) =>
                        invoiceList.setSort(
                          nextSortBy as
                            | "issuedAt"
                            | "dueAt"
                            | "totalPaisa"
                            | "status",
                          nextSortOrder,
                        )
                      }
                      onVerifyPayment={(invoice) => {
                        const remainingPaisa =
                          BigInt(invoice.totalPaisa) -
                          BigInt(invoice.paidPaisa);
                        setPayAmountNpr(
                          String(Math.max(0, Number(remainingPaisa) / 100)),
                        );
                        setPayRef(`REF-${Date.now()}`);
                        setPayNotes("");
                        setSelectedInvoice(invoice);
                      }}
                    />
                  )}
                </>
              ),
            },
            {
              value: "cafes",
              label: "Café Accounts & Renewals",
              icon: Store,
              badge: cafesQuery.data?.pagination.totalItems ?? cafes.length,
              content: (
                <>
                  <SearchInput
                    value={cafeList.search}
                    onChange={cafeList.setSearch}
                    placeholder="Search café name or owner..."
                    label="Search café accounts"
                    isLoading={cafesQuery.isFetching}
                    className="max-w-sm"
                  />
                  {cafesQuery.isLoading ? (
                    <Skeleton className="h-48 w-full rounded-xl" />
                  ) : (
                    <SaasBillingDataTable
                      cafes={cafes}
                      page={cafeList.page}
                      pageSize={cafeList.pageSize}
                      totalItems={
                        cafesQuery.data?.pagination.totalItems ?? cafes.length
                      }
                      isFetching={cafesQuery.isFetching}
                      onPageChange={cafeList.setPage}
                      onPageSizeChange={cafeList.setPageSize}
                      onRecordPayment={(cafe) => {
                        setSelectedCafe(cafe);
                        setSheetOpen(true);
                      }}
                    />
                  )}
                </>
              ),
            },
            {
              value: "promotions",
              label: "Promotions",
              icon: Tag,
              badge: promotionsQuery.data?.length ?? 0,
              content: (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-body-sm text-muted-foreground">
                      Manage platform-wide SaaS discount codes and promotional
                      offers.
                    </p>
                    <Button
                      type="button"
                      onClick={() => setPromoOpen(true)}
                      className="min-h-10 gap-2 rounded-full"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      <span>New Promotion</span>
                    </Button>
                  </div>
                  {promotionsQuery.isLoading ? (
                    <Skeleton className="h-40 w-full rounded-xl" />
                  ) : (promotionsQuery.data ?? []).length === 0 ? (
                    <div className="rounded-xl border border-border bg-card p-6 text-center text-body-sm text-muted-foreground">
                      No promotions created yet. Create a discount code to offer
                      SaaS plan discounts.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                      {(promotionsQuery.data ?? []).map((promo) => (
                        <div
                          key={promo.id}
                          className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-foreground">
                                <Tag
                                  className="size-4 text-primary-ink"
                                  aria-hidden="true"
                                />
                                {promo.code}
                              </span>
                              <StatusBadge
                                status={promo.isActive ? "active" : "paused"}
                              />
                            </div>
                            <p className="text-title-lg text-foreground tabular-nums">
                              {promo.discountType === "percentage_bps"
                                ? `${(promo.value / 100).toFixed(promo.value % 100 === 0 ? 0 : 2)}% off`
                                : `${formatPaisaAsNpr(promo.value)} off`}
                            </p>
                            <p className="text-body-sm text-muted-foreground capitalize">
                              Interval: {promo.billingInterval}
                              {promo.maxRedemptions
                                ? ` · Limit: ${promo.maxRedemptions}`
                                : ""}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                              togglePromoMutation.mutate({
                                id: promo.id,
                                isActive: !promo.isActive,
                              })
                            }
                            disabled={togglePromoMutation.isPending}
                            className="min-h-10 w-full rounded-full"
                          >
                            {promo.isActive
                              ? "Pause Promotion"
                              : "Activate Promotion"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ),
            },
          ]}
        />

        <Dialog open={promoOpen} onOpenChange={setPromoOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create SaaS Promotion</DialogTitle>
              <DialogDescription>
                Add an audited promotion code for café subscription billing.
              </DialogDescription>
            </DialogHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createPromoMutation.mutate();
              }}
              className="space-y-4"
            >
              <TextField
                label="Promotion Code"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="CHIYA20"
                required
              />
              <SelectField
                label="Discount Type"
                value={promoType}
                onValueChange={(v) =>
                  setPromoType(v as "percentage_bps" | "fixed_paisa")
                }
                options={[
                  { value: "percentage_bps", label: "Percentage (%)" },
                  { value: "fixed_paisa", label: "Fixed Amount (NPR)" },
                ]}
              />
              <TextField
                label={
                  promoType === "percentage_bps"
                    ? "Percentage (%)"
                    : "Discount (NPR)"
                }
                type="number"
                min="1"
                max={promoType === "percentage_bps" ? "100" : undefined}
                value={promoValue}
                onChange={(e) => setPromoValue(e.target.value)}
                required
              />
              <SelectField
                label="Eligible Billing Interval"
                value={promoInterval}
                onValueChange={(v) =>
                  setPromoInterval(v as "all" | "monthly" | "yearly")
                }
                options={[
                  { value: "all", label: "All Intervals" },
                  { value: "monthly", label: "Monthly" },
                  { value: "yearly", label: "Yearly" },
                ]}
              />
              <TextField
                label="Max Redemptions (optional)"
                type="number"
                min="1"
                value={promoMaxRedemptions}
                onChange={(e) => setPromoMaxRedemptions(e.target.value)}
              />
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setPromoOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={createPromoMutation.isPending}>
                  {createPromoMutation.isPending
                    ? "Creating..."
                    : "Create Promotion"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {sheetOpen ? (
        <Suspense fallback={null}>
          <SubscriptionSheet
            cafe={selectedCafe}
            open={sheetOpen}
            onOpenChange={setSheetOpen}
          />
        </Suspense>
      ) : null}

      <Dialog
        open={Boolean(selectedInvoice)}
        onOpenChange={(open) => {
          if (!open) setSelectedInvoice(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify SaaS Invoice Payment</DialogTitle>
            <DialogDescription>
              {selectedInvoice
                ? `Record authoritative payment for ${selectedInvoice.invoiceNumber} (${selectedInvoice.tenantName}).`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (selectedInvoice) {
                verifyMutation.mutate(selectedInvoice);
              }
            }}
            className="space-y-4"
          >
            <SelectField
              label="Payment Method"
              value={payMethod}
              onValueChange={(v) =>
                setPayMethod(
                  v as "bank_transfer" | "cash" | "fonepay" | "khalti" | "esewa",
                )
              }
              options={[
                { value: "bank_transfer", label: "Bank Transfer" },
                { value: "fonepay", label: "Fonepay" },
                { value: "khalti", label: "Khalti" },
                { value: "esewa", label: "eSewa" },
                { value: "cash", label: "Cash" },
              ]}
            />
            <TextField
              label="Amount (NPR)"
              type="number"
              min="1"
              step="0.01"
              value={payAmountNpr}
              onChange={(e) => setPayAmountNpr(e.target.value)}
              required
            />
            <TextField
              label="Provider / Bank Reference"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              required
            />
            <TextField
              label="Verification Notes (optional)"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedInvoice(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={verifyMutation.isPending}>
                {verifyMutation.isPending ? "Verifying..." : "Confirm Payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}

function SaasInvoicesDataTable({
  invoices,
  page,
  pageSize,
  totalItems,
  sortBy,
  sortOrder,
  selectedIds,
  onSelectedIdsChange,
  isFetching,
  onPageChange,
  onPageSizeChange,
  onSortChange,
  onVerifyPayment,
}: {
  invoices: readonly PlatformBillingInvoice[];
  page: number;
  pageSize: number;
  totalItems: number;
  sortBy: string;
  sortOrder: "asc" | "desc";
  selectedIds: readonly string[];
  onSelectedIdsChange: (nextIds: string[]) => void;
  isFetching: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onSortChange: (sortBy: string, sortOrder: "asc" | "desc") => void;
  onVerifyPayment: (invoice: PlatformBillingInvoice) => void;
}) {
  const columns = useMemo<ColumnDef<PlatformBillingInvoice>[]>(
    () => [
      {
        id: "invoiceNumber",
        header: "Invoice #",
        accessorKey: "invoiceNumber",
        enableSorting: false,
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: inv } }) => (
          <Link
            to={`/admin/billing/invoices/${inv.invoiceId}`}
            className="font-mono text-body-sm font-medium whitespace-nowrap text-primary-ink hover:underline"
          >
            {inv.invoiceNumber}
          </Link>
        ),
      },
      {
        id: "tenantName",
        header: "Café",
        accessorKey: "tenantName",
        enableSorting: false,
        cellClassName: "min-w-[200px] max-w-[280px]",
        cell: ({ row: { original: inv } }) => (
          <Link
            to={`/admin/cafes/${inv.tenantSlug}`}
            className="line-clamp-2 font-medium text-foreground hover:text-primary-ink hover:underline"
          >
            {inv.tenantName}
          </Link>
        ),
      },
      {
        id: "kind",
        header: "Type",
        accessorKey: "kind",
        enableSorting: false,
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: inv } }) => (
          <span className="capitalize whitespace-nowrap text-body-sm text-muted-foreground">
            {inv.kind.replace(/_/g, " ")}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: inv } }) => (
          <StatusBadge status={inv.status} />
        ),
      },
      {
        id: "totalPaisa",
        header: "Total",
        accessorFn: (inv) => Number(inv.totalPaisa),
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        cell: ({ row: { original: inv } }) => (
          <span className="tabular-nums font-medium whitespace-nowrap text-foreground">
            {formatPaisaAsNpr(inv.totalPaisa)}
          </span>
        ),
      },
      {
        id: "paidPaisa",
        header: "Paid",
        accessorFn: (inv) => Number(inv.paidPaisa),
        enableSorting: false,
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        cell: ({ row: { original: inv } }) => (
          <span className="tabular-nums whitespace-nowrap text-muted-foreground">
            {formatPaisaAsNpr(inv.paidPaisa)}
          </span>
        ),
      },
      {
        id: "dueAt",
        header: "Due Date",
        accessorKey: "dueAt",
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: inv } }) => (
          <span className="text-body-sm whitespace-nowrap text-muted-foreground tabular-nums">
            {formatTimestamp(inv.dueAt)}
          </span>
        ),
      },
      {
        id: "actions",
        header: <span className="block text-right">Actions</span>,
        enableSorting: false,
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: inv } }) => (
          <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
            {inv.status !== "paid" && inv.status !== "void" ? (
              <TableActionButton
                icon={Receipt}
                label={`Verify payment for ${inv.invoiceNumber}`}
                onClick={() => onVerifyPayment(inv)}
              />
            ) : null}
          </div>
        ),
      },
    ],
    [onVerifyPayment],
  );

  const navigate = useNavigate();

  return (
    <DataTable
      caption="Authoritative SaaS subscription invoices"
      mode="server"
      data={invoices}
      columns={columns}
      getRowId={(inv) => inv.invoiceId}
      onRowClick={(inv) => navigate(`/admin/billing/invoices/${inv.invoiceId}`)}
      selectable
      selectedIds={selectedIds}
      onSelectedIdsChange={onSelectedIdsChange}
      sorting={[{ id: sortBy, desc: sortOrder === "desc" }]}
      onSortingChange={(next) => {
        const first = next[0];
        if (!first) {
          onSortChange("issuedAt", "desc");
        } else {
          onSortChange(first.id, first.desc ? "desc" : "asc");
        }
      }}
      pagination={{ pageIndex: Math.max(0, page - 1), pageSize }}
      onPaginationChange={(next) => {
        if (next.pageSize !== pageSize) {
          onPageSizeChange(next.pageSize);
        } else {
          onPageChange(next.pageIndex + 1);
        }
      }}
      rowCount={totalItems}
      isFetching={isFetching}
    />
  );
}

function SaasBillingDataTable({
  cafes,
  page,
  pageSize,
  totalItems,
  isFetching,
  onPageChange,
  onPageSizeChange,
  onRecordPayment,
}: {
  cafes: readonly AdminCafeSummary[];
  page: number;
  pageSize: number;
  totalItems: number;
  isFetching: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onRecordPayment: (cafe: AdminCafeSummary) => void;
}) {
  const columns = useMemo<ColumnDef<AdminCafeSummary>[]>(
    () => [
      {
        id: "name",
        header: "Café",
        accessorKey: "name",
        cell: ({ row: { original: cafe } }) => (
          <Link
            to={`/admin/cafes/${cafe.slug}`}
            className="font-medium text-foreground hover:text-primary-ink hover:underline"
          >
            {cafe.name}
          </Link>
        ),
      },
      {
        id: "planId",
        header: "Plan",
        accessorKey: "planId",
        cell: ({ row: { original: cafe } }) => (
          <span className="whitespace-nowrap capitalize text-foreground">
            {cafe.planId}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cell: ({ row: { original: cafe } }) => (
          <StatusBadge status={cafe.status} />
        ),
      },
      {
        id: "renewal",
        header: "Next Renewal / Trial",
        accessorFn: (cafe) => cafe.subscriptionEndsAt ?? cafe.trialEndsAt ?? "",
        cell: ({ row: { original: cafe } }) => (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {formatTimestamp(cafe.subscriptionEndsAt ?? cafe.trialEndsAt)}
          </span>
        ),
      },
      {
        id: "lastPayment",
        header: "Last Payment",
        accessorFn: (cafe) => cafe.latestPayment?.amountNpr ?? 0,
        cell: ({ row: { original: cafe } }) => (
          <span className="text-body-sm text-foreground tabular-nums">
            {cafe.latestPayment
              ? `NPR ${cafe.latestPayment.amountNpr.toLocaleString()} (${cafe.latestPayment.paymentMethod.replace("_", " ")})`
              : "—"}
          </span>
        ),
      },
      {
        id: "actions",
        header: <span className="block text-right">Actions</span>,
        enableSorting: false,
        cell: ({ row: { original: cafe } }) => (
          <div className="flex justify-end">
            <TableActionButton
              icon={CreditCard}
              label={`Record payment for ${cafe.name}`}
              onClick={() => onRecordPayment(cafe)}
            />
          </div>
        ),
      },
    ],
    [onRecordPayment],
  );

  return (
    <DataTable
      caption="SaaS billing and tenant renewals"
      mode="server"
      data={cafes}
      columns={columns}
      getRowId={(cafe) => cafe.slug}
      pagination={{ pageIndex: Math.max(0, page - 1), pageSize }}
      onPaginationChange={(next) => {
        if (next.pageSize !== pageSize) {
          onPageSizeChange(next.pageSize);
        } else {
          onPageChange(next.pageIndex + 1);
        }
      }}
      rowCount={totalItems}
      isFetching={isFetching}
    />
  );
}

export default SaasBillingPage;
