import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileText,
  Layers,
  PackageCheck,
  PackagePlus,
  Plus,
  ShoppingCart,
  SlidersHorizontal,
  Trash2,
  Truck,
} from "lucide-react";
import { useMemo, useState } from "react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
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
import { PurchaseOrderStatus, UserRole } from "@/lib/enums/domain.enum";
import { usePagination } from "@/hooks/use-pagination";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import { normalizeClientRole } from "@/lib/rbac";
import {
  acknowledgeInventoryAlert,
  approvePurchaseOrder,
  createPurchaseOrder,
  createStockAdjustment,
  createStockCount,
  createSupplier,
  downloadInventoryWorkbookXlsx,
  downloadPurchaseOrderGrnPdf,
  fetchIngredients,
  fetchInventoryDashboardSummary,
  fetchPurchaseOrders,
  fetchStockAdjustments,
  fetchStockCounts,
  fetchSuppliers,
  postStockCount,
  type PurchaseOrderItem,
  receivePurchaseOrder,
  recordOpeningStock,
  type StockCountItem,
} from "../api/inventory.api";
import { InventoryPanels } from "../components/inventory-panels";

export type InventoryWorkspaceTab =
  | "overview"
  | "ingredients"
  | "purchasing"
  | "counts"
  | "wastage";

function formatMilli(milliStr: string, unit: string): string {
  const n = BigInt(milliStr || "0");
  const whole = n / 1000n;
  const frac = (n < 0n ? -n : n) % 1000n;
  if (frac === 0n) return `${whole.toString()} ${unit}`;
  return `${whole.toString()}.${frac.toString().padStart(3, "0").replace(/0+$/, "")} ${unit}`;
}

export default function InventoryDashboardPage({
  initialTab = "overview",
}: {
  initialTab?: InventoryWorkspaceTab;
}) {
  const queryClient = useQueryClient();
  const { user, tenant } = useAuth();
  const canonicalRole = normalizeClientRole(user?.role);
  const canApprove =
    canonicalRole === UserRole.OWNER || canonicalRole === UserRole.MANAGER;
  const capabilities = tenant?.capabilities;
  const inventoryEnabled = capabilities?.features?.inventory ?? false;

  const [activeTab, setActiveTab] = useState<InventoryWorkspaceTab>(initialTab);

  // Opening Stock Sheet
  const [openingSheetOpen, setOpeningSheetOpen] = useState(false);
  const [openingIngId, setOpeningIngId] = useState("");
  const [openingQty, setOpeningQty] = useState("100");
  const [openingCostNpr, setOpeningCostNpr] = useState("0");
  const [openingReason, setOpeningReason] = useState("Initial opening stock");

  // Supplier Sheet
  const [supplierSheetOpen, setSupplierSheetOpen] = useState(false);
  const [supName, setSupName] = useState("");
  const [supPhone, setSupPhone] = useState("");
  const [supEmail, setSupEmail] = useState("");

  // Purchase Order Sheet
  const [poSheetOpen, setPoSheetOpen] = useState(false);
  const [poSupplierId, setPoSupplierId] = useState("");
  const [poIngId, setPoIngId] = useState("");
  const [poQty, setPoQty] = useState("10");
  const [poUnitCostNpr, setPoUnitCostNpr] = useState("100");

  // Receive Goods Sheet
  const [receiveTarget, setReceiveTarget] = useState<PurchaseOrderItem | null>(
    null,
  );
  const [receiveQtyByLine, setReceiveQtyByLine] = useState<
    Record<string, string>
  >({});

  // Stock Count Sheet
  const [countSheetOpen, setCountSheetOpen] = useState(false);
  const [countIngId, setCountIngId] = useState("");
  const [countQty, setCountQty] = useState("0");
  const [countNotes, setCountNotes] = useState("");

  // Adjustment Sheet
  const [adjSheetOpen, setAdjSheetOpen] = useState(false);
  const [adjIngId, setAdjIngId] = useState("");
  const [adjDelta, setAdjDelta] = useState("1");
  const [adjReason, setAdjReason] = useState("");

  const poPagination = usePagination(10);
  const countPagination = usePagination(10);
  const adjPagination = usePagination(10);

  const effectiveOutletId = undefined;

  const summaryQuery = useQuery({
    queryKey: ["inventory-dashboard", tenant?.slug, effectiveOutletId],
    queryFn: () => fetchInventoryDashboardSummary(effectiveOutletId),
    enabled: inventoryEnabled,
  });

  const ingredientsQuery = useQuery({
    queryKey: ["inventory-ingredients", tenant?.slug, effectiveOutletId],
    queryFn: () => fetchIngredients(effectiveOutletId),
    enabled: inventoryEnabled,
  });

  const suppliersQuery = useQuery({
    queryKey: ["inventory-suppliers", tenant?.slug],
    queryFn: fetchSuppliers,
    enabled: inventoryEnabled && activeTab === "purchasing",
  });

  const purchaseOrdersQuery = useQuery({
    queryKey: ["inventory-purchase-orders", tenant?.slug, effectiveOutletId],
    queryFn: () => fetchPurchaseOrders(effectiveOutletId),
    enabled: inventoryEnabled && activeTab === "purchasing",
  });

  const countsQuery = useQuery({
    queryKey: ["inventory-counts", tenant?.slug, effectiveOutletId],
    queryFn: () => fetchStockCounts(effectiveOutletId),
    enabled: inventoryEnabled && activeTab === "counts",
  });

  const adjustmentsQuery = useQuery({
    queryKey: ["inventory-adjustments", tenant?.slug, effectiveOutletId],
    queryFn: () => fetchStockAdjustments(effectiveOutletId),
    enabled: inventoryEnabled && activeTab === "counts",
  });

  const invalidateAllInventory = () => {
    void queryClient.invalidateQueries({ queryKey: ["inventory-dashboard"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-ingredients"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-purchase-orders"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-counts"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-adjustments"] });
    void queryClient.invalidateQueries({ queryKey: ["inventory-suppliers"] });
  };

  const ackAlertMutation = useMutation({
    mutationFn: acknowledgeInventoryAlert,
    onSuccess: () => {
      notify.success("Alert acknowledged");
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to acknowledge alert"),
  });

  const openingMutation = useMutation({
    mutationFn: recordOpeningStock,
    onSuccess: (res) => {
      notify.success(
        res.idempotentReplay
          ? "Opening stock already recorded"
          : "Opening stock recorded in ledger",
      );
      setOpeningSheetOpen(false);
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to record opening stock"),
  });

  const supplierMutation = useMutation({
    mutationFn: createSupplier,
    onSuccess: (sup) => {
      notify.success(`Supplier "${sup.name}" created`);
      setSupName("");
      setSupPhone("");
      setSupEmail("");
      setSupplierSheetOpen(false);
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to create supplier"),
  });

  const poMutation = useMutation({
    mutationFn: createPurchaseOrder,
    onSuccess: (po) => {
      notify.success(`Purchase Order ${po.poNumber} created`);
      setPoSheetOpen(false);
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to create PO"),
  });

  const approvePoMutation = useMutation({
    mutationFn: approvePurchaseOrder,
    onSuccess: () => {
      notify.success("Purchase order approved");
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to approve PO"),
  });

  const receivePoMutation = useMutation({
    mutationFn: ({
      poId,
      lines,
    }: {
      poId: string;
      lines: Array<{ poLineId: string; receivedMilli: string }>;
    }) =>
      receivePurchaseOrder(poId, {
        idempotencyKey: `ui-grn-${poId}-${Date.now()}`,
        lines,
      }),
    onSuccess: () => {
      notify.success("Goods received and stock ledger updated");
      setReceiveTarget(null);
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to receive goods"),
  });

  const countMutation = useMutation({
    mutationFn: createStockCount,
    onSuccess: () => {
      notify.success("Physical stock count saved");
      setCountSheetOpen(false);
      setCountNotes("");
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to create stock count"),
  });

  const postCountMutation = useMutation({
    mutationFn: ({ countId, version }: { countId: string; version: number }) =>
      postStockCount(countId, version),
    onSuccess: () => {
      notify.success("Stock count posted and reconciled");
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to post stock count"),
  });

  const adjMutation = useMutation({
    mutationFn: createStockAdjustment,
    onSuccess: () => {
      notify.success("Stock adjustment committed");
      setAdjSheetOpen(false);
      setAdjReason("");
      invalidateAllInventory();
    },
    onError: (err) => notify.error(err.message || "Failed to post adjustment"),
  });

  const ingredients = useMemo(
    () => ingredientsQuery.data ?? [],
    [ingredientsQuery.data],
  );
  const suppliers = useMemo(
    () => suppliersQuery.data ?? [],
    [suppliersQuery.data],
  );
  const purchaseOrders = useMemo(
    () => purchaseOrdersQuery.data ?? [],
    [purchaseOrdersQuery.data],
  );
  const stockCounts = useMemo(() => countsQuery.data ?? [], [countsQuery.data]);
  const adjustments = useMemo(
    () => adjustmentsQuery.data ?? [],
    [adjustmentsQuery.data],
  );

  const summary = summaryQuery.data;

  const openReceiveSheet = (po: PurchaseOrderItem) => {
    const defaults: Record<string, string> = {};
    for (const l of po.lines) {
      const remaining = BigInt(l.orderedMilli) - BigInt(l.receivedMilli);
      defaults[l.poLineId] = remaining > 0n ? (Number(remaining) / 1000).toString() : "0";
    }
    setReceiveQtyByLine(defaults);
    setReceiveTarget(po);
  };

  const poColumns = useMemo<ColumnDef<PurchaseOrderItem>[]>(
    () => [
      {
        accessorKey: "poNumber",
        header: "PO #",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-semibold">
            {row.original.poNumber}
          </span>
        ),
      },
      {
        accessorKey: "supplierName",
        header: "Supplier",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.supplierName}</p>
            <p className="text-xs text-muted-foreground">{row.original.outletName}</p>
          </div>
        ),
      },
      {
        id: "items",
        header: "Lines",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.lines.length} item(s)
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge
            status={
              row.original.status === PurchaseOrderStatus.RECEIVED
                ? "active"
                : row.original.status === PurchaseOrderStatus.CANCELLED
                  ? "suspended"
                  : row.original.status === PurchaseOrderStatus.APPROVED
                    ? "online"
                    : "warning"
            }
            label={row.original.status.replaceAll("_", " ")}
          />
        ),
      },
      {
        id: "actions",
        header: "Actions",
        cell: ({ row }) => {
          const po = row.original;
          return (
            <div className="flex flex-wrap justify-end gap-1.5">
              {po.status === PurchaseOrderStatus.DRAFT && canApprove ? (
                <Button
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={approvePoMutation.isPending}
                  onClick={() => approvePoMutation.mutate(po.poId)}
                >
                  Approve
                </Button>
              ) : null}
              {(po.status === PurchaseOrderStatus.APPROVED || po.status === PurchaseOrderStatus.PARTIALLY_RECEIVED) ? (
                <Button
                  type="button"
                  size="xs"
                  onClick={() => openReceiveSheet(po)}
                >
                  Receive
                </Button>
              ) : null}
              <Button
                type="button"
                size="xs"
                variant="ghost"
                onClick={() => void downloadPurchaseOrderGrnPdf(po.poId, po.poNumber)}
              >
                <FileText className="mr-1 size-3.5" aria-hidden="true" />
                GRN PDF
              </Button>
            </div>
          );
        },
      },
    ],
    [approvePoMutation, canApprove],
  );

  const countColumns = useMemo<ColumnDef<StockCountItem>[]>(
    () => [
      {
        id: "outlet",
        header: "Outlet",
        cell: ({ row }) => (
          <span className="font-medium text-foreground">{row.original.outletName}</span>
        ),
      },
      {
        id: "lines",
        header: "Counted Lines",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.lines.length} ingredient(s)
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.status === "posted" ? "active" : "warning"}
            label={row.original.status}
          />
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleDateString()}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Action",
        cell: ({ row }) =>
          row.original.status === "draft" && canApprove ? (
            <div className="flex justify-end">
              <Button
                type="button"
                size="xs"
                disabled={postCountMutation.isPending}
                onClick={() =>
                  postCountMutation.mutate({
                    countId: row.original.countId,
                    version: row.original.version,
                  })
                }
              >
                Post &amp; Reconcile
              </Button>
            </div>
          ) : null,
      },
    ],
    [canApprove, postCountMutation],
  );

  const outletIdForMutations =
    effectiveOutletId ||
    summary?.alerts[0]?.outletId ||
    purchaseOrders[0]?.outletId ||
    "";

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, capabilities)}
      badgeLabel="Inventory Control"
      headerTitle="Inventory Staff Workspace"
    >
      <div className="mx-auto min-w-0 max-w-7xl space-y-6">
        <PageHeader
          eyebrow={`Inventory · ${tenant?.name ?? "Café Workspace"}`}
          title="Inventory Stock, Purchasing & Control"
          description="Manage raw ingredients, opening stock, purchase orders, goods receiving, physical stock counts, and wastage through the authoritative stock ledger."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {summaryQuery.dataUpdatedAt > 0 ? (
                <span className="breeze-money inline-flex min-h-9 items-center rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                  Synced{" "}
                  {new Date(summaryQuery.dataUpdatedAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : null}
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] gap-2"
                onClick={() => {
                  if (!outletIdForMutations) {
                    notify.info("Select or open an outlet first");
                  }
                  setOpeningSheetOpen(true);
                }}
              >
                <PackagePlus className="size-4" aria-hidden="true" />
                Opening Stock
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-[44px] gap-2"
                onClick={() => void downloadInventoryWorkbookXlsx(effectiveOutletId)}
              >
                <Download className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
            </div>
          }
        />

        {!inventoryEnabled ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
            Recipe Inventory &amp; Costing is not enabled on your current subscription plan.
          </div>
        ) : (
          <>
            {/* KPI Grid */}
            {summaryQuery.isLoading ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-24 rounded-xl" />
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Active Ingredients"
                  value={summary?.kpis.activeIngredients ?? 0}
                  hint={`${summary?.kpis.inStockIngredients ?? 0} in stock`}
                  icon={Layers}
                />
                <StatCard
                  label="Low / Out of Stock"
                  value={`${summary?.kpis.lowStockIngredients ?? 0} / ${summary?.kpis.outOfStockIngredients ?? 0}`}
                  hint={`${summary?.kpis.openAlerts ?? 0} open alert(s)`}
                  icon={AlertTriangle}
                />
                <StatCard
                  label="Pending POs / Transfers"
                  value={`${summary?.kpis.pendingPurchaseOrders ?? 0} / ${summary?.kpis.pendingTransfers ?? 0}`}
                  hint={`${summary?.kpis.openCounts ?? 0} open stock count(s)`}
                  icon={Truck}
                />
                {summary?.canViewCost && summary.kpis.totalValuationPaisa ? (
                  <StatCard
                    label="Stock Valuation"
                    value={formatPaisaToNpr(summary.kpis.totalValuationPaisa)}
                    hint={`${summary.kpis.wasteRecords} wastage record(s)`}
                    icon={PackageCheck}
                  />
                ) : (
                  <StatCard
                    label="Wastage Records"
                    value={summary?.kpis.wasteRecords ?? 0}
                    hint="Authoritative stock ledger"
                    icon={Trash2}
                  />
                )}
              </div>
            )}

            <Tabs
              value={activeTab}
              onValueChange={(v) => setActiveTab(v as InventoryWorkspaceTab)}
              className="space-y-4"
            >
              <TabsList className="flex !h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-muted/60 p-1">
                <TabsTrigger value="overview" className="min-h-10 flex-none gap-2">
                  <AlertTriangle className="size-4" aria-hidden="true" />
                  Overview &amp; Alerts
                </TabsTrigger>
                <TabsTrigger value="ingredients" className="min-h-10 flex-none gap-2">
                  <Layers className="size-4" aria-hidden="true" />
                  Ingredients &amp; Stock
                </TabsTrigger>
                <TabsTrigger value="purchasing" className="min-h-10 flex-none gap-2">
                  <ShoppingCart className="size-4" aria-hidden="true" />
                  Suppliers &amp; Purchasing
                </TabsTrigger>
                <TabsTrigger value="counts" className="min-h-10 flex-none gap-2">
                  <ClipboardCheck className="size-4" aria-hidden="true" />
                  Counts &amp; Adjustments
                </TabsTrigger>
                <TabsTrigger value="wastage" className="min-h-10 flex-none gap-2">
                  <ArrowLeftRight className="size-4" aria-hidden="true" />
                  Movements &amp; Wastage
                </TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4">
                <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
                  <section className="min-w-0 rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-heading text-base font-semibold text-foreground">
                        Actionable Stock Alerts
                      </h2>
                      <StatusBadge
                        status={(summary?.alerts.length ?? 0) > 0 ? "warning" : "active"}
                        label={`${summary?.alerts.length ?? 0} active`}
                      />
                    </div>
                    {!summary?.alerts.length ? (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        All ingredients are above reorder thresholds.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {summary.alerts.map((alert) => (
                          <div
                            key={alert.alertId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 p-3 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-foreground">
                                {alert.ingredientName} ({alert.outletName})
                              </p>
                              <p className="text-muted-foreground">
                                On hand: {formatMilli(alert.onHandMilli, alert.baseUnit)} ·
                                Threshold: {formatMilli(alert.thresholdMilli, alert.baseUnit)}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusBadge
                                status={
                                  alert.status === "open" ? "warning" : "online"
                                }
                                label={alert.status}
                              />
                              {alert.status === "open" ? (
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="outline"
                                  disabled={ackAlertMutation.isPending}
                                  onClick={() => ackAlertMutation.mutate(alert.alertId)}
                                >
                                  <CheckCircle2 className="mr-1 size-3" aria-hidden="true" />
                                  Acknowledge
                                </Button>
                              ) : null}
                              <Button
                                type="button"
                                size="xs"
                                variant="ghost"
                                onClick={() => {
                                  setPoIngId(alert.ingredientId);
                                  setActiveTab("purchasing");
                                  setPoSheetOpen(true);
                                }}
                              >
                                Replenish PO
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>

                  <section className="min-w-0 rounded-xl border border-border bg-card p-4">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-heading text-base font-semibold text-foreground">
                        Recent Stock Movements
                      </h2>
                      <Button
                        type="button"
                        size="xs"
                        variant="ghost"
                        onClick={() => setActiveTab("wastage")}
                      >
                        Full Ledger
                      </Button>
                    </div>
                    {!summary?.recentMovements.length ? (
                      <p className="py-6 text-center text-xs text-muted-foreground">
                        No stock movements posted yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {summary.recentMovements.map((m) => (
                          <div
                            key={m.movementId}
                            className="flex items-center justify-between gap-2 rounded-lg border border-border/60 p-2.5 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {m.ingredientName} · {m.outletName}
                              </p>
                              <p className="truncate text-muted-foreground">
                                {m.movementType.replaceAll("_", " ")} ·{" "}
                                {new Date(m.postedAt).toLocaleString()}
                              </p>
                            </div>
                            <span className="breeze-money shrink-0 font-semibold text-foreground">
                              {formatMilli(m.quantityDeltaMilli, m.baseUnit)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </TabsContent>

              <TabsContent value="ingredients">
                <InventoryPanels mode="ingredients" outletId={effectiveOutletId} />
              </TabsContent>

              <TabsContent value="purchasing" className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-base font-semibold text-foreground">
                      Purchase Orders &amp; Goods Receiving
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {suppliers.length} registered supplier(s). Create POs, approve, receive partial deliveries, and export GRN PDFs.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-touch gap-2"
                      onClick={() => setSupplierSheetOpen(true)}
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      Add Supplier
                    </Button>
                    <Button
                      type="button"
                      className="breeze-primary-button min-h-touch gap-2"
                      onClick={() => setPoSheetOpen(true)}
                    >
                      <ShoppingCart className="size-4" aria-hidden="true" />
                      New Purchase Order
                    </Button>
                  </div>
                </div>

                <DataTable
                  data={purchaseOrders}
                  columns={poColumns}
                  getRowId={(po) => po.poId}
                  pagination={poPagination.pagination}
                  onPaginationChange={poPagination.setPagination}
                  rowCount={purchaseOrders.length}
                  isLoading={purchaseOrdersQuery.isLoading}
                  emptyMessage="No purchase orders yet."
                  caption="Purchase Orders & Receiving"
                />
              </TabsContent>

              <TabsContent value="counts" className="space-y-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-base font-semibold text-foreground">
                        Physical Stock Counts
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Record physical counts and post reconciled variances safely.
                      </p>
                    </div>
                    <Button
                      type="button"
                      className="breeze-primary-button min-h-touch gap-2"
                      onClick={() => setCountSheetOpen(true)}
                    >
                      <ClipboardCheck className="size-4" aria-hidden="true" />
                      Start Stock Count
                    </Button>
                  </div>

                  <DataTable
                    data={stockCounts}
                    columns={countColumns}
                    getRowId={(c) => c.countId}
                    pagination={countPagination.pagination}
                    onPaginationChange={countPagination.setPagination}
                    rowCount={stockCounts.length}
                    isLoading={countsQuery.isLoading}
                    emptyMessage="No physical stock counts recorded yet."
                    caption="Physical Stock Counts"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-heading text-base font-semibold text-foreground">
                        Stock Adjustments
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        Controlled positive or negative adjustments with audit reason.
                      </p>
                    </div>
                    {canApprove ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="min-h-touch gap-2"
                        onClick={() => setAdjSheetOpen(true)}
                      >
                        <SlidersHorizontal className="size-4" aria-hidden="true" />
                        Post Adjustment
                      </Button>
                    ) : null}
                  </div>

                  <DataTable
                    data={adjustments}
                    columns={
                      [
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
                          accessorKey: "outletName",
                          header: "Outlet",
                          cell: ({ row }) => (
                            <span className="text-sm text-foreground">
                              {row.original.outletName}
                            </span>
                          ),
                        },
                        {
                          id: "delta",
                          header: "Delta",
                          cell: ({ row }) => (
                            <span className="breeze-money font-semibold">
                              {formatMilli(
                                row.original.quantityDeltaMilli,
                                row.original.baseUnit,
                              )}
                            </span>
                          ),
                        },
                        {
                          accessorKey: "reason",
                          header: "Reason",
                          cell: ({ row }) => (
                            <span className="text-xs text-muted-foreground">
                              {row.original.reason}
                            </span>
                          ),
                        },
                        {
                          accessorKey: "createdAt",
                          header: "Posted",
                          cell: ({ row }) => (
                            <span className="text-xs text-muted-foreground">
                              {new Date(row.original.createdAt).toLocaleString()}
                            </span>
                          ),
                        },
                      ] satisfies ColumnDef<(typeof adjustments)[number]>[]
                    }
                    getRowId={(a) => a.adjustmentId}
                    pagination={adjPagination.pagination}
                    onPaginationChange={adjPagination.setPagination}
                    rowCount={adjustments.length}
                    isLoading={adjustmentsQuery.isLoading}
                    emptyMessage="No stock adjustments recorded yet."
                    caption="Stock Adjustments"
                  />
                </div>
              </TabsContent>

              <TabsContent value="wastage">
                <InventoryPanels mode="wastage" outletId={effectiveOutletId} />
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>

      {/* Opening Stock Sheet */}
      <Sheet open={openingSheetOpen} onOpenChange={setOpeningSheetOpen}>
        <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
          <SheetHeader>
            <SheetTitle>Record Opening Stock</SheetTitle>
            <SheetDescription>
              Initialize starting stock through the authoritative ledger. Duplicate initialization for the same outlet &amp; ingredient is blocked.
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!outletIdForMutations || !openingIngId) {
                notify.error("Select an ingredient");
                return;
              }
              const qtyMilli =
                BigInt(Math.max(1, Math.round(Number(openingQty || "1")))) *
                1000n;
              const costPaisa = BigInt(
                Math.max(0, Math.round(Number(openingCostNpr || "0") * 100)),
              );
              openingMutation.mutate({
                outletId: outletIdForMutations,
                ingredientId: openingIngId,
                quantityMilli: qtyMilli.toString(),
                unitCostPaisaPerUnit: costPaisa.toString(),
                reason: openingReason.trim(),
                idempotencyKey: `ui-opening-${Date.now()}`,
              });
            }}
            className="mt-4 space-y-4 px-4 pb-6"
          >
            <SelectField
              label="Ingredient"
              value={openingIngId}
              onValueChange={setOpeningIngId}
              options={ingredients.map((i) => ({
                value: i.ingredientId,
                label: `${i.nameEn} (${i.baseUnit})`,
              }))}
            />
            <TextField
              label="Opening Quantity"
              type="number"
              value={openingQty}
              onChange={(e) => setOpeningQty(e.target.value)}
              required
            />
            <TextField
              label="Unit Cost (NPR per base unit)"
              type="number"
              value={openingCostNpr}
              onChange={(e) => setOpeningCostNpr(e.target.value)}
            />
            <TextField
              label="Reason"
              value={openingReason}
              onChange={(e) => setOpeningReason(e.target.value)}
              required
            />
            <Button
              type="submit"
              disabled={openingMutation.isPending || !openingIngId}
              className="breeze-primary-button min-h-touch w-full"
            >
              {openingMutation.isPending ? "Saving..." : "Record Opening Stock"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      {/* Add Supplier Sheet */}
      <Sheet open={supplierSheetOpen} onOpenChange={setSupplierSheetOpen}>
        <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
          <SheetHeader>
            <SheetTitle>Add Supplier</SheetTitle>
            <SheetDescription>
              Register a vendor for purchase orders and goods receiving.
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              supplierMutation.mutate({
                name: supName.trim(),
                phone: supPhone.trim() || undefined,
                email: supEmail.trim() || undefined,
              });
            }}
            className="mt-4 space-y-4 px-4 pb-6"
          >
            <TextField
              label="Supplier Name"
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              placeholder="Himalayan Roasters Pvt. Ltd."
              required
            />
            <TextField
              label="Phone"
              value={supPhone}
              onChange={(e) => setSupPhone(e.target.value)}
              placeholder="+977-9800000000"
            />
            <TextField
              label="Email"
              type="email"
              value={supEmail}
              onChange={(e) => setSupEmail(e.target.value)}
              placeholder="orders@supplier.test"
            />
            <Button
              type="submit"
              disabled={supplierMutation.isPending || !supName.trim()}
              className="breeze-primary-button min-h-touch w-full"
            >
              {supplierMutation.isPending ? "Saving..." : "Create Supplier"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      {/* Create Purchase Order Sheet */}
      <Sheet open={poSheetOpen} onOpenChange={setPoSheetOpen}>
        <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
          <SheetHeader>
            <SheetTitle>New Purchase Order</SheetTitle>
            <SheetDescription>
              Create a draft purchase order. Physical stock increases only upon goods receiving.
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!outletIdForMutations || !poSupplierId || !poIngId) {
                notify.error("Select supplier and ingredient");
                return;
              }
              const orderedMilli =
                BigInt(Math.max(1, Math.round(Number(poQty || "1")))) * 1000n;
              const unitCostPaisa = BigInt(
                Math.max(0, Math.round(Number(poUnitCostNpr || "0") * 100)),
              );
              poMutation.mutate({
                outletId: outletIdForMutations,
                supplierId: poSupplierId,
                lines: [
                  {
                    ingredientId: poIngId,
                    orderedMilli: orderedMilli.toString(),
                    unitCostPaisa: unitCostPaisa.toString(),
                  },
                ],
              });
            }}
            className="mt-4 space-y-4 px-4 pb-6"
          >
            <SelectField
              label="Supplier"
              value={poSupplierId}
              onValueChange={setPoSupplierId}
              options={suppliers.map((s) => ({
                value: s.supplierId,
                label: s.name,
              }))}
            />
            <SelectField
              label="Ingredient"
              value={poIngId}
              onValueChange={setPoIngId}
              options={ingredients.map((i) => ({
                value: i.ingredientId,
                label: `${i.nameEn} (${i.baseUnit})`,
              }))}
            />
            <TextField
              label="Ordered Quantity"
              type="number"
              value={poQty}
              onChange={(e) => setPoQty(e.target.value)}
              required
            />
            <TextField
              label="Unit Cost (NPR)"
              type="number"
              value={poUnitCostNpr}
              onChange={(e) => setPoUnitCostNpr(e.target.value)}
              required
            />
            <Button
              type="submit"
              disabled={poMutation.isPending || !poSupplierId || !poIngId}
              className="breeze-primary-button min-h-touch w-full"
            >
              {poMutation.isPending ? "Creating..." : "Create Purchase Order"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      {/* Receive Goods Sheet */}
      <Sheet
        open={Boolean(receiveTarget)}
        onOpenChange={(open) => {
          if (!open) setReceiveTarget(null);
        }}
      >
        <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
          {receiveTarget ? (
            <>
              <SheetHeader>
                <SheetTitle>Receive Goods · {receiveTarget.poNumber}</SheetTitle>
                <SheetDescription>
                  {receiveTarget.supplierName} · Enter accepted quantities for partial or full receiving.
                </SheetDescription>
              </SheetHeader>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const lines = receiveTarget.lines
                    .map((l) => {
                      const val = Number(receiveQtyByLine[l.poLineId] || "0");
                      const milli = BigInt(Math.max(0, Math.round(val * 1000)));
                      return {
                        poLineId: l.poLineId,
                        receivedMilli: milli.toString(),
                      };
                    })
                    .filter((l) => BigInt(l.receivedMilli) > 0n);

                  if (lines.length === 0) {
                    notify.error("Enter a positive received quantity");
                    return;
                  }
                  receivePoMutation.mutate({
                    poId: receiveTarget.poId,
                    lines,
                  });
                }}
                className="mt-4 space-y-4 px-4 pb-6"
              >
                {receiveTarget.lines.map((l) => (
                  <div
                    key={l.poLineId}
                    className="space-y-2 rounded-xl border border-border p-3"
                  >
                    <p className="text-sm font-semibold text-foreground">
                      {l.ingredientName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ordered: {formatMilli(l.orderedMilli, l.baseUnit)} · Already received:{" "}
                      {formatMilli(l.receivedMilli, l.baseUnit)}
                    </p>
                    <TextField
                      label={`Accept Quantity (${l.baseUnit})`}
                      type="number"
                      value={receiveQtyByLine[l.poLineId] ?? "0"}
                      onChange={(e) =>
                        setReceiveQtyByLine((prev) => ({
                          ...prev,
                          [l.poLineId]: e.target.value,
                        }))
                      }
                    />
                  </div>
                ))}
                <Button
                  type="submit"
                  disabled={receivePoMutation.isPending}
                  className="breeze-primary-button min-h-touch w-full"
                >
                  {receivePoMutation.isPending
                    ? "Recording GRN..."
                    : "Confirm Goods Receipt"}
                </Button>
              </form>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      {/* Start Stock Count Sheet */}
      <Sheet open={countSheetOpen} onOpenChange={setCountSheetOpen}>
        <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
          <SheetHeader>
            <SheetTitle>Start Physical Stock Count</SheetTitle>
            <SheetDescription>
              Capture counted physical quantity for reconciliation against the stock ledger.
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!outletIdForMutations || !countIngId) {
                notify.error("Select an ingredient");
                return;
              }
              const countedMilli =
                BigInt(Math.max(0, Math.round(Number(countQty || "0")))) *
                1000n;
              countMutation.mutate({
                outletId: outletIdForMutations,
                notes: countNotes.trim() || undefined,
                lines: [
                  {
                    ingredientId: countIngId,
                    countedMilli: countedMilli.toString(),
                  },
                ],
              });
            }}
            className="mt-4 space-y-4 px-4 pb-6"
          >
            <SelectField
              label="Ingredient"
              value={countIngId}
              onValueChange={setCountIngId}
              options={ingredients.map((i) => ({
                value: i.ingredientId,
                label: `${i.nameEn} (${i.baseUnit})`,
              }))}
            />
            <TextField
              label="Counted Physical Quantity"
              type="number"
              value={countQty}
              onChange={(e) => setCountQty(e.target.value)}
              required
            />
            <TextField
              label="Count Notes"
              value={countNotes}
              onChange={(e) => setCountNotes(e.target.value)}
              placeholder="Morning cycle count"
            />
            <Button
              type="submit"
              disabled={countMutation.isPending || !countIngId}
              className="breeze-primary-button min-h-touch w-full"
            >
              {countMutation.isPending ? "Saving..." : "Save Stock Count"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>

      {/* Stock Adjustment Sheet */}
      <Sheet open={adjSheetOpen} onOpenChange={setAdjSheetOpen}>
        <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
          <SheetHeader>
            <SheetTitle>Post Stock Adjustment</SheetTitle>
            <SheetDescription>
              Commit a compensating adjustment movement (positive or negative) with a mandatory audit reason.
            </SheetDescription>
          </SheetHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!outletIdForMutations || !adjIngId) {
                notify.error("Select an ingredient");
                return;
              }
              const deltaNum = Math.round(Number(adjDelta || "0") * 1000);
              if (!Number.isFinite(deltaNum) || deltaNum === 0) {
                notify.error("Adjustment delta cannot be zero");
                return;
              }
              adjMutation.mutate({
                outletId: outletIdForMutations,
                ingredientId: adjIngId,
                quantityDeltaMilli: String(deltaNum),
                reason: adjReason.trim(),
                idempotencyKey: `ui-adj-${Date.now()}`,
              });
            }}
            className="mt-4 space-y-4 px-4 pb-6"
          >
            <SelectField
              label="Ingredient"
              value={adjIngId}
              onValueChange={setAdjIngId}
              options={ingredients.map((i) => ({
                value: i.ingredientId,
                label: `${i.nameEn} (${i.baseUnit})`,
              }))}
            />
            <TextField
              label="Quantity Delta (+ or -)"
              type="number"
              value={adjDelta}
              onChange={(e) => setAdjDelta(e.target.value)}
              required
            />
            <TextField
              label="Audit Reason"
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder="Physical variance reconciliation"
              required
            />
            <Button
              type="submit"
              disabled={
                adjMutation.isPending || !adjIngId || adjReason.trim().length < 3
              }
              className="breeze-primary-button min-h-touch w-full"
            >
              {adjMutation.isPending ? "Posting..." : "Commit Adjustment"}
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </AppSidebarLayout>
  );
}
