import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing,
  Check,
  ChefHat,
  KeyRound,
  LayoutDashboard,
  Receipt,
  RefreshCw,
  UtensilsCrossed,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SearchInput } from "@/components/shared/form/search-input";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/context";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import {
  fetchWaiterDashboard,
  markWaiterTicketServed,
  requestWaiterOrderBill,
} from "../api/waiter.api";

export default function WaiterDashboardPage() {
  const { user, tenant } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role, tenant?.capabilities);
  const queryClient = useQueryClient();

  const dashboardQuery = useQuery({
    queryKey: ["waiter", "dashboard"],
    queryFn: ({ signal }) => fetchWaiterDashboard(undefined, signal),
    refetchInterval: 15_000,
  });

  const serveMutation = useMutation({
    mutationFn: markWaiterTicketServed,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["waiter"] });
    },
  });

  const billMutation = useMutation({
    mutationFn: ({ orderId }: { orderId: string }) =>
      requestWaiterOrderBill(orderId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["waiter"] });
    },
  });

  const data = dashboardQuery.data;
  const [orderSearch, setOrderSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "open" | "preparing" | "ready">("all");
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [readyAnnouncement, setReadyAnnouncement] = useState("");
  const prevReadyCountRef = useRef<number | null>(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const readyCount = data?.readyToServe.length ?? 0;

  useEffect(() => {
    if (prevReadyCountRef.current !== null && readyCount > prevReadyCountRef.current) {
      setReadyAnnouncement(
        `${readyCount - prevReadyCountRef.current} order(s) ready to serve at the pass`,
      );
    }
    prevReadyCountRef.current = readyCount;
  }, [readyCount]);

  const filteredActiveOrders = useMemo(() => {
    const list = data?.activeOrders ?? [];
    const q = orderSearch.trim().toLowerCase();
    return list.filter((ord) => {
      if (statusFilter !== "all" && ord.status !== statusFilter) return false;
      if (!q) return true;
      return `${ord.orderNumber} ${ord.tableName ?? ""} ${ord.orderType}`
        .toLowerCase()
        .includes(q);
    });
  }, [data?.activeOrders, orderSearch, statusFilter]);

  const handleMarkServed = (ticketId: string, ticketNumber: string) => {
    void notify.promise(serveMutation.mutateAsync(ticketId), {
      loading: `Marking ${ticketNumber} served...`,
      success: `${ticketNumber} marked as served`,
      error: (err) =>
        err instanceof Error ? err.message : "Failed to mark ticket served",
    });
  };

  const handleRequestBill = (orderId: string, orderNumber: string) => {
    void notify.promise(billMutation.mutateAsync({ orderId }), {
      loading: `Requesting bill for ${orderNumber}...`,
      success: `Bill requested for ${orderNumber} — cashier notified`,
      error: (err) =>
        err instanceof Error ? err.message : "Failed to request bill",
    });
  };

  return (
    <AppSidebarLayout
      navGroups={navGroups}
      badgeLabel={data?.outlet?.name ?? tenant?.name ?? "Waiter Service"}
    >
      <div className="space-y-6 pb-20 md:pb-6">
        <PageHeader
          eyebrow="Waiter Workspace · Table Service"
          title="Waiter Service Dashboard"
          description={
            data
              ? `Business Date ${data.businessDate} · ${data.outlet?.name ?? "Assigned Outlet"}`
              : "Monitor ready-to-serve kitchen tickets, active tables, and customer bill requests."
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className={`gap-1.5 rounded-full px-3 py-1 text-xs ${
                  isOnline
                    ? "bg-success-soft text-success-soft-foreground"
                    : "bg-destructive-soft text-destructive-soft-foreground"
                }`}
              >
                {isOnline ? (
                  <Wifi className="size-3.5" aria-hidden="true" />
                ) : (
                  <WifiOff className="size-3.5" aria-hidden="true" />
                )}
                <span>{isOnline ? "Online" : "Offline · Stale"}</span>
              </Badge>
              <Button render={<Link to="/pos/tables" />}>
                <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                Tables &amp; New Order
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void dashboardQuery.refetch()}
                disabled={dashboardQuery.isFetching}
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Refresh
              </Button>
            </div>
          }
        />

        <span className="sr-only" aria-live="polite">
          {readyAnnouncement}
        </span>

        {!isOnline ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive bg-destructive-soft px-4 py-3 text-sm font-medium text-destructive-soft-foreground"
          >
            Connection lost — service queue may be outdated. Serving confirmations and bill requests require an active connection.
          </div>
        ) : null}

        {/* Primary Waiter KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Ready to Serve"
            value={String(data?.kpis.readyToServe ?? 0)}
            hint="Prepared items waiting at pass"
            icon={BellRing}
          />
          <StatCard
            label="Occupied Tables"
            value={`${data?.kpis.occupiedTables ?? 0} / ${data?.kpis.totalTables ?? 0}`}
            hint={`${data?.kpis.availableTables ?? 0} available`}
            icon={UtensilsCrossed}
          />
          <StatCard
            label="Active Orders"
            value={String(data?.kpis.activeOrders ?? 0)}
            hint={`${data?.kpis.preparingTickets ?? 0} preparing in kitchen`}
            icon={ChefHat}
          />
          <StatCard
            label="Served Today"
            value={String(data?.kpis.servedTicketsToday ?? 0)}
            hint="Completed service tickets"
            icon={Check}
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Ready-to-Serve Queue */}
          <Card id="ready-queue">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BellRing className="h-4 w-4 text-primary" />
                Ready to Serve ({data?.readyToServe.length ?? 0})
              </CardTitle>
              <CardDescription>
                Collect prepared tickets from the barista/kitchen pass and tap Mark Served.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data || data.readyToServe.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No tickets waiting to be served right now.
                </p>
              ) : (
                data.readyToServe.map((ticket) => (
                  <div
                    key={ticket.ticketId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold">{ticket.tableName}</span>
                        <StatusBadge status="ready" label={ticket.station} />
                        <span className="text-xs text-muted-foreground">
                          {ticket.orderNumber}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {ticket.lines
                          .map((l) => `${l.quantity}× ${l.itemName}`)
                          .join(", ") || ticket.ticketNumber}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      className="min-h-11"
                      disabled={serveMutation.isPending || !isOnline}
                      onClick={() =>
                        handleMarkServed(ticket.ticketId, ticket.ticketNumber)
                      }
                    >
                      <Check className="h-4 w-4" />
                      Mark Served
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Active Table Orders */}
          <Card id="active-orders">
            <CardHeader className="space-y-3">
              <div>
                <CardTitle className="text-base">
                  Active Service Orders ({filteredActiveOrders.length})
                </CardTitle>
                <CardDescription>
                  Open dine-in and table orders with quick bill-request handover.
                </CardDescription>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                  value={orderSearch}
                  onChange={setOrderSearch}
                  placeholder="Search table or order #..."
                  label="Search active orders"
                  className="w-full sm:w-52"
                />
                <div className="flex flex-wrap gap-1">
                  {(["all", "open", "preparing", "ready"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`min-h-[40px] rounded-full px-3 text-xs font-medium capitalize transition-colors ${
                        statusFilter === st
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data || filteredActiveOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No matching active orders right now. Open a table to take an order.
                </p>
              ) : (
                filteredActiveOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/pos/orders/${order.orderId}`}
                          className="text-sm font-semibold hover:underline"
                        >
                          {order.tableName ?? order.orderType.replace(/_/g, " ")} ·{" "}
                          {order.orderNumber}
                        </Link>
                        <StatusBadge status={order.status} label={order.status} />
                      </div>
                      <p className="breeze-money text-xs text-muted-foreground">
                        {formatPaisaToNpr(order.totalPaisa)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="min-h-11"
                        disabled={billMutation.isPending || !isOnline}
                        onClick={() =>
                          handleRequestBill(order.orderId, order.orderNumber)
                        }
                      >
                        <Receipt className="h-4 w-4" aria-hidden="true" />
                        Request Bill
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* 5-Destination Mobile Bottom Navigation with Safe-Area Inset */}
        <nav
          aria-label="Waiter mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-center border-t border-border bg-card/95 px-1 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden"
        >
          <Link
            to="/waiter"
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-primary"
          >
            <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
            <span>Home</span>
          </Link>
          <Link
            to="/pos/tables"
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          >
            <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />
            <span>Tables</span>
          </Link>
          <a
            href="#active-orders"
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          >
            <Receipt className="h-5 w-5" aria-hidden="true" />
            <span>Orders</span>
          </a>
          <a
            href="#ready-queue"
            className="relative flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          >
            <BellRing className="h-5 w-5" aria-hidden="true" />
            <span>Service</span>
            {readyCount > 0 ? (
              <span className="absolute right-2 top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
                {readyCount}
              </span>
            ) : null}
          </a>
          <Link
            to="/pin-login"
            className="flex min-h-11 flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-muted-foreground"
          >
            <KeyRound className="h-5 w-5" aria-hidden="true" />
            <span>Switch</span>
          </Link>
        </nav>
      </div>
    </AppSidebarLayout>
  );
}
