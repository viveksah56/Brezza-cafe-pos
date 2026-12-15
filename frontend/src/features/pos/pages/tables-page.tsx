import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Banknote,
  Coffee,
  DoorOpen,
  LayoutGrid,
  Lock,
  Map as MapIcon,
  Minus,
  Plus,
  QrCode,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Trees,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SearchInput } from "@/components/shared/form/search-input";
import { EmptyState } from "@/components/shared/saas/empty-state";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { TableStatus } from "@/lib/enums/domain.enum";
import { normalizeClientRole } from "@/lib/rbac";
import { usePosCatalog } from "@/features/menu/hooks/use-menu";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import {
  createPosOrder,
  fetchTables,
  payPosOrder,
  type CafeTableItem,
} from "../api/pos.api";

type TableStatusFilter = "all" | "available" | "occupied" | "reserved";
type FloorSectionFilter = "all" | "indoor" | "patio";
type ViewMode = "map" | "grid";

const STATUS_STYLE_MAP: Record<
  CafeTableItem["status"],
  { cardAccent: string; badge: string }
> = {
  available: {
    cardAccent: "border-t-4 border-t-success",
    badge: "bg-success-soft text-success-soft-foreground",
  },
  occupied: {
    cardAccent: "border-t-4 border-t-warning",
    badge: "bg-warning-soft text-warning-soft-foreground",
  },
  reserved: {
    cardAccent: "border-t-4 border-t-secondary",
    badge: "bg-secondary-soft text-secondary-soft-foreground",
  },
};

function getTableSection(name: string): "indoor" | "patio" {
  const lower = name.toLowerCase();
  if (
    lower.includes("patio") ||
    lower.includes("garden") ||
    lower.includes("rooftop") ||
    lower.includes("outdoor")
  ) {
    return "patio";
  }
  return "indoor";
}

export function TablesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user, tenant } = useAuth();
  const canonical = normalizeClientRole(user?.canonicalRole ?? user?.role);
  const canSettlePayment = canonical !== "waiter";
  const tablesEnabled = tenant?.capabilities
    ? tenant.capabilities.features.tableManagement
    : true;

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const tablesQuery = useQuery({
    queryKey: ["pos-tables", user?.slug],
    queryFn: () => fetchTables(),
    enabled: isAuthenticated && tablesEnabled,
  });

  const [viewMode, setViewMode] = useState<ViewMode>("map");
  const [sectionFilter, setSectionFilter] = useState<FloorSectionFilter>("all");
  const [statusFilter, setStatusFilter] = useState<TableStatusFilter>("all");
  const [focusedTableSlug, setFocusedTableSlug] = useState<string | null>(null);
  const [orderModalTable, setOrderModalTable] = useState<CafeTableItem | null>(
    null,
  );

  const catalogQuery = usePosCatalog();

  const [menuSearch, setMenuSearch] = useState("");
  const [draftQuantities, setDraftQuantities] = useState<Record<string, number>>({});

  const orderMutation = useMutation({
    mutationFn: (payload: Parameters<typeof createPosOrder>[0]) =>
      createPosOrder(payload, payload.clientUuid),
    onSuccess: (created) => {
      notify.success(`Order ${created.orderNumber} sent to kitchen`);
      setOrderModalTable(null);
      setDraftQuantities({});
      setMenuSearch("");
      queryClient.invalidateQueries({ queryKey: ["pos-tables"] });
      queryClient.invalidateQueries({ queryKey: ["pos-kds"] });
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
    },
    onError: (err) => notify.error(err.message || "Failed to place order"),
  });

  const payMutation = useMutation({
    mutationFn: (p: { slug: string; method: "cash" | "fonepay" }) =>
      payPosOrder(p.slug, p.method),
    onSuccess: () => {
      notify.success("Table order settled");
      queryClient.invalidateQueries({ queryKey: ["pos-tables"] });
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
      queryClient.invalidateQueries({ queryKey: ["pos-dashboard"] });
    },
    onError: (err) => notify.error(err.message || "Payment failed"),
  });

  const catalogItems = useMemo(() => catalogQuery.data?.items ?? [], [catalogQuery.data]);
  const filteredCatalogItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    const list = q
      ? catalogItems.filter((item) => item.nameEn.toLowerCase().includes(q))
      : catalogItems;
    return list.slice(0, 24);
  }, [catalogItems, menuSearch]);

  const draftSummary = useMemo(() => {
    let totalQty = 0;
    let totalPaisa = 0n;
    const selectedItems: Array<{ itemId: string; quantity: number; expectedCatalogVersion: string }> = [];
    for (const item of catalogItems) {
      const qty = draftQuantities[item.itemId] ?? 0;
      if (qty > 0) {
        totalQty += qty;
        totalPaisa += BigInt(item.effectivePricePaisa) * BigInt(qty);
        selectedItems.push({
          itemId: item.itemId,
          quantity: qty,
          expectedCatalogVersion: item.version,
        });
      }
    }
    return { totalQty, totalPaisa: totalPaisa.toString(), selectedItems };
  }, [catalogItems, draftQuantities]);

  const tables = useMemo(() => tablesQuery.data ?? [], [tablesQuery.data]);

  const counts = useMemo(() => {
    const occupiedSeats = tables
      .filter((t) => t.status === TableStatus.OCCUPIED)
      .reduce((sum, t) => sum + t.capacity, 0);
    const totalSeats = tables.reduce((sum, t) => sum + t.capacity, 0);
    return {
      all: tables.length,
      available: tables.filter((t) => t.status === TableStatus.AVAILABLE).length,
      occupied: tables.filter((t) => t.status === TableStatus.OCCUPIED).length,
      reserved: tables.filter((t) => t.status === TableStatus.RESERVED).length,
      indoor: tables.filter((t) => getTableSection(t.name) === "indoor").length,
      patio: tables.filter((t) => getTableSection(t.name) === "patio").length,
      occupiedSeats,
      totalSeats,
    };
  }, [tables]);

  const filteredTables = useMemo(
    () =>
      tables.filter((t) => {
        const matchesSection =
          sectionFilter === "all" || getTableSection(t.name) === sectionFilter;
        const matchesStatus =
          statusFilter === "all" || t.status === statusFilter;
        return matchesSection && matchesStatus;
      }),
    [tables, sectionFilter, statusFilter],
  );

  const activeDetailTable =
    tables.find((t) => t.slug === focusedTableSlug) ?? filteredTables[0] ?? null;

  const activeDetailTotal = activeDetailTable
    ? activeDetailTable.orders.reduce((sum, o) => sum + o.totalNpr, 0)
    : 0;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Floor & Tables"
    >
      <div className="space-y-5">
        <PageHeader
          eyebrow={`${user?.assignedOutlet?.name ?? "Outlet Floor"} · ${counts.all} Tables · ${counts.occupied} Occupied`}
          title="Floor Plan & Tables"
          description={
            canonical === "waiter"
              ? "Click any table to inspect active tickets or send new dine-in orders to the barista queue."
              : "Live floor map, active covers, open dine-in bills, and instant table settlement."
          }
          actions={
            tablesEnabled ? (
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-full border border-border bg-muted p-0.5">
                  <button
                    type="button"
                    onClick={() => setViewMode("map")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm transition-colors ${
                      viewMode === "map"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <MapIcon className="size-3.5" aria-hidden="true" />
                    Floor Map View
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("grid")}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-sm transition-colors ${
                      viewMode === "grid"
                        ? "bg-background text-foreground shadow-2xs"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <LayoutGrid className="size-3.5" aria-hidden="true" />
                    Compact Grid
                  </button>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => tablesQuery.refetch()}
                  disabled={tablesQuery.isFetching}
                  className="gap-2 rounded-full bg-background"
                >
                  <span
                    className={
                      tablesQuery.isFetching ? "animate-spin" : undefined
                    }
                    aria-hidden="true"
                  >
                    <RefreshCw className="size-4" />
                  </span>
                  <span>Refresh</span>
                </Button>
              </div>
            ) : null
          }
        />

        {!tablesEnabled ? (
          <EmptyState
            icon={Lock}
            title="Table Management requires Growth or Pro"
            description={`Your current ${tenant?.planId ?? "starter"} plan does not include full Table Management. Upgrade to Growth or Pro to unlock floor tables.`}
          />
        ) : tablesQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-40 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
            <Skeleton className="h-40 rounded-xl" />
          </div>
        ) : tables.length === 0 ? (
          <EmptyState
            icon={UtensilsCrossed}
            title="No tables configured"
            description="Ask an Owner or Manager to add floor tables for this outlet."
          />
        ) : (
          <>
            {/* Section Tabs + Status Filter + Active Covers Bar */}
            <section
              aria-label="Floor sections and status filters"
              className="space-y-3 rounded-xl border border-border bg-card p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "all", label: `All Sections (${counts.all})` },
                      {
                        id: "indoor",
                        label: `Main Indoor Hall (${counts.indoor})`,
                      },
                      { id: "patio", label: `Garden Patio (${counts.patio})` },
                    ] as const
                  ).map((sec) => {
                    const active = sectionFilter === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setSectionFilter(sec.id)}
                        className={`min-h-8 rounded-lg px-3 text-label-md transition-colors ${
                          active
                            ? "bg-primary-soft text-primary-soft-foreground"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        }`}
                      >
                        {sec.label}
                      </button>
                    );
                  })}
                </div>

                <Badge
                  variant="secondary"
                  className="breeze-money rounded-full bg-muted px-3 py-1 text-label-sm text-foreground"
                >
                  Active Covers: {counts.occupiedSeats} / {counts.totalSeats}
                </Badge>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: "all", label: "All", count: counts.all },
                      {
                        id: "available",
                        label: "Available",
                        count: counts.available,
                      },
                      {
                        id: "occupied",
                        label: "Occupied",
                        count: counts.occupied,
                      },
                      {
                        id: "reserved",
                        label: "Reserved",
                        count: counts.reserved,
                      },
                    ] as const
                  ).map((tab) => {
                    const active = statusFilter === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStatusFilter(tab.id)}
                        className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-label-sm transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span className="breeze-money">
                          ({tab.count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-label-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-success" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-warning" />
                    Occupied
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-secondary" />
                    Reserved
                  </span>
                </div>
              </div>
            </section>

            {/* Main Floor Map / Grid + Right Table Inspector */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                {/* Architectural Landmarks Strip in Floor Map View */}
                {viewMode === "map" ? (
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-dashed border-border bg-muted/40 p-2.5 text-center text-label-sm text-muted-foreground">
                    <span className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-background/80 px-2 py-1.5">
                      <DoorOpen className="size-3.5" aria-hidden="true" />
                      Main Entrance
                    </span>
                    <span className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-background/80 px-2 py-1.5">
                      <Coffee className="size-3.5" aria-hidden="true" />
                      Espresso Bar / Counter
                    </span>
                    <span className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-background/80 px-2 py-1.5">
                      <Trees className="size-3.5" aria-hidden="true" />
                      Patio Garden Wall
                    </span>
                  </div>
                ) : null}

                {filteredTables.length === 0 ? (
                  <EmptyState
                    icon={UtensilsCrossed}
                    title="No matching tables"
                    description="Clear the section or status filter above to view all floor tables."
                  />
                ) : (
                  <div
                    className={
                      viewMode === "grid"
                        ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
                        : "grid grid-cols-1 gap-4 sm:grid-cols-2"
                    }
                  >
                    {filteredTables.map((tbl) => {
                      const style = STATUS_STYLE_MAP[tbl.status];
                      const isSelected = activeDetailTable?.slug === tbl.slug;
                      const openTotal = tbl.orders.reduce(
                        (sum, o) => sum + o.totalNpr,
                        0,
                      );
                      const firstOrder = tbl.orders[0];

                      return (
                        <article
                          key={tbl.slug}
                          onClick={() => setFocusedTableSlug(tbl.slug)}
                          className={`flex cursor-pointer flex-col justify-between gap-3 rounded-xl border bg-card transition-[box-shadow,border-color] hover:shadow-xs ${
                            viewMode === "grid" ? "p-3.5" : "p-4"
                          } ${style.cardAccent} ${
                            isSelected
                              ? "border-primary ring-2 ring-primary/20"
                              : "border-border"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h2 className="truncate text-title-lg text-foreground">
                                <button
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setFocusedTableSlug(tbl.slug);
                                  }}
                                  className="max-w-full truncate rounded-sm text-left hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                                >
                                  {tbl.name}
                                </button>
                              </h2>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-body-sm text-muted-foreground">
                                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                                  <Users
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                  <span className="breeze-money">
                                    {tbl.capacity} Seats
                                  </span>
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="whitespace-nowrap">
                                  {getTableSection(tbl.name) === "patio"
                                    ? "Garden Patio"
                                    : "Main Indoor"}
                                </span>
                              </p>
                            </div>
                            <Badge
                              variant="secondary"
                              className={`shrink-0 rounded-full capitalize ${style.badge}`}
                            >
                              {tbl.status}
                            </Badge>
                          </div>

                          {tbl.orders.length > 0 && firstOrder ? (
                            <div className="space-y-1 rounded-lg bg-muted/50 px-3 py-2 text-body-sm">
                              <div className="flex items-center justify-between gap-2">
                                <span className="breeze-money font-medium text-foreground">
                                  {firstOrder.orderNumber}
                                </span>
                                <span className="breeze-money font-semibold text-foreground">
                                  NPR {openTotal.toLocaleString()}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-label-sm text-muted-foreground">
                                <span>{tbl.orders.length} active ticket</span>
                                <span className="capitalize">
                                  {firstOrder.status}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="rounded-lg bg-muted/30 px-3 py-2 text-body-sm text-muted-foreground">
                              Ready for guests
                            </div>
                          )}

                          <Button
                            type="button"
                            variant={
                              tbl.status === TableStatus.OCCUPIED ? "default" : "outline"
                            }
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFocusedTableSlug(tbl.slug);
                              setOrderModalTable(tbl);
                            }}
                            className="min-h-touch w-full gap-1.5 rounded-full"
                          >
                            <Plus className="size-4" aria-hidden="true" />
                            <span>New Order</span>
                          </Button>
                        </article>
                      );
                    })}
                  </div>
                )}

                <p className="text-body-sm text-muted-foreground">
                  Click any table to inspect its live bill or start an order ·
                  Showing {filteredTables.length} of {tables.length} tables
                </p>
              </div>

              {/* Right Table Inspector Panel (Stitch POS Web — Floor Plan & Tables) */}
              <aside
                aria-label="Table inspector"
                className="lg:col-span-4"
              >
                {activeDetailTable ? (
                  <div className="sticky top-20 space-y-4 rounded-xl border border-border bg-card p-5">
                    <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                      <div>
                        <p className="text-label-sm text-muted-foreground">
                          {getTableSection(activeDetailTable.name) === "patio"
                            ? "Garden Patio"
                            : "Main Indoor Hall"}{" "}
                          · {activeDetailTable.capacity} Seats
                        </p>
                        <h2 className="text-headline-md text-foreground">
                          {activeDetailTable.name}
                        </h2>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`rounded-full capitalize ${
                          STATUS_STYLE_MAP[activeDetailTable.status].badge
                        }`}
                      >
                        {activeDetailTable.status}
                      </Badge>
                    </div>

                    {/* Quick Action Toolbar */}
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setOrderModalTable(activeDetailTable)}
                        className="h-9 gap-1.5 rounded-lg"
                      >
                        <ShoppingBag className="size-4" aria-hidden="true" />
                        <span>Add Items</span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate("/pos/terminal")}
                        className="h-9 gap-1.5 rounded-lg"
                      >
                        <Receipt className="size-4" aria-hidden="true" />
                        <span>Open Register</span>
                      </Button>
                    </div>

                    {/* Live Order Items / Tickets */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-title-md text-foreground">
                          Live Open Tickets ({activeDetailTable.orders.length})
                        </span>
                      </div>

                      {activeDetailTable.orders.length === 0 ? (
                        <p className="rounded-lg border border-dashed border-border bg-muted/30 p-5 text-center text-body-sm text-muted-foreground">
                          No active orders on {activeDetailTable.name}. Click
                          Add Items to start a ticket.
                        </p>
                      ) : (
                        <ul className="max-h-[42vh] divide-y divide-border overflow-y-auto rounded-xl border border-border">
                          {activeDetailTable.orders.map((ord) => (
                            <li key={ord.slug} className="space-y-2 p-3.5">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="breeze-money text-title-md text-foreground">
                                    {ord.orderNumber}
                                  </span>
                                  <StatusBadge status={ord.status} />
                                </div>
                                <span className="breeze-money text-title-md text-foreground">
                                  NPR {ord.totalNpr.toLocaleString()}
                                </span>
                              </div>

                              {canSettlePayment && ord.status !== "paid" ? (
                                <div className="flex items-center gap-2 pt-1">
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={payMutation.isPending}
                                    onClick={() =>
                                      payMutation.mutate({
                                        slug: ord.slug,
                                        method: "cash",
                                      })
                                    }
                                    className="h-9 flex-1 gap-1.5 rounded-lg bg-primary text-primary-foreground hover:bg-primary-hover"
                                  >
                                    <Banknote
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Pay Cash</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={payMutation.isPending}
                                    onClick={() =>
                                      payMutation.mutate({
                                        slug: ord.slug,
                                        method: "fonepay",
                                      })
                                    }
                                    className="h-9 flex-1 gap-1.5 rounded-lg"
                                  >
                                    <QrCode
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>Fonepay QR</span>
                                  </Button>
                                </div>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Total Summary */}
                    <div className="space-y-1.5 rounded-xl bg-muted/50 p-3.5 text-body-sm">
                      <div className="flex items-center justify-between text-title-lg text-foreground">
                        <span>Table Total</span>
                        <span className="breeze-money">
                          NPR {activeDetailTotal.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    <Button
                      type="button"
                      onClick={() => setOrderModalTable(activeDetailTable)}
                      className="breeze-primary-button w-full gap-1.5 text-label-lg"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Take Table Order · {activeDetailTable.name}</span>
                    </Button>
                  </div>
                ) : null}
              </aside>
            </div>
          </>
        )}
      </div>

      <Dialog
        open={Boolean(orderModalTable)}
        onOpenChange={(o) => {
          if (!o) {
            setOrderModalTable(null);
            setDraftQuantities({});
            setMenuSearch("");
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New dine-in order</DialogTitle>
            <DialogDescription>
              Select items for {orderModalTable?.name ?? "this table"}, adjust
              quantities, and send the ticket to the barista display.
            </DialogDescription>
          </DialogHeader>

          <SearchInput
            value={menuSearch}
            onChange={setMenuSearch}
            placeholder="Search menu items..."
            label="Search menu items"
            className="w-full"
          />

          <div className="max-h-[42vh] space-y-2 overflow-y-auto pr-1">
            {filteredCatalogItems.map((item) => {
              const qty = draftQuantities[item.itemId] ?? 0;
              const isSelected = qty > 0;
              return (
                <div
                  key={item.itemId}
                  className={`flex min-h-14 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    isSelected
                      ? "border-primary/60 bg-primary/10"
                      : "border-border bg-card hover:bg-muted/40"
                  }`}
                >
                  <button
                    type="button"
                    disabled={orderMutation.isPending}
                    onClick={() =>
                      setDraftQuantities((prev) => ({
                        ...prev,
                        [item.itemId]: (prev[item.itemId] ?? 0) + 1,
                      }))
                    }
                    className="flex min-h-11 flex-1 flex-col items-start justify-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    <span className="font-medium text-foreground">
                      {item.nameEn}
                    </span>
                    <span className="breeze-money text-body-sm text-muted-foreground">
                      {formatPaisaToNpr(item.effectivePricePaisa)}
                    </span>
                  </button>

                  {isSelected ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Decrease ${item.nameEn}`}
                        disabled={orderMutation.isPending}
                        onClick={() =>
                          setDraftQuantities((prev) => {
                            const next = (prev[item.itemId] ?? 0) - 1;
                            if (next <= 0) {
                              const copy = { ...prev };
                              delete copy[item.itemId];
                              return copy;
                            }
                            return { ...prev, [item.itemId]: next };
                          })
                        }
                        className="size-10 min-h-10 min-w-10"
                      >
                        <Minus className="size-4" aria-hidden="true" />
                      </Button>
                      <span className="min-w-6 text-center text-sm font-semibold tabular-nums text-foreground">
                        {qty}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Increase ${item.nameEn}`}
                        disabled={orderMutation.isPending}
                        onClick={() =>
                          setDraftQuantities((prev) => ({
                            ...prev,
                            [item.itemId]: (prev[item.itemId] ?? 0) + 1,
                          }))
                        }
                        className="size-10 min-h-10 min-w-10"
                      >
                        <Plus className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={orderMutation.isPending}
                      onClick={() =>
                        setDraftQuantities((prev) => ({
                          ...prev,
                          [item.itemId]: 1,
                        }))
                      }
                      className="min-h-10 gap-1.5"
                    >
                      <Plus className="size-4" aria-hidden="true" />
                      <span>Add</span>
                    </Button>
                  )}
                </div>
              );
            })}
            {!catalogQuery.isLoading && filteredCatalogItems.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                {menuSearch.trim()
                  ? `No menu items match "${menuSearch.trim()}".`
                  : "No active menu items configured for this outlet."}
              </p>
            ) : null}
          </div>

          <DialogFooter className="flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-body-sm text-muted-foreground tabular-nums">
              {draftSummary.totalQty > 0 ? (
                <span>
                  <strong className="font-semibold text-foreground">
                    {draftSummary.totalQty}
                  </strong>{" "}
                  item{draftSummary.totalQty === 1 ? "" : "s"} ·{" "}
                  <strong className="font-semibold text-foreground">
                    {formatPaisaToNpr(draftSummary.totalPaisa)}
                  </strong>
                </span>
              ) : (
                <span>No items selected yet</span>
              )}
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOrderModalTable(null);
                  setDraftQuantities({});
                  setMenuSearch("");
                }}
                className="min-h-11"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={
                  draftSummary.selectedItems.length === 0 ||
                  orderMutation.isPending ||
                  !orderModalTable
                }
                onClick={() => {
                  if (!orderModalTable || draftSummary.selectedItems.length === 0) {
                    return;
                  }
                  orderMutation.mutate({
                    tableSlug: orderModalTable.slug,
                    clientUuid: crypto.randomUUID(),
                    orderType: "dine_in",
                    items: draftSummary.selectedItems,
                    discountPercent: 0,
                  });
                }}
                className="min-h-11"
              >
                {orderMutation.isPending ? "Sending..." : "Send to kitchen"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}

export default TablesPage;
