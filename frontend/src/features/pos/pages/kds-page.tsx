import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChefHat,
  Circle,
  Clock,
  Flame,
  History,
  Lock,
  Maximize2,
  Minimize2,
  Printer,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SearchInput } from "@/components/shared/form/search-input";
import { EmptyState } from "@/components/shared/saas/empty-state";
import { PageHeader } from "@/components/shared/saas/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context";
import { KitchenTicketStatus } from "@/lib/enums/domain.enum";
import { normalizeClientRole } from "@/lib/rbac";
import { fetchKdsQueue, updateKdsStatus, type KdsTicket } from "../api/pos.api";
import { OrderHistoryDrawer } from "../components/order-history-drawer";

type StationFilter = "all" | "espresso" | "kitchen";

const COLUMNS: Array<{
  status: "open" | "preparing" | "ready";
  label: string;
  hint: string;
  accentClass: string;
  badgeClass: string;
  nextStatus?: "preparing" | "ready";
  nextLabel?: string;
}> = [
  {
    status: "open",
    label: "New Orders",
    hint: "Oldest First",
    accentClass: "border-t-4 border-t-primary",
    badgeClass: "bg-primary-soft text-primary-soft-foreground",
    nextStatus: "preparing",
    nextLabel: "Start Preparing",
  },
  {
    status: "preparing",
    label: "Preparing",
    hint: "Tap item to check off",
    accentClass: "border-t-4 border-t-warning",
    badgeClass: "bg-warning-soft text-warning-soft-foreground",
    nextStatus: "ready",
    nextLabel: "Mark Ready for Pickup",
  },
  {
    status: "ready",
    label: "Ready for Pickup",
    hint: "Counter & Riders",
    accentClass: "border-t-4 border-t-success",
    badgeClass: "bg-success-soft text-success-soft-foreground",
  },
];

function matchesStation(ticket: KdsTicket, station: StationFilter): boolean {
  if (station === "all") return true;
  const names = ticket.items
    .map((i) => (i.itemNameSnapshot ?? i.name ?? "").toLowerCase())
    .join(" ");
  const isKitchen =
    names.includes("croissant") ||
    names.includes("momo") ||
    names.includes("toast") ||
    names.includes("roll") ||
    names.includes("loaf") ||
    names.includes("brownie") ||
    names.includes("fries");
  return station === "kitchen" ? isKitchen : !isKitchen;
}

export function KdsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user, tenant } = useAuth();
  const canonical = normalizeClientRole(user?.canonicalRole ?? user?.role);
  const canRefund = canonical === "owner" || canonical === "manager";
  const isCashier = canonical === "cashier";

  const kdsEnabled = tenant?.capabilities
    ? tenant.capabilities.features.kds
    : true;

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const kdsQuery = useQuery({
    queryKey: ["pos-kds", user?.slug],
    queryFn: () => fetchKdsQueue(),
    enabled: isAuthenticated && kdsEnabled,
    refetchInterval: 10_000,
  });

  const statusMutation = useMutation({
    mutationFn: (p: { slug: string; status: "open" | "preparing" | "ready" }) =>
      updateKdsStatus(p.slug, p.status),
    onSuccess: () => {
      notify.success("Order status updated");
      queryClient.invalidateQueries({ queryKey: ["pos-kds"] });
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
    },
    onError: (err) => notify.error(err.message || "Failed to update status"),
  });

  const initialStation = (() => {
    const s = searchParams.get("station");
    if (s === "coffee-bar" || s === "espresso" || s === "beverages") return "espresso" as const;
    if (s === "kitchen") return "kitchen" as const;
    return "all" as const;
  })();

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [stationFilter, setStationFilter] = useState<StationFilter>(initialStation);
  const [orderTypeFilter, setOrderTypeFilter] = useState<"all" | "dine_in" | "takeaway">("all");
  const [ticketSearch, setTicketSearch] = useState("");
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [historyOpen, setHistoryOpen] = useState(false);
  const [recallTarget, setRecallTarget] = useState<KdsTicket | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [liveStatusAnnouncement, setLiveStatusAnnouncement] = useState("");
  const prevTicketCountRef = useRef<number | null>(null);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("fullscreenchange", onFsChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      notify.info("Fullscreen mode is unavailable in this browser context");
    }
  };

  const allTickets = useMemo(() => kdsQuery.data ?? [], [kdsQuery.data]);

  useEffect(() => {
    const count = allTickets.length;
    if (prevTicketCountRef.current !== null && count > prevTicketCountRef.current) {
      setLiveStatusAnnouncement(
        `${count - prevTicketCountRef.current} new kitchen ticket(s) arrived`,
      );
    }
    prevTicketCountRef.current = count;
  }, [allTickets.length]);

  const stationCounts = useMemo(
    () => ({
      all: allTickets.length,
      espresso: allTickets.filter((t) => matchesStation(t, "espresso")).length,
      kitchen: allTickets.filter((t) => matchesStation(t, "kitchen")).length,
    }),
    [allTickets],
  );

  const tickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return allTickets.filter((t) => {
      if (!matchesStation(t, stationFilter)) return false;
      if (orderTypeFilter !== "all" && t.orderType !== orderTypeFilter) return false;
      if (!q) return true;
      const hay = [
        t.orderNumber,
        t.table?.name ?? "",
        ...t.items.map((i) => i.itemNameSnapshot ?? i.name ?? ""),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [allTickets, stationFilter, orderTypeFilter, ticketSearch]);

  const avgAgeMins = useMemo(() => {
    if (tickets.length === 0) return 0;
    const total = tickets.reduce(
      (acc, t) =>
        acc + Math.max(0, Math.floor((nowMs - new Date(t.createdAt).getTime()) / 60_000)),
      0,
    );
    return Math.round(total / tickets.length);
  }, [tickets, nowMs]);

  const delayedCount = tickets.filter((t) => {
    const mins = Math.floor(
      (nowMs - new Date(t.createdAt).getTime()) / 60_000,
    );
    return t.status !== "ready" && mins >= 10;
  }).length;

  const toggleItemChecked = (key: string) => {
    setCheckedItems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Barista KDS"
    >
      <div className="space-y-5">
        <PageHeader
          eyebrow={`${user?.assignedOutlet?.name ?? "Outlet Queue"} · ${allTickets.length} Active Tickets`}
          title="Live Orders & Barista KDS"
          description="Live drink and kitchen order queue with station filters, item check-off, elapsed timers, and completed order history."
          actions={
            kdsEnabled ? (
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className={`gap-1.5 rounded-full px-3 py-1 text-label-sm ${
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
                  <span>{isOnline ? "Live Queue" : "Offline · Stale"}</span>
                </Badge>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  className="min-h-10 gap-1.5 rounded-full bg-background"
                >
                  {soundEnabled ? (
                    <Volume2
                      className="size-4 text-primary-ink"
                      aria-hidden="true"
                    />
                  ) : (
                    <VolumeX
                      className="size-4 text-muted-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <span>Sound: {soundEnabled ? "ON" : "OFF"}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void toggleFullscreen()}
                  className="min-h-10 gap-1.5 rounded-full bg-background"
                  aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
                >
                  {isFullscreen ? (
                    <Minimize2 className="size-4" aria-hidden="true" />
                  ) : (
                    <Maximize2 className="size-4" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                  </span>
                </Button>

                {delayedCount > 0 ? (
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-destructive-soft px-3 py-1 text-label-sm text-destructive-soft-foreground"
                  >
                    {delayedCount} overdue (&gt;10m)
                  </Badge>
                ) : null}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => kdsQuery.refetch()}
                  disabled={kdsQuery.isFetching}
                  className="min-h-10 gap-2 rounded-full bg-background"
                >
                  <span
                    className={kdsQuery.isFetching ? "animate-spin" : undefined}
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

        {kdsEnabled ? (
          <section
            aria-label="KDS station filters and history"
            className="space-y-3 rounded-xl border border-border bg-card px-4 py-3"
          >
            <span className="sr-only" aria-live="polite">
              {liveStatusAnnouncement}
            </span>
            {!isOnline ? (
              <div
                role="alert"
                className="rounded-lg border border-destructive bg-destructive-soft px-3 py-2 text-xs font-medium text-destructive-soft-foreground"
              >
                Connection lost — displayed tickets may be stale. Status updates will resume once reconnected.
              </div>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: `All Stations (${stationCounts.all})` },
                    {
                      id: "espresso",
                      label: `Coffee Bar (${stationCounts.espresso})`,
                    },
                    {
                      id: "kitchen",
                      label: `Hot Kitchen (${stationCounts.kitchen})`,
                    },
                  ] as const
                ).map((tab) => {
                  const active = stationFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStationFilter(tab.id)}
                      className={`min-h-[44px] rounded-full px-3.5 text-label-sm font-medium transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
                {(
                  [
                    { id: "all", label: "All Types" },
                    { id: "dine_in", label: "Dine-In" },
                    { id: "takeaway", label: "Takeaway" },
                  ] as const
                ).map((ot) => {
                  const active = orderTypeFilter === ot.id;
                  return (
                    <button
                      key={ot.id}
                      type="button"
                      onClick={() => setOrderTypeFilter(ot.id)}
                      className={`min-h-[44px] rounded-full border px-3 text-xs font-medium transition-colors ${
                        active
                          ? "border-primary bg-primary-soft text-primary-soft-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {ot.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                  value={ticketSearch}
                  onChange={setTicketSearch}
                  placeholder="Search order # or item..."
                  label="Search kitchen tickets"
                  className="w-full sm:w-52"
                />
                <Badge
                  variant="secondary"
                  className="breeze-money rounded-full bg-muted px-3 py-1 text-label-sm text-muted-foreground"
                >
                  Avg Age {avgAgeMins}m · Sync 10s
                </Badge>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setHistoryOpen(true)}
                  className="min-h-[44px] gap-1.5 rounded-full bg-background"
                >
                  <History className="size-4" aria-hidden="true" />
                  <span>Completed &amp; Void History</span>
                </Button>
              </div>
            </div>
          </section>
        ) : null}

        {!kdsEnabled ? (
          <EmptyState
            icon={Lock}
            title="Barista Display requires Growth or Pro"
            description={`Your current ${tenant?.planId ?? "starter"} plan does not include the Barista / Kitchen Display System. Upgrade to Growth or Pro to unlock KDS.`}
          />
        ) : tickets.length === 0 && !kdsQuery.isLoading ? (
          <EmptyState
            icon={ChefHat}
            title="No active drinks in queue"
            description="New dine-in and takeaway orders will appear here automatically."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {COLUMNS.map((col) => {
              const colTickets = tickets.filter((t) => t.status === col.status);
              return (
                <section
                  key={col.status}
                  aria-label={col.label}
                  className={`flex flex-col space-y-3 rounded-xl border border-border bg-card p-4 ${col.accentClass}`}
                >
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <div className="flex items-center gap-2">
                      {col.status === "open" ? (
                        <Flame
                          className="size-4 text-primary-ink"
                          aria-hidden="true"
                        />
                      ) : col.status === KitchenTicketStatus.PREPARING ? (
                        <ChefHat
                          className="size-4 text-warning-ink"
                          aria-hidden="true"
                        />
                      ) : (
                        <CheckCircle2
                          className="size-4 text-success-ink"
                          aria-hidden="true"
                        />
                      )}
                      <div>
                        <h2 className="text-title-md text-foreground">
                          {col.label}
                        </h2>
                        <p className="text-label-sm text-muted-foreground">
                          {col.hint}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className={`breeze-money rounded-full ${col.badgeClass}`}
                    >
                      {colTickets.length}
                    </Badge>
                  </div>

                  {colTickets.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border bg-muted/30 py-8 text-center text-body-sm text-muted-foreground">
                      No tickets in {col.label.toLowerCase()}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {colTickets.map((t) => {
                        const mins = Math.max(
                          0,
                          Math.floor(
                            (nowMs - new Date(t.createdAt).getTime()) / 60_000,
                          ),
                        );
                        const timerTone =
                          t.status === KitchenTicketStatus.READY
                            ? "bg-success-soft text-success-soft-foreground"
                            : mins >= 10
                              ? "bg-destructive-soft text-destructive-soft-foreground"
                              : mins >= 5
                                ? "bg-warning-soft text-warning-soft-foreground"
                                : "bg-muted text-muted-foreground";

                        return (
                          <article
                            key={t.slug}
                            className="space-y-3 rounded-xl border border-border bg-background p-4 shadow-2xs"
                          >
                            <div className="flex items-start justify-between gap-2 border-b border-border pb-2.5">
                              <div>
                                <span className="breeze-money text-title-lg text-foreground">
                                  {t.orderNumber}
                                </span>
                                <p className="text-label-sm text-muted-foreground capitalize">
                                  {t.orderType.replace("_", " ")}
                                  {t.table ? ` · ${t.table.name}` : ""}
                                </p>
                              </div>
                              <Badge
                                variant="secondary"
                                className={`breeze-money gap-1 rounded-full ${timerTone}`}
                              >
                                <Clock
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                {mins}m
                              </Badge>
                            </div>

                            <ul className="space-y-2 text-body-md">
                              {t.items.map((item, idx) => {
                                const checkKey = `${t.slug}-${idx}`;
                                const isChecked = Boolean(
                                  checkedItems[checkKey],
                                );
                                return (
                                  <li
                                    key={checkKey}
                                    onClick={() =>
                                      col.status === KitchenTicketStatus.PREPARING &&
                                      toggleItemChecked(checkKey)
                                    }
                                    className={`flex items-start gap-2.5 rounded-lg px-1.5 py-1 ${
                                      col.status === KitchenTicketStatus.PREPARING
                                        ? "cursor-pointer hover:bg-muted/50"
                                        : ""
                                    }`}
                                  >
                                    {col.status === KitchenTicketStatus.PREPARING ? (
                                      isChecked ? (
                                        <CheckCircle2
                                          className="mt-0.5 size-4 shrink-0 text-success-ink"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <Circle
                                          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                                          aria-hidden="true"
                                        />
                                      )
                                    ) : null}
                                    <span className="breeze-money flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-label-md text-foreground">
                                      {item.qty}
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      <span
                                        className={`font-semibold ${
                                          isChecked
                                            ? "text-muted-foreground line-through"
                                            : "text-foreground"
                                        }`}
                                      >
                                        {item.name}
                                      </span>
                                      {item.modifiers &&
                                      item.modifiers.length > 0 ? (
                                        <div className="mt-1 flex flex-wrap gap-1">
                                          {item.modifiers.map((mod, mIdx) => {
                                            const modLabel =
                                              typeof mod === "string"
                                                ? mod
                                                : mod.titleSnapshot;
                                            return (
                                              <Badge
                                                key={`${modLabel}-${mIdx}`}
                                                variant="secondary"
                                                className="rounded-md bg-primary-soft px-1.5 py-0 text-[11px] text-primary-soft-foreground"
                                              >
                                                {modLabel}
                                              </Badge>
                                            );
                                          })}
                                        </div>
                                      ) : null}
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>

                            <div className="flex items-center gap-2 pt-1">
                              {col.nextStatus ? (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={statusMutation.isPending || !isOnline}
                                  onClick={() =>
                                    statusMutation.mutate({
                                      slug: t.slug,
                                      status: col.nextStatus!,
                                    })
                                  }
                                  className="breeze-primary-button min-h-[52px] flex-1 text-label-md font-semibold"
                                >
                                  {col.nextLabel}
                                </Button>
                              ) : (
                                <>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={statusMutation.isPending || !isOnline}
                                    onClick={() => setRecallTarget(t)}
                                    className="min-h-[44px] flex-1 gap-1.5 rounded-full"
                                  >
                                    <RotateCcw
                                      className="size-4"
                                      aria-hidden="true"
                                    />
                                    <span>Recall</span>
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setHistoryOpen(true)}
                                    className="min-h-[44px] flex-1 gap-1.5 rounded-full"
                                  >
                                    <CheckCircle2
                                      className="size-4 text-success-ink"
                                      aria-hidden="true"
                                    />
                                    <span>History</span>
                                  </Button>
                                </>
                              )}
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                aria-label={`Print KOT for ${t.orderNumber}`}
                                onClick={() =>
                                  notify.info(
                                    `KOT ${t.orderNumber} queued for kitchen printer`,
                                  )
                                }
                                className="size-11 shrink-0 rounded-full"
                              >
                                <Printer
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      <OrderHistoryDrawer
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        canRefund={canRefund}
        isCashier={isCashier}
      />

      <ConfirmDialog
        open={Boolean(recallTarget)}
        onOpenChange={(open) => {
          if (!open) setRecallTarget(null);
        }}
        title={`Recall ${recallTarget?.orderNumber ?? "ticket"} to Preparing?`}
        description="This moves the ticket back to the Preparing lane and notifies counter/waiter screens without erasing preparation history."
        confirmLabel="Recall to Preparing"
        onConfirm={() => {
          if (!recallTarget) return;
          statusMutation.mutate({ slug: recallTarget.slug, status: "preparing" });
          setRecallTarget(null);
        }}
      />
    </AppSidebarLayout>
  );
}

export default KdsPage;
