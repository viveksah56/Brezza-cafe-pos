import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  ArrowRight,
  Building2,
  CheckCircle2,
  FileSpreadsheet,
  Info,
  Layers,
  PackageCheck,
  Store,
  Wifi,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { AppPagination } from "@/components/shared/pagination";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { usePagination } from "@/hooks/use-pagination";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import { ApiError } from "@/lib/api/api-error";
import { formatPaisaToNpr, parseNprInputToPaisaString } from "@/lib/money/paisa";
import {
  createAndDispatchTransfer,
  fetchMultiOutletIngredients,
  fetchMultiOutletMenuItems,
  fetchMultiOutletStockBalances,
  fetchMultiOutletSummary,
  fetchMultiOutletTransfers,
  receiveMultiOutletTransfer,
  upsertMenuOutletOverride,
  type MultiOutletMenuItem,
  type MultiOutletMetric,
} from "../api/multi-outlet.api";

type MultiOutletTab = "overview" | "menu-overrides" | "transfers" | "consolidated";

interface OverrideTarget {
  item: MultiOutletMenuItem;
  outlet: MultiOutletMetric;
}

export default function MultiOutletPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { user, tenant } = useAuth();
  const capabilities = tenant?.capabilities;
  const initialTab = ((): MultiOutletTab => {
    const t = searchParams.get("tab");
    if (t === "menu-overrides" || t === "transfers" || t === "consolidated") {
      return t;
    }
    return "overview";
  })();
  const [activeTab, setActiveTab] = useState<MultiOutletTab>(initialTab);
  const outletPagination = usePagination(12);
  const overridePagination = usePagination(15);
  const [selectedOutlet, setSelectedOutlet] = useState<MultiOutletMetric | null>(null);

  // Override dialog state
  const [overrideTarget, setOverrideTarget] = useState<OverrideTarget | null>(
    null,
  );
  const [overridePriceNpr, setOverridePriceNpr] = useState("");
  const [overrideAvailable, setOverrideAvailable] = useState(true);

  // Stock transfer form state
  const [fromOutletId, setFromOutletId] = useState("");
  const [toOutletId, setToOutletId] = useState("");
  const [ingredientId, setIngredientId] = useState("");
  const [transferQty, setTransferQty] = useState("1");
  const [transferNotes, setTransferNotes] = useState("");

  const multiOutletEnabled = capabilities?.features.multiOutlet ?? true;

  const summaryQuery = useQuery({
    queryKey: ["multi-outlet", "summary", tenant?.slug],
    queryFn: fetchMultiOutletSummary,
  });

  const menuQuery = useQuery({
    queryKey: ["multi-outlet", "menu", tenant?.slug],
    queryFn: fetchMultiOutletMenuItems,
    enabled: activeTab === "menu-overrides",
  });

  const ingredientsQuery = useQuery({
    queryKey: ["multi-outlet", "ingredients", tenant?.slug],
    queryFn: fetchMultiOutletIngredients,
    enabled: activeTab === "transfers" && multiOutletEnabled,
  });

  const balancesQuery = useQuery({
    queryKey: ["multi-outlet", "balances", tenant?.slug],
    queryFn: fetchMultiOutletStockBalances,
    enabled: activeTab === "transfers" && multiOutletEnabled,
  });

  const transfersQuery = useQuery({
    queryKey: ["multi-outlet", "transfers", tenant?.slug],
    queryFn: fetchMultiOutletTransfers,
    enabled: activeTab === "transfers" && multiOutletEnabled,
  });

  const outlets = useMemo(
    () => summaryQuery.data?.outlets ?? [],
    [summaryQuery.data?.outlets],
  );

  const effectiveFromOutletId = fromOutletId || outlets[0]?.outletId || "";
  const effectiveToOutletId =
    toOutletId ||
    outlets.find((o) => o.outletId !== effectiveFromOutletId)?.outletId ||
    "";
  const effectiveIngredientId =
    ingredientId || ingredientsQuery.data?.[0]?.ingredientId || "";

  const availableSourceMilli = useMemo(() => {
    const found = (balancesQuery.data ?? []).find(
      (b) =>
        b.outletId === effectiveFromOutletId &&
        b.ingredientId === effectiveIngredientId,
    );
    return found ? Number(found.onHandMilli) : 0;
  }, [balancesQuery.data, effectiveFromOutletId, effectiveIngredientId]);

  const overrideMutation = useMutation({
    mutationFn: (payload: {
      itemId: string;
      outletId: string;
      priceOverridePaisa: string | null;
      isAvailable: boolean;
    }) => upsertMenuOutletOverride(payload),
    onSuccess: () => {
      notify.success("Branch menu override saved.");
      setOverrideTarget(null);
      void queryClient.invalidateQueries({ queryKey: ["multi-outlet", "menu"] });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Failed to save branch menu override.";
      notify.error(msg);
    },
  });

  const transferMutation = useMutation({
    mutationFn: () => {
      const qtyNum = Number(transferQty);
      const milli = Math.round(qtyNum * 1000);
      if (!Number.isFinite(milli) || milli <= 0) {
        throw new Error("Enter a valid positive quantity.");
      }
      return createAndDispatchTransfer({
        fromOutletId: effectiveFromOutletId,
        toOutletId: effectiveToOutletId,
        ingredientId: effectiveIngredientId,
        requestedMilli: String(milli),
        notes: transferNotes.trim() || undefined,
      });
    },
    onSuccess: (res) => {
      notify.success(`Transfer ${res.transferNumber} dispatched.`);
      setTransferNotes("");
      void queryClient.invalidateQueries({ queryKey: ["multi-outlet"] });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Failed to dispatch stock transfer.";
      notify.error(msg);
    },
  });

  const receiveMutation = useMutation({
    mutationFn: receiveMultiOutletTransfer,
    onSuccess: () => {
      notify.success("Stock transfer marked as received.");
      void queryClient.invalidateQueries({ queryKey: ["multi-outlet"] });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Failed to receive stock transfer.";
      notify.error(msg);
    },
  });

  const openOverrideEditor = (item: MultiOutletMenuItem, outlet: MultiOutletMetric) => {
    const existing = item.outletOverrides?.find(
      (o) => o.outletId === outlet.outletId,
    );
    const paisa = existing?.priceOverridePaisa ?? item.basePricePaisa;
    setOverridePriceNpr((Number(paisa) / 100).toFixed(2));
    setOverrideAvailable(existing?.isAvailable ?? true);
    setOverrideTarget({ item, outlet });
  };

  const totals = summaryQuery.data?.totals;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, capabilities)}
      badgeLabel="Multi-Outlet"
      headerTitle="Multi-Outlet Management"
    >
      <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
        <PageHeader
          eyebrow={`Multi-Outlet · ${totals?.outletCount ?? outlets.length} Active Outlets`}
          title="Multi-Outlet Chain Command"
          description="Cross-branch telemetry, central menu price overrides, and inter-outlet stock transfers."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px]"
                onClick={() => setActiveTab("transfers")}
              >
                <ArrowLeftRight className="mr-2 size-4" aria-hidden="true" />
                Transfer Stock
              </Button>
              <Button
                type="button"
                className="min-h-[44px]"
                onClick={() => setActiveTab("menu-overrides")}
              >
                <Layers className="mr-2 size-4" aria-hidden="true" />
                Central Menu Overrides
              </Button>
              {summaryQuery.dataUpdatedAt > 0 ? (
                <span className="breeze-money inline-flex min-h-9 items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  Synced{" "}
                  {new Date(summaryQuery.dataUpdatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : null}
            </div>
          }
        />

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Consolidated Net Sales (Today)
            </p>
            <div className="mt-2 font-mono text-2xl font-bold text-foreground">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-32" />
              ) : (
                formatPaisaToNpr(totals?.totalNetSalesPaisa ?? "0")
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Across {totals?.outletCount ?? 0} active branches
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Today&apos;s Chain Orders
            </p>
            <div className="mt-2 font-mono text-2xl font-bold text-foreground">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-20" />
              ) : (
                (totals?.totalOrders ?? 0).toLocaleString()
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Live completed &amp; active tickets
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-muted-foreground">
                Live Terminal &amp; Sync Health
              </p>
              <Wifi className="size-4 text-primary-ink" aria-hidden="true" />
            </div>
            <div className="mt-2 font-mono text-2xl font-bold text-foreground">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                `${totals?.onlineDevices ?? 0} / ${totals?.totalDevices ?? 0} Online`
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Heartbeat within 15 mins
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-xs font-medium text-muted-foreground">
              Active Stock Transfers &amp; Alerts
            </p>
            <div className="mt-2 font-mono text-2xl font-bold text-foreground">
              {summaryQuery.isLoading ? (
                <Skeleton className="h-8 w-28" />
              ) : (
                `${totals?.inTransitTransfers ?? 0} In-Transit`
              )}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {totals?.lowStockAlerts ?? 0} open low-stock branch alerts
            </p>
          </div>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as MultiOutletTab)}
          className="space-y-6"
        >
          <TabsList className="!h-auto w-fit max-w-full flex-wrap justify-start gap-1 bg-muted/60 p-1">
            <TabsTrigger
              value="overview"
              className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3"
            >
              <Building2 className="size-4" aria-hidden="true" />
              Cross-Branch Overview
            </TabsTrigger>
            <TabsTrigger
              value="menu-overrides"
              className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3"
            >
              <Layers className="size-4" aria-hidden="true" />
              Menu &amp; Overrides
            </TabsTrigger>
            <TabsTrigger
              value="transfers"
              className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3"
            >
              <ArrowLeftRight className="size-4" aria-hidden="true" />
              Stock Transfers
            </TabsTrigger>
            <TabsTrigger
              value="consolidated"
              className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3"
            >
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              Tax &amp; Tally
            </TabsTrigger>
          </TabsList>

          {/* Tab 1: Cross-Branch Overview */}
          <TabsContent value="overview" className="mt-0 space-y-4">
            <div className="rounded-xl border border-border bg-card">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-4">
                <div>
                  <h2 className="font-heading text-lg font-semibold text-foreground">
                    Branch Performance &amp; Operational Health
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Live telemetry, terminal sync, and cash variance across all
                    outlets.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => navigate("/setup")}
                >
                  <Store className="mr-1.5 size-4" aria-hidden="true" />
                  Manage Branches
                </Button>
              </div>

              {summaryQuery.isLoading ? (
                <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  <Skeleton className="h-36 w-full rounded-xl" />
                  <Skeleton className="h-36 w-full rounded-xl" />
                  <Skeleton className="h-36 w-full rounded-xl" />
                </div>
              ) : outlets.length === 0 ? (
                <div className="p-8 text-center text-sm text-muted-foreground">
                  No outlets configured yet. Add your first branch in Café &amp; Branch Setup.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    {outlets
                      .slice(
                        outletPagination.pagination.pageIndex *
                          outletPagination.pagination.pageSize,
                        (outletPagination.pagination.pageIndex + 1) *
                          outletPagination.pagination.pageSize,
                      )
                      .map((outlet) => {
                        const allOnline =
                          outlet.totalDevices > 0 &&
                          outlet.onlineDevices === outlet.totalDevices;
                        return (
                          <button
                            key={outlet.outletId}
                            type="button"
                            onClick={() => setSelectedOutlet(outlet)}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <div className="flex w-full items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-foreground">
                                  {outlet.name}
                                </p>
                                <p className="truncate text-xs text-muted-foreground">
                                  {outlet.address || outlet.slug}
                                </p>
                              </div>
                              <StatusBadge
                                status={allOnline ? "online" : "warning"}
                                label={`${outlet.onlineDevices}/${outlet.totalDevices} terminals`}
                              />
                            </div>

                            <div className="grid w-full grid-cols-2 gap-2 border-t border-border/60 pt-3 text-xs">
                              <div>
                                <p className="text-muted-foreground">Net Sales</p>
                                <p className="breeze-money font-semibold text-foreground">
                                  {formatPaisaToNpr(outlet.todayNetSalesPaisa)}
                                </p>
                              </div>
                              <div>
                                <p className="text-muted-foreground">Orders / Avg</p>
                                <p className="text-foreground">
                                  {outlet.todayOrders} ·{" "}
                                  <span className="breeze-money">
                                    {formatPaisaToNpr(outlet.avgBillPaisa)}
                                  </span>
                                </p>
                              </div>
                              <div className="col-span-2 flex items-center justify-between text-muted-foreground">
                                <span>
                                  {outlet.voidRatePct}% voids ·{" "}
                                  <span className="breeze-money">
                                    {formatPaisaToNpr(outlet.cashVariancePaisa)} var
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1 font-medium text-primary-ink">
                                  Details
                                  <ArrowRight className="size-3.5" aria-hidden="true" />
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                  </div>
                  <div className="border-t border-border px-4 py-3">
                    <AppPagination
                      page={outletPagination.pagination.pageIndex + 1}
                      pageSize={outletPagination.pagination.pageSize}
                      totalItems={outlets.length}
                      onPageChange={(nextPage) =>
                        outletPagination.setPagination((prev) => ({
                          ...prev,
                          pageIndex: Math.max(0, nextPage - 1),
                        }))
                      }
                      onPageSizeChange={(nextSize) =>
                        outletPagination.setPagination({
                          pageIndex: 0,
                          pageSize: nextSize,
                        })
                      }
                    />
                  </div>
                </>
              )}
            </div>

            <Sheet
              open={Boolean(selectedOutlet)}
              onOpenChange={(open) => {
                if (!open) setSelectedOutlet(null);
              }}
            >
              <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
                {selectedOutlet ? (
                  <>
                    <SheetHeader>
                      <div className="flex items-start justify-between gap-2 pr-6">
                        <div className="min-w-0">
                          <SheetTitle className="truncate">
                            {selectedOutlet.name}
                          </SheetTitle>
                          <SheetDescription className="truncate">
                            {selectedOutlet.address || selectedOutlet.slug}
                          </SheetDescription>
                        </div>
                        <StatusBadge
                          status={
                            selectedOutlet.totalDevices > 0 &&
                            selectedOutlet.onlineDevices ===
                              selectedOutlet.totalDevices
                              ? "online"
                              : "warning"
                          }
                          label={`${selectedOutlet.onlineDevices}/${selectedOutlet.totalDevices} terminals`}
                        />
                      </div>
                    </SheetHeader>

                    <div className="mt-4 space-y-4 px-4 pb-6">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-border bg-muted/30 p-3">
                          <p className="text-xs text-muted-foreground">
                            Today Net Sales
                          </p>
                          <p className="breeze-money mt-1 text-base font-semibold text-foreground">
                            {formatPaisaToNpr(selectedOutlet.todayNetSalesPaisa)}
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3">
                          <p className="text-xs text-muted-foreground">
                            Orders &amp; Avg Bill
                          </p>
                          <p className="mt-1 text-base font-semibold text-foreground">
                            {selectedOutlet.todayOrders}{" "}
                            <span className="breeze-money text-xs font-normal text-muted-foreground">
                              ({formatPaisaToNpr(selectedOutlet.avgBillPaisa)})
                            </span>
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3">
                          <p className="text-xs text-muted-foreground">Void Rate</p>
                          <p className="mt-1 text-base font-semibold text-foreground">
                            {selectedOutlet.voidRatePct}%
                          </p>
                        </div>
                        <div className="rounded-xl border border-border bg-muted/30 p-3">
                          <p className="text-xs text-muted-foreground">
                            Cash Variance
                          </p>
                          <p className="breeze-money mt-1 text-base font-semibold text-foreground">
                            {formatPaisaToNpr(selectedOutlet.cashVariancePaisa)}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2">
                        <Button
                          type="button"
                          className="breeze-primary-button min-h-touch w-full gap-2"
                          onClick={() => {
                            setSelectedOutlet(null);
                            navigate("/pos/terminal");
                          }}
                        >
                          <ArrowRight className="size-4" aria-hidden="true" />
                          Open POS Terminal
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-touch w-full gap-2"
                          onClick={() => {
                            setSelectedOutlet(null);
                            navigate("/setup");
                          }}
                        >
                          <Store className="size-4" aria-hidden="true" />
                          Manage Branch in Setup
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-touch w-full gap-2"
                          onClick={() => {
                            setToOutletId(selectedOutlet.outletId);
                            setSelectedOutlet(null);
                            setActiveTab("transfers");
                          }}
                        >
                          <ArrowLeftRight className="size-4" aria-hidden="true" />
                          Transfer Stock to Branch
                        </Button>
                      </div>
                    </div>
                  </>
                ) : null}
              </SheetContent>
            </Sheet>
          </TabsContent>

          {/* Tab 2: Central Menu & Price Overrides */}
          <TabsContent value="menu-overrides" className="mt-0 space-y-4">
            <Alert className="border-border bg-primary-soft/30">
              <Info className="size-4 text-primary-ink" />
              <AlertTitle className="text-foreground">
                Central Base Pricing + Branch Overrides
              </AlertTitle>
              <AlertDescription className="text-muted-foreground">
                Central base prices apply to all branches unless overridden per
                outlet. Click any branch cell to customize its price or 86&apos;d
                availability.
              </AlertDescription>
            </Alert>

            <div className="rounded-xl border border-border bg-card">
              <DataTable
                data={menuQuery.data ?? []}
                columns={
                  [
                    {
                      accessorKey: "nameEn",
                      header: "Menu Item (EN / NE)",
                      cell: ({ row }) => (
                        <div>
                          <p className="font-semibold text-foreground">
                            {row.original.nameEn}
                          </p>
                          {row.original.nameNe ? (
                            <p className="font-devanagari text-xs text-muted-foreground">
                              {row.original.nameNe}
                            </p>
                          ) : null}
                        </div>
                      ),
                    },
                    {
                      id: "basePrice",
                      header: "Base Multi-Outlet Price",
                      cell: ({ row }) => (
                        <span className="breeze-money font-semibold text-foreground">
                          {formatPaisaToNpr(row.original.basePricePaisa)}
                        </span>
                      ),
                    },
                    ...outlets.map(
                      (o): ColumnDef<NonNullable<typeof menuQuery.data>[number]> => ({
                        id: `outlet-${o.outletId}`,
                        header: o.name,
                        cell: ({ row }) => {
                          const item = row.original;
                          const ov = item.outletOverrides?.find(
                            (x) => x.outletId === o.outletId,
                          );
                          const effPaisa =
                            ov?.priceOverridePaisa ?? item.basePricePaisa;
                          const isAvail = ov ? ov.isAvailable : true;
                          const isCustom =
                            ov?.priceOverridePaisa !== undefined &&
                            ov?.priceOverridePaisa !== null &&
                            ov.priceOverridePaisa !== item.basePricePaisa;
                          return (
                            <button
                              type="button"
                              onClick={() => openOverrideEditor(item, o)}
                              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-left transition-colors hover:border-primary-ink/40 hover:bg-primary-soft/20"
                            >
                              <span className="breeze-money block text-xs font-semibold text-foreground">
                                {!isAvail ? "86'd" : formatPaisaToNpr(effPaisa)}
                              </span>
                              <span className="block text-[11px] text-muted-foreground">
                                {!isAvail
                                  ? "Unavailable"
                                  : isCustom
                                    ? "Custom Override"
                                    : "Base"}
                              </span>
                            </button>
                          );
                        },
                      }),
                    ),
                  ] satisfies ColumnDef<NonNullable<typeof menuQuery.data>[number]>[]
                }
                getRowId={(item) => item.itemId}
                pagination={overridePagination.pagination}
                onPaginationChange={overridePagination.setPagination}
                rowCount={(menuQuery.data ?? []).length}
                isLoading={menuQuery.isLoading}
                emptyMessage="No menu items found. Create menu items in Menu & Pricing."
                caption="Central Menu & Branch Price Overrides"
              />
            </div>
          </TabsContent>

          {/* Tab 3: Inter-Outlet Stock Transfers */}
          <TabsContent value="transfers" className="mt-0">
            {!multiOutletEnabled ? (
              <Alert>
                <Building2 className="size-4" />
                <AlertTitle>Multi-outlet transfers require Pro plan</AlertTitle>
                <AlertDescription>
                  Upgrade to Pro or Enterprise to dispatch and receive
                  inter-outlet stock transfers.
                </AlertDescription>
              </Alert>
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Transfer Feed */}
                <section className="space-y-4 rounded-xl border border-border bg-card p-6 lg:col-span-7">
                  <div>
                    <h2 className="font-heading text-lg font-semibold text-foreground">
                      Inter-Outlet Stock Transfers
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Tracked central roastery &amp; commissary dispatches.
                    </p>
                  </div>

                  {transfersQuery.isLoading ? (
                    <div className="space-y-2">
                      <Skeleton className="h-20 w-full" />
                      <Skeleton className="h-20 w-full" />
                    </div>
                  ) : (transfersQuery.data?.length ?? 0) === 0 ? (
                    <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                      No inter-outlet stock transfers recorded yet.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {transfersQuery.data?.map((trf) => {
                        const lineSummary = trf.lines
                          .map(
                            (l) =>
                              `${l.ingredientName} (${(Number(l.requestedMilli) / 1000).toFixed(2)} ${l.baseUnit})`,
                          )
                          .join(", ");
                        return (
                          <div
                            key={trf.transferId}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-4"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-mono text-xs font-bold text-foreground">
                                  {trf.transferNumber}
                                </span>
                                <StatusBadge
                                  status={trf.status}
                                  label={trf.status.replace("_", " ")}
                                />
                              </div>
                              <p className="text-sm font-semibold text-foreground">
                                {trf.fromOutlet.name} → {trf.toOutlet.name}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {lineSummary}
                              </p>
                            </div>
                            {trf.status === "dispatched" ? (
                              <Button
                                type="button"
                                size="sm"
                                className="min-h-[40px]"
                                disabled={receiveMutation.isPending}
                                onClick={() =>
                                  receiveMutation.mutate({
                                    transferId: trf.transferId,
                                    lines: trf.lines.map((l) => ({
                                      transferLineId: l.transferLineId,
                                      receivedMilli: l.requestedMilli,
                                    })),
                                  })
                                }
                              >
                                <PackageCheck
                                  className="mr-1.5 size-4"
                                  aria-hidden="true"
                                />
                                Mark Received
                              </Button>
                            ) : (
                              <Badge variant="outline">
                                <CheckCircle2
                                  className="mr-1 size-3.5 text-success-soft-foreground"
                                  aria-hidden="true"
                                />
                                Reconciled
                              </Badge>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Create Stock Transfer */}
                <section className="space-y-4 rounded-xl border border-border bg-card p-6 lg:col-span-5">
                  <div>
                    <h2 className="font-heading text-lg font-semibold text-foreground">
                      Create Stock Transfer
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Move raw ingredients between branches with live stock
                      ledger tracking.
                    </p>
                  </div>

                  {outlets.length < 2 ? (
                    <Alert>
                      <Store className="size-4" />
                      <AlertTitle>Second branch required</AlertTitle>
                      <AlertDescription>
                        Add at least 2 branches in Café &amp; Branch Setup to
                        dispatch inter-outlet transfers.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <div className="space-y-3">
                      <SelectField
                        label="Source Outlet"
                        value={effectiveFromOutletId}
                        onValueChange={setFromOutletId}
                        triggerClassName="min-h-[44px]"
                        options={outlets.map((o) => ({
                          value: o.outletId,
                          label: o.name,
                        }))}
                      />
                      <SelectField
                        label="Destination Outlet"
                        value={effectiveToOutletId}
                        onValueChange={setToOutletId}
                        triggerClassName="min-h-[44px]"
                        options={outlets.map((o) => ({
                          value: o.outletId,
                          label: o.name,
                          disabled: o.outletId === effectiveFromOutletId,
                        }))}
                      />
                      <SelectField
                        label="Ingredient"
                        value={effectiveIngredientId}
                        onValueChange={setIngredientId}
                        triggerClassName="min-h-[44px]"
                        options={(ingredientsQuery.data ?? []).map((ing) => ({
                          value: ing.ingredientId,
                          label: `${ing.nameEn} (${ing.baseUnit})`,
                        }))}
                      />
                      <p className="text-xs text-muted-foreground">
                        Available at source:{" "}
                        <span className="font-mono font-semibold text-foreground">
                          {(availableSourceMilli / 1000).toFixed(2)} units
                        </span>
                      </p>
                      <TextField
                        label="Transfer Quantity"
                        value={transferQty}
                        onChange={(e) => setTransferQty(e.target.value)}
                        placeholder="5"
                      />
                      <TextField
                        label="Dispatch Note (optional)"
                        value={transferNotes}
                        onChange={(e) => setTransferNotes(e.target.value)}
                        placeholder="Morning roastery replenishment"
                      />
                      <Button
                        type="button"
                        className="h-auto min-h-[44px] w-full whitespace-normal px-4 py-2.5 text-center"
                        disabled={
                          transferMutation.isPending ||
                          !effectiveFromOutletId ||
                          !effectiveToOutletId ||
                          effectiveFromOutletId === effectiveToOutletId ||
                          !effectiveIngredientId
                        }
                        onClick={() => transferMutation.mutate()}
                      >
                        <ArrowLeftRight
                          className="mr-2 size-4"
                          aria-hidden="true"
                        />
                        {transferMutation.isPending
                          ? "Dispatching Transfer..."
                          : "Dispatch Inter-Outlet Transfer"}
                      </Button>
                    </div>
                  )}
                </section>
              </div>
            )}
          </TabsContent>

          {/* Tab 4: Consolidated Tax & Tally */}
          <TabsContent value="consolidated" className="mt-0">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-6">
              <div className="space-y-1">
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  Consolidated IRD VAT &amp; Tally Export
                </h2>
                <p className="text-sm text-muted-foreground">
                  Combined taxable sales, 13% VAT, and inter-branch stock
                  valuation across {totals?.outletCount ?? outlets.length}{" "}
                  outlets.
                </p>
              </div>
              <Button
                type="button"
                className="min-h-[44px]"
                onClick={() => navigate("/reports")}
              >
                <FileSpreadsheet className="mr-2 size-4" aria-hidden="true" />
                Open Reports &amp; Tally Export
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Branch Price & Availability Override Dialog */}
      <Dialog
        open={Boolean(overrideTarget)}
        onOpenChange={(open) => {
          if (!open) setOverrideTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {overrideTarget?.item.nameEn} — {overrideTarget?.outlet.name}
            </DialogTitle>
            <DialogDescription>
              Customize branch price or mark this item unavailable (86&apos;d)
              for {overrideTarget?.outlet.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <TextField
              label="Custom Branch Price (NPR)"
              value={overridePriceNpr}
              onChange={(e) => setOverridePriceNpr(e.target.value)}
              placeholder="380.00"
            />
            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-muted/20 px-3 py-2.5 text-sm">
              <input
                type="checkbox"
                checked={overrideAvailable}
                onChange={(e) => setOverrideAvailable(e.target.checked)}
                className="size-4 accent-primary"
              />
              <span className="text-foreground">Available at this Branch</span>
            </label>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              disabled={overrideMutation.isPending}
              onClick={() => {
                if (!overrideTarget) return;
                overrideMutation.mutate({
                  itemId: overrideTarget.item.itemId,
                  outletId: overrideTarget.outlet.outletId,
                  priceOverridePaisa: null,
                  isAvailable: true,
                });
              }}
            >
              Reset to Base Price
            </Button>
            <Button
              type="button"
              className="min-h-[44px]"
              disabled={overrideMutation.isPending}
              onClick={() => {
                if (!overrideTarget) return;
                overrideMutation.mutate({
                  itemId: overrideTarget.item.itemId,
                  outletId: overrideTarget.outlet.outletId,
                  priceOverridePaisa:
                    parseNprInputToPaisaString(overridePriceNpr),
                  isAvailable: overrideAvailable,
                });
              }}
            >
              Apply Override
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}
