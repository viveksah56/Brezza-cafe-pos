import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Check,
  Clock,
  Coffee,
  History,
  Keyboard,
  Minus,
  Pause,
  Play,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  Wallet,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { TableActionButton } from "@/components/shared/data-table/table-action-button";
import {
  ViewToggle,
  useViewMode,
  type ViewMode,
} from "@/components/shared/data-display/view-toggle";
import { AppPagination } from "@/components/shared/pagination/app-pagination";
import { OtpField } from "@/components/shared/form/otp-field";
import { SearchInput } from "@/components/shared/form/search-input";
import { TextField } from "@/components/shared/form/text-field";
import { CategoryIcon, ProductMedia } from "@/components/shared/product-media";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { SyncStatusBar } from "@/features/sync/components/sync-status-bar";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/context";
import { usePosCatalog } from "@/features/menu/hooks/use-menu";
import type { MenuItem } from "@/features/menu/types/menu.types";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { normalizeClientRole } from "@/lib/rbac";
import {
  cancelPosOrder,
  closeShift,
  confirmPosOrder,
  createPosOrder,
  fetchActiveShift,
  fetchPosOrders,
  holdPosOrder,
  openShift,
  refundPosOrder,
  requestOrderQuote,
  resumePosOrder,
  voidPosOrder,
  type OrderQuoteResponse,
  type PosOrder,
} from "../api/pos.api";
import { CheckoutPaymentDialog } from "@/features/payments/components/checkout-payment-dialog";
import { OrderHistoryDrawer } from "../components/order-history-drawer";
import { PosShortcutsDialog } from "../components/pos-shortcuts-dialog";
import { ShiftReconciliationDialog } from "../components/shift-reconciliation-dialog";

interface CartLine {
  key: string;
  itemId: string;
  variantId: string | null;
  name: string;
  variantLabel: string | null;
  unitPricePaisa: string;
  catalogVersion: string;
  modifiers: Array<{ modifierId: string; title: string; priceDeltaPaisa: string; quantity: number }>;
  qty: number;
}

export function PosTerminalPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user, tenant, deviceSlug } = useAuth();
  const canonical = normalizeClientRole(user?.canonicalRole ?? user?.role);
  const canRefund = canonical === "owner" || canonical === "manager";
  const isCashier = canonical === "cashier";
  const [ticketSheetOpen, setTicketSheetOpen] = useState(false);

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const ordersQuery = useQuery({
    queryKey: ["pos-orders", user?.slug],
    queryFn: () => fetchPosOrders(),
    enabled: isAuthenticated,
  });

  const shiftQuery = useQuery({
    queryKey: ["pos-shift", user?.slug],
    queryFn: () => fetchActiveShift(),
    enabled: isAuthenticated,
  });

  const catalogQuery = usePosCatalog();

  // Catalog filter state
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [menuSearch, setMenuSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [ordersPagination, setOrdersPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  // Cart & order state
  const [orderType, setOrderType] = useState<"dine_in" | "takeaway">("dine_in");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [clientUuid, setClientUuid] = useState<string>(() => crypto.randomUUID());
  const [activeQuote, setActiveQuote] = useState<OrderQuoteResponse | null>(null);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const quoteSeqRef = useRef(0);
  const [configItem, setConfigItem] = useState<MenuItem | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
  const [selectedModifierIds, setSelectedModifierIds] = useState<string[]>([]);
  const [discountPercent, setDiscountPercent] = useState("0");
  const [discountPinOpen, setDiscountPinOpen] = useState(false);
  const [managerPin, setManagerPin] = useState("");
  const [discountReason, setDiscountReason] = useState("");

  // Void / Refund / Shift dialogs
  const [checkoutTarget, setCheckoutTarget] = useState<{
    orderId: string;
    orderNumber: string;
  } | null>(null);
  const [voidTarget, setVoidTarget] = useState<PosOrder | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidPin, setVoidPin] = useState("");

  const [refundTarget, setRefundTarget] = useState<PosOrder | null>(null);
  const [refundReason, setRefundReason] = useState("");

  const [shiftOpenDialog, setShiftOpenDialog] = useState(false);
  const [openingFloat, setOpeningFloat] = useState("5000");
  const [shiftCloseDialog, setShiftCloseDialog] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [historyOrderSlug, setHistoryOrderSlug] = useState<string | null>(null);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [ordersViewMode, setOrdersViewMode] = useViewMode(
    "brezza.pos.ordersView",
    "table",
  );

  const catalogCategories = useMemo(
    () => catalogQuery.data?.categories ?? [],
    [catalogQuery.data],
  );
  const catalogItems = useMemo(
    () => catalogQuery.data?.items ?? [],
    [catalogQuery.data],
  );

  const filteredMenu = useMemo(() => {
    const query = menuSearch.trim().toLowerCase();
    return catalogItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "all" || item.categoryId === selectedCategory;
      const matchesSearch =
        query.length === 0 ||
        item.nameEn.toLowerCase().includes(query) ||
        (item.nameNe ?? "").toLowerCase().includes(query) ||
        item.sku.toLowerCase().includes(query) ||
        item.category.nameEn.toLowerCase().includes(query);
      return matchesCategory && matchesSearch;
    });
  }, [catalogItems, selectedCategory, menuSearch]);

  const addConfiguredLine = (
    item: MenuItem,
    variantId: string | null,
    modifierIds: string[],
  ) => {
    const variant = variantId
      ? item.variants.find((v) => v.variantId === variantId) ?? null
      : null;
    const modifiers = item.modifierGroups.flatMap((g) =>
      g.modifiers
        .filter((m) => modifierIds.includes(m.modifierId))
        .map((m) => ({
          modifierId: m.modifierId,
          title: m.titleEn,
          priceDeltaPaisa: m.priceDeltaPaisa,
          quantity: 1,
        })),
    );
    const key = `${item.itemId}:${variantId ?? "base"}:${modifierIds.slice().sort().join(",")}`;
    const unitPricePaisa = variant
      ? variant.effectivePricePaisa
      : item.effectivePricePaisa;

    setCart((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          key,
          itemId: item.itemId,
          variantId,
          name: item.nameEn,
          variantLabel: variant?.nameEn ?? null,
          unitPricePaisa,
          catalogVersion: item.version,
          modifiers,
          qty: 1,
        },
      ];
    });
  };

  const handleTapMenuItem = (item: MenuItem) => {
    if (item.variants.length > 0 || item.modifierGroups.length > 0) {
      setConfigItem(item);
      setSelectedVariantId(item.variants[0]?.variantId ?? null);
      setSelectedModifierIds([]);
      return;
    }
    addConfiguredLine(item, null, []);
  };

  const updateItemQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, qty: item.qty + delta } : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  // Debounced server quote refresh with stale-response discard
  useEffect(() => {
    if (cart.length === 0) {
      return;
    }
    const seq = ++quoteSeqRef.current;
    const timer = window.setTimeout(async () => {
      setQuoteLoading(true);
      try {
        const disc = Math.min(100, Math.max(0, Number(discountPercent) || 0));
        const quote = await requestOrderQuote({
          outletId: catalogQuery.data?.outletId,
          items: cart.map((c) => ({
            itemId: c.itemId,
            variantId: c.variantId,
            quantity: c.qty,
            expectedCatalogVersion: c.catalogVersion,
            modifiers: c.modifiers.map((m) => ({
              modifierId: m.modifierId,
              quantity: m.quantity,
            })),
          })),
          discountPercent: disc,
        });
        if (quoteSeqRef.current === seq) {
          setActiveQuote(quote);
        }
      } catch {
        if (quoteSeqRef.current === seq) {
          setActiveQuote(null);
        }
      } finally {
        if (quoteSeqRef.current === seq) {
          setQuoteLoading(false);
        }
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [cart, discountPercent, catalogQuery.data?.outletId]);

  const createOrderMutation = useMutation({
    mutationFn: (vars: {
      payload: Parameters<typeof createPosOrder>[0];
      idempotencyKey: string;
    }) => createPosOrder(vars.payload, vars.idempotencyKey),
    onSuccess: (created) => {
      const msg = `Order ${created.orderNumber} (${created.lifecycleStatus ?? "confirmed"}) created`;
      setLiveAnnouncement(msg);
      notify.success(msg);
      setCart([]);
      setActiveQuote(null);
      setClientUuid(crypto.randomUUID());
      setDiscountPercent("0");
      setManagerPin("");
      setDiscountReason("");
      setDiscountPinOpen(false);
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
      queryClient.invalidateQueries({ queryKey: ["pos-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["pos", "catalog"] });
    },
    onError: (err) => notify.error(err.message || "Unable to create order"),
  });

  const holdMutation = useMutation({
    mutationFn: (p: { id: string; version?: string }) =>
      holdPosOrder(p.id, p.version),
    onSuccess: () => {
      notify.success("Order placed on hold");
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
    },
    onError: (err) => notify.error(err.message || "Unable to hold order"),
  });

  const resumeMutation = useMutation({
    mutationFn: (p: { id: string; version?: string }) =>
      resumePosOrder(p.id, p.version),
    onSuccess: () => {
      notify.success("Order resumed to draft");
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
    },
    onError: (err) => notify.error(err.message || "Unable to resume order"),
  });

  const confirmMutation = useMutation({
    mutationFn: (p: { id: string; version?: string }) =>
      confirmPosOrder(p.id, p.version),
    onSuccess: () => {
      notify.success("Order confirmed");
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
    },
    onError: (err) => notify.error(err.message || "Unable to confirm order"),
  });

  const cancelMutation = useMutation({
    mutationFn: (p: { id: string; version?: string }) =>
      cancelPosOrder(p.id, { reason: "Cancelled from register", expectedVersion: p.version }),
    onSuccess: () => {
      notify.success("Order cancelled");
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
    },
    onError: (err) => notify.error(err.message || "Unable to cancel order"),
  });

  const voidMutation = useMutation({
    mutationFn: (p: { slug: string; reason: string; managerPin?: string }) =>
      voidPosOrder(p.slug, { reason: p.reason, managerPin: p.managerPin }),
    onSuccess: () => {
      notify.success("Order voided and audited");
      setVoidTarget(null);
      setVoidReason("");
      setVoidPin("");
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
      queryClient.invalidateQueries({ queryKey: ["pos-dashboard"] });
    },
    onError: (err) => notify.error(err.message || "Void failed"),
  });

  const refundMutation = useMutation({
    mutationFn: (p: { slug: string; reason: string }) =>
      refundPosOrder(p.slug, p.reason),
    onSuccess: () => {
      notify.success("Refund recorded and audited");
      setRefundTarget(null);
      setRefundReason("");
      queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
      queryClient.invalidateQueries({ queryKey: ["pos-dashboard"] });
    },
    onError: (err) => notify.error(err.message || "Refund failed"),
  });

  const openShiftMutation = useMutation({
    mutationFn: openShift,
    onSuccess: () => {
      notify.success("Shift opened");
      setShiftOpenDialog(false);
      queryClient.invalidateQueries({ queryKey: ["pos-shift"] });
    },
    onError: (err) => notify.error(err.message || "Failed to open shift"),
  });

  const closeShiftMutation = useMutation({
    mutationFn: closeShift,
    onSuccess: (res) => {
      notify.success(`Shift closed (Variance: NPR ${res.varianceNpr})`);
      setShiftCloseDialog(false);
      queryClient.invalidateQueries({ queryKey: ["pos-shift"] });
    },
    onError: (err) => notify.error(err.message || "Failed to close shift"),
  });

  const handleCreateOrder = (mode: "confirmed" | "held" = "confirmed") => {
    const disc = Number(discountPercent) || 0;
    if (isCashier && disc > 10 && managerPin.length < 4) {
      setDiscountPinOpen(true);
      return;
    }
    createOrderMutation.mutate({
      idempotencyKey: clientUuid,
      payload: {
        outletId: catalogQuery.data?.outletId,
        clientUuid,
        orderType,
        mode,
        items: cart.map((c) => ({
          itemId: c.itemId,
          variantId: c.variantId,
          quantity: c.qty,
          expectedCatalogVersion: c.catalogVersion,
          modifiers: c.modifiers.map((m) => ({
            modifierId: m.modifierId,
            quantity: m.quantity,
          })),
        })),
        ...(activeQuote ? { expectedQuoteId: activeQuote.quoteId } : {}),
        discountPercent: disc,
        ...(managerPin.length >= 4
          ? { managerPin, reason: discountReason }
          : {}),
      },
    });
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable;

      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || e.key === "F2") {
        e.preventDefault();
        const searchEl = document.querySelector<HTMLInputElement>(
          'input[aria-label*="Search menu"], input[placeholder*="Search menu"]',
        );
        searchEl?.focus();
        return;
      }
      if (isTyping) return;
      if (e.key === "F3") {
        e.preventDefault();
        setCart([]);
        setClientUuid(crypto.randomUUID());
        setLiveAnnouncement("Started new empty ticket");
      } else if (e.key === "F6") {
        e.preventDefault();
        setHistoryOrderSlug(null);
        setHistoryDrawerOpen(true);
      } else if (e.key === "F8") {
        e.preventDefault();
        const openUnpaid = (ordersQuery.data ?? []).find(
          (o) =>
            o.orderId &&
            o.status !== "paid" &&
            o.status !== "voided" &&
            o.status !== "refunded",
        );
        if (openUnpaid?.orderId) {
          setCheckoutTarget({
            orderId: openUnpaid.orderId,
            orderNumber: openUnpaid.orderNumber,
          });
        } else {
          notify.info("No open unpaid order available for checkout");
        }
      } else if (e.key === "?") {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [ordersQuery.data]);

  const clampedDisc = Math.min(100, Math.max(0, Number(discountPercent) || 0));
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);
  const quotedSubtotal = activeQuote?.pricing.subtotalPaisa ?? "0";
  const quotedDiscount = activeQuote?.pricing.discountPaisa ?? "0";
  const quotedService = activeQuote?.pricing.serviceChargePaisa ?? "0";
  const quotedVat = activeQuote?.pricing.vatPaisa ?? "0";
  const quotedTotal = activeQuote?.pricing.totalPaisa ?? "0";

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="POS Register"
    >
      <div className="space-y-6 pb-20 lg:pb-0">
        <PageHeader
          eyebrow={user?.assignedOutlet?.name ?? "POS Counter"}
          title="Counter Register"
          description="Tap menu items to build a ticket, collect Cash or Fonepay QR payments, and manage your active shift."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShortcutsOpen(true)}
                className="min-h-10 gap-1.5 rounded-full bg-background"
                aria-label="Keyboard shortcuts"
              >
                <Keyboard className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">Shortcuts</span>
              </Button>
              <SyncStatusBar
                tenantSlug={tenant?.slug}
                outletId={user?.assignedOutlet?.slug}
                deviceSlug={deviceSlug}
                deviceId={deviceSlug}
              />
              {shiftQuery.data ? (
                <>
                  <Badge
                    variant="secondary"
                    className="rounded-full bg-success-soft px-3 py-1 text-label-sm text-success-soft-foreground"
                  >
                    Shift Open · Float NPR{" "}
                    {shiftQuery.data.openingFloat.toLocaleString()}
                  </Badge>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShiftCloseDialog(true)}
                    className="gap-1.5 rounded-full bg-background"
                  >
                    <Wallet className="size-4" aria-hidden="true" />
                    <span>Close Shift</span>
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setShiftOpenDialog(true)}
                  className="breeze-primary-button gap-1.5 px-4 text-label-md"
                >
                  <Wallet className="size-4" aria-hidden="true" />
                  <span>Open Shift</span>
                </Button>
              )}
            </div>
          }
        />

        {/* Register Split Workspace: Left Catalog + Recent Orders, Right Ticket */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            {/* Menu Catalog */}
            <section
              aria-label="Menu catalog"
              className="min-h-[620px] space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="space-y-3">
                <SearchInput
                  value={menuSearch}
                  onChange={setMenuSearch}
                  placeholder="Search drinks or bakery..."
                  label="Search menu items"
                  className="w-full sm:max-w-sm"
                />
                <div
                  role="tablist"
                  aria-label="Menu categories"
                  className="flex min-h-[44px] items-center gap-1.5 overflow-x-auto pb-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={selectedCategory === "all"}
                    onClick={() => setSelectedCategory("all")}
                    className={`min-h-10 shrink-0 rounded-full px-3.5 text-label-md whitespace-nowrap transition-colors ${
                      selectedCategory === "all"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All Items
                  </button>
                  {catalogCategories.map((cat) => {
                    const active = selectedCategory === cat.categoryId;
                    return (
                      <button
                        key={cat.categoryId}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setSelectedCategory(cat.categoryId)}
                        className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-label-md whitespace-nowrap transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <CategoryIcon categoryName={cat.nameEn} size="sm" />
                        <span>{cat.nameEn}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {catalogQuery.isLoading ? (
                <div
                  aria-label="Loading authorized outlet catalog"
                  className="grid min-h-[480px] grid-cols-2 gap-3 sm:grid-cols-3"
                >
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="min-h-[88px] animate-pulse rounded-xl border border-border bg-muted/40 p-3.5"
                    />
                  ))}
                </div>
              ) : filteredMenu.length === 0 ? (
                <p className="rounded-lg border border-border bg-muted/40 py-8 text-center text-body-sm text-muted-foreground">
                  {menuSearch
                    ? `No menu items match "${menuSearch}".`
                    : "No active menu items available for this outlet."}
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {filteredMenu.map((item) => {
                    const qtyInCart = cart
                      .filter((c) => c.itemId === item.itemId)
                      .reduce((s, c) => s + c.qty, 0);
                    return (
                      <button
                        key={item.itemId}
                        type="button"
                        onClick={() => handleTapMenuItem(item)}
                        className="group relative flex min-h-[88px] flex-col justify-between rounded-xl border border-border bg-background p-3.5 text-left transition-[border-color,background-color,transform] hover:border-primary/50 hover:bg-primary-soft/25 active:scale-[0.99]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <ProductMedia
                              itemName={item.nameEn}
                              categoryName={item.category.nameEn}
                              size="xs"
                            />
                            <span className="truncate text-label-sm text-muted-foreground">
                              {item.category.nameEn}
                            </span>
                          </div>
                          {qtyInCart > 0 ? (
                            <Badge className="rounded-full bg-primary px-2 py-0 text-[11px] text-primary-foreground">
                              {qtyInCart}
                            </Badge>
                          ) : (
                            <span className="flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                              <Plus className="size-3.5" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                        <div className="mt-2">
                          <p className="truncate text-title-md text-foreground">
                            {item.nameEn}
                          </p>
                          {item.nameNe ? (
                            <p className="truncate text-xs text-muted-foreground">
                              {item.nameNe}
                            </p>
                          ) : null}
                          <p className="breeze-money text-body-sm text-muted-foreground">
                            {formatPaisaToNpr(item.effectivePricePaisa)}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Recent & Open Orders (DataTable + Tooltip Actions + Details Link) */}
            <section
              aria-label="Recent orders"
              className="space-y-4 rounded-xl border border-border bg-card p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Receipt className="size-4 text-primary-ink" aria-hidden="true" />
                  <h2 className="text-title-lg text-foreground">
                    Active &amp; Recent Orders
                  </h2>
                  <Badge variant="secondary" className="rounded-full tabular-nums">
                    {(ordersQuery.data ?? []).length}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SearchInput
                    value={orderSearch}
                    onChange={(val) => {
                      setOrderSearch(val);
                      setOrdersPagination((p) => ({ ...p, pageIndex: 0 }));
                    }}
                    placeholder="Search order # or status..."
                    label="Search recent orders"
                    className="w-full sm:w-56"
                  />
                  <ViewToggle
                    value={ordersViewMode}
                    onChange={setOrdersViewMode}
                    ariaLabel="Orders view mode"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setHistoryOrderSlug(null);
                      setHistoryDrawerOpen(true);
                    }}
                    className="h-9 gap-1.5 rounded-full"
                  >
                    <History className="size-4" aria-hidden="true" />
                    <span>History Drawer</span>
                  </Button>
                </div>
              </div>

              <RecentOrdersDataTable
                orders={ordersQuery.data ?? []}
                search={orderSearch}
                viewMode={ordersViewMode}
                pagination={ordersPagination}
                onPaginationChange={setOrdersPagination}
                isLoading={ordersQuery.isLoading}
                isFetching={ordersQuery.isFetching}
                canRefund={canRefund}
                onCollectPayment={(ord) =>
                  ord.orderId &&
                  setCheckoutTarget({
                    orderId: ord.orderId,
                    orderNumber: ord.orderNumber,
                  })
                }
                onHold={(ord) =>
                  ord.orderId &&
                  holdMutation.mutate({ id: ord.orderId, version: ord.version })
                }
                onResume={(ord) =>
                  ord.orderId &&
                  resumeMutation.mutate({ id: ord.orderId, version: ord.version })
                }
                onConfirm={(ord) =>
                  ord.orderId &&
                  confirmMutation.mutate({ id: ord.orderId, version: ord.version })
                }
                onCancel={(ord) =>
                  ord.orderId &&
                  cancelMutation.mutate({ id: ord.orderId, version: ord.version })
                }
                onVoid={(ord) => setVoidTarget(ord)}
                onRefund={(ord) => setRefundTarget(ord)}
              />
            </section>
          </div>

          {/* Right Rail: Current Order Ticket (Desktop) */}
          <aside
            id="pos-cart-section"
            aria-label="Current order ticket"
            className="hidden lg:block lg:col-span-5"
          >
            <div className="sticky top-20 space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Coffee className="size-4 text-primary-ink" aria-hidden="true" />
                  <h2 className="text-title-lg text-foreground">
                    Current Ticket
                  </h2>
                </div>
                <OrderHistoryDrawer
        open={historyDrawerOpen}
        onOpenChange={setHistoryDrawerOpen}
        canRefund={canRefund}
        isCashier={isCashier}
        initialOrderSlug={historyOrderSlug}
      />

      {cart.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="inline-flex items-center gap-1 text-label-sm text-muted-foreground hover:text-destructive-ink"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                    Clear
                  </button>
                ) : null}
              </div>

              {/* Order Type Segmented Switch */}
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted p-1">
                <button
                  type="button"
                  onClick={() => setOrderType("dine_in")}
                  className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-label-md transition-colors ${
                    orderType === "dine_in"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <UtensilsCrossed className="size-3.5" aria-hidden="true" />
                  Dine-in
                </button>
                <button
                  type="button"
                  onClick={() => setOrderType("takeaway")}
                  className={`flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-label-md transition-colors ${
                    orderType === "takeaway"
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <ShoppingBag className="size-3.5" aria-hidden="true" />
                  Takeaway
                </button>
              </div>

              {cart.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-10 text-center">
                  <p className="text-title-md text-foreground">
                    Ticket is empty
                  </p>
                  <p className="mt-1 text-body-sm text-muted-foreground">
                    Tap drinks or bakery items on the left to add them to this
                    order.
                  </p>
                </div>
              ) : (
                <>
                  <ul className="divide-y divide-border rounded-xl border border-border">
                    {cart.map((i) => (
                      <li
                        key={i.key}
                        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-3.5 py-3"
                      >
                        <div className="min-w-0 flex-1 basis-36">
                          <p className="truncate text-title-md text-foreground">
                            {i.name}
                            {i.variantLabel ? ` (${i.variantLabel})` : ""}
                          </p>
                          {i.modifiers.length > 0 ? (
                            <p className="truncate text-xs text-muted-foreground">
                              + {i.modifiers.map((m) => m.title).join(", ")}
                            </p>
                          ) : null}
                          <p className="breeze-money text-body-sm text-muted-foreground">
                            {formatPaisaToNpr(i.unitPricePaisa)} each
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            aria-label={`Decrease ${i.name}`}
                            onClick={() => updateItemQty(i.key, -1)}
                            className="flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-muted"
                          >
                            <Minus className="size-3.5" aria-hidden="true" />
                          </button>
                          <span className="breeze-money w-5 text-center text-label-md text-foreground">
                            {i.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase ${i.name}`}
                            onClick={() => updateItemQty(i.key, 1)}
                            className="flex size-9 items-center justify-center rounded-full border border-border bg-background text-foreground hover:bg-muted"
                          >
                            <Plus className="size-3.5" aria-hidden="true" />
                          </button>
                          <span className="breeze-money min-w-[5.25rem] text-right text-title-md text-foreground">
                            {formatPaisaToNpr(
                              (BigInt(i.unitPricePaisa) * BigInt(i.qty)).toString(),
                            )}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <TextField
                    label="Discount (%)"
                    type="number"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    helperText={
                      isCashier
                        ? "Up to 10% allowed; >10% requires Manager PIN"
                        : undefined
                    }
                  />

                  <div className="space-y-1.5 rounded-xl bg-muted/50 p-3.5 text-body-sm">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>Subtotal ({itemCount} items)</span>
                      <span className="breeze-money">
                        {quoteLoading ? "..." : formatPaisaToNpr(quotedSubtotal)}
                      </span>
                    </div>
                    {BigInt(quotedDiscount) > 0n ? (
                      <div className="flex items-center justify-between text-primary-ink">
                        <span>Discount ({clampedDisc}%)</span>
                        <span className="breeze-money">
                          -{formatPaisaToNpr(quotedDiscount)}
                        </span>
                      </div>
                    ) : null}
                    {BigInt(quotedService) > 0n ? (
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Service Charge</span>
                        <span className="breeze-money">
                          {formatPaisaToNpr(quotedService)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span>VAT</span>
                      <span className="breeze-money">
                        {quoteLoading ? "..." : formatPaisaToNpr(quotedVat)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-t border-border pt-2 text-title-lg text-foreground">
                      <span>Server Quoted Total</span>
                      <span className="breeze-money">
                        {quoteLoading ? "Calculating..." : formatPaisaToNpr(quotedTotal)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2 xl:grid-cols-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={createOrderMutation.isPending || quoteLoading}
                      onClick={() => handleCreateOrder("held")}
                      className="min-h-touch w-full px-3 text-title-md"
                    >
                      Hold Order
                    </Button>
                    <Button
                      type="button"
                      disabled={createOrderMutation.isPending || quoteLoading}
                      onClick={() => handleCreateOrder("confirmed")}
                      className="breeze-primary-button min-h-touch w-full gap-1.5 px-3 py-2 text-title-md"
                    >
                      <Plus className="size-4 shrink-0" aria-hidden="true" />
                      <span>
                        Place Order ·{" "}
                        <span className="breeze-money">
                          {formatPaisaToNpr(quotedTotal)}
                        </span>
                      </span>
                    </Button>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Checkout & Split Payment Dialog */}
      <CheckoutPaymentDialog
        open={Boolean(checkoutTarget)}
        onOpenChange={(open) => {
          if (!open) setCheckoutTarget(null);
        }}
        orderId={checkoutTarget?.orderId ?? null}
        orderNumber={checkoutTarget?.orderNumber ?? ""}
      />

      {/* Variant & Modifier Configuration Dialog */}
      <Dialog
        open={Boolean(configItem)}
        onOpenChange={(open) => {
          if (!open) setConfigItem(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{configItem?.nameEn}</DialogTitle>
            <DialogDescription>
              Select variant and optional modifiers. Pricing is resolved by the server.
            </DialogDescription>
          </DialogHeader>
          {configItem ? (
            <div className="space-y-4">
              {configItem.variants.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Variant</p>
                  <div className="grid grid-cols-2 gap-2">
                    {configItem.variants.map((v) => (
                      <Button
                        key={v.variantId}
                        type="button"
                        variant={selectedVariantId === v.variantId ? "default" : "outline"}
                        className="min-h-[44px] justify-between"
                        onClick={() => setSelectedVariantId(v.variantId)}
                      >
                        <span>{v.nameEn}</span>
                        <span className="breeze-money text-xs">
                          {formatPaisaToNpr(v.effectivePricePaisa)}
                        </span>
                      </Button>
                    ))}
                  </div>
                </div>
              ) : null}
              {configItem.modifierGroups.map((g) => (
                <div key={g.groupId} className="space-y-2">
                  <p className="text-sm font-medium">
                    {g.titleEn} ({g.minSelections}–{g.maxSelections})
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {g.modifiers.map((m) => {
                      const active = selectedModifierIds.includes(m.modifierId);
                      return (
                        <Button
                          key={m.modifierId}
                          type="button"
                          variant={active ? "default" : "outline"}
                          className="min-h-[44px] justify-between"
                          onClick={() =>
                            setSelectedModifierIds((prev) =>
                              prev.includes(m.modifierId)
                                ? prev.filter((id) => id !== m.modifierId)
                                : [...prev, m.modifierId],
                            )
                          }
                        >
                          <span>{m.titleEn}</span>
                          <span className="breeze-money text-xs">
                            +{formatPaisaToNpr(m.priceDeltaPaisa)}
                          </span>
                        </Button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => setConfigItem(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              className="min-h-[44px]"
              onClick={() => {
                if (configItem) {
                  addConfiguredLine(
                    configItem,
                    selectedVariantId,
                    selectedModifierIds,
                  );
                  setConfigItem(null);
                }
              }}
            >
              Add to Ticket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manager PIN Override for >10% Discount */}
      <Dialog open={discountPinOpen} onOpenChange={setDiscountPinOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Manager PIN Required</DialogTitle>
            <DialogDescription>
              Applying a {discountPercent}% discount exceeds the 10% cashier
              limit. Enter a Manager or Owner PIN to approve.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <OtpField
              label="Manager PIN"
              length={4}
              value={managerPin}
              onChange={setManagerPin}
              required
            />
            <TextField
              label="Reason"
              value={discountReason}
              onChange={(e) => setDiscountReason(e.target.value)}
              placeholder="e.g. Loyalty / damaged item"
            />
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDiscountPinOpen(false)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={managerPin.length < 4 || createOrderMutation.isPending}
              onClick={() => handleCreateOrder("confirmed")}
              className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
            >
              Approve &amp; Place Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Void Dialog */}
      <Dialog
        open={Boolean(voidTarget)}
        onOpenChange={(o) => !o && setVoidTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Void {voidTarget?.orderNumber}</DialogTitle>
            <DialogDescription>
              {isCashier
                ? "Manager PIN approval is required to void an order before payment."
                : "Provide a reason for voiding this order."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <TextField
              label="Void Reason"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              required
            />
            {isCashier ? (
              <OtpField
                label="Manager PIN"
                length={4}
                value={voidPin}
                onChange={setVoidPin}
                required
              />
            ) : null}
          </div>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setVoidTarget(null)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={
                voidReason.trim().length < 3 ||
                (isCashier && voidPin.length < 4)
              }
              onClick={() =>
                voidTarget &&
                voidMutation.mutate({
                  slug: voidTarget.slug,
                  reason: voidReason.trim(),
                  ...(isCashier ? { managerPin: voidPin } : {}),
                })
              }
              className="rounded-full"
            >
              Confirm Void
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Refund Dialog (Owner & Manager only) */}
      <Dialog
        open={Boolean(refundTarget)}
        onOpenChange={(o) => !o && setRefundTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Refund {refundTarget?.orderNumber}</DialogTitle>
            <DialogDescription>
              Only Owners and Managers can refund a paid order.
            </DialogDescription>
          </DialogHeader>
          <TextField
            label="Refund Reason"
            value={refundReason}
            onChange={(e) => setRefundReason(e.target.value)}
            required
          />
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRefundTarget(null)}
              className="rounded-full"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={refundReason.trim().length < 3}
              onClick={() =>
                refundTarget &&
                refundMutation.mutate({
                  slug: refundTarget.slug,
                  reason: refundReason.trim(),
                })
              }
              className="rounded-full"
            >
              Confirm Refund
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Open / Close Shift Dialogs */}
      <Dialog open={shiftOpenDialog} onOpenChange={setShiftOpenDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Open Shift</DialogTitle>
          </DialogHeader>
          <TextField
            label="Opening Cash Float (NPR)"
            type="number"
            value={openingFloat}
            onChange={(e) => setOpeningFloat(e.target.value)}
          />
          <DialogFooter>
            <Button
              type="button"
              onClick={() =>
                openShiftMutation.mutate({ openingFloat: Number(openingFloat) })
              }
              className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
            >
              Open Shift
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ShiftReconciliationDialog
        open={shiftCloseDialog}
        onOpenChange={setShiftCloseDialog}
        shift={shiftQuery.data ?? null}
        orders={ordersQuery.data ?? []}
        isPending={closeShiftMutation.isPending}
        onConfirmClose={(countedCashNpr) =>
          closeShiftMutation.mutate(countedCashNpr)
        }
      />

      <div role="status" aria-live="polite" className="sr-only">
        {liveAnnouncement}
      </div>

      <OrderHistoryDrawer
        open={historyDrawerOpen}
        onOpenChange={setHistoryDrawerOpen}
        canRefund={canRefund}
        isCashier={isCashier}
        initialOrderSlug={historyOrderSlug}
      />

      {cart.length > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-4 py-3 backdrop-blur-xs lg:hidden">
          <div className="min-w-0">
            <p className="breeze-money text-label-sm text-muted-foreground">
              {itemCount} item(s) in ticket
            </p>
            <p className="breeze-money text-title-md text-foreground">
              {formatPaisaToNpr(quotedTotal)}
            </p>
          </div>
          <Button
            type="button"
            onClick={() => setTicketSheetOpen(true)}
            className="breeze-primary-button px-5 text-label-md"
          >
            View Ticket
          </Button>
        </div>
      ) : null}

      {/* Mobile Ticket Sheet */}
      <Sheet open={ticketSheetOpen} onOpenChange={setTicketSheetOpen}>
        <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl">
          <SheetHeader className="pb-2">
            <SheetTitle>Current Ticket ({itemCount} items)</SheetTitle>
            <SheetDescription>
              Review items, adjust quantities, or place your order.
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-4 px-4 pb-6">
            {cart.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {item.name}
                    {item.variantLabel ? ` (${item.variantLabel})` : ""}
                  </p>
                  <p className="breeze-money text-xs text-muted-foreground">
                    {formatPaisaToNpr(item.unitPricePaisa)} each
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Decrease ${item.name}`}
                    onClick={() => updateItemQty(item.key, -1)}
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <span className="w-6 text-center text-sm font-semibold">
                    {item.qty}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Increase ${item.name}`}
                    onClick={() => updateItemQty(item.key, 1)}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
            <div className="space-y-1.5 rounded-lg border border-border bg-muted/20 p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span className="breeze-money">
                  {formatPaisaToNpr(quotedSubtotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">VAT</span>
                <span className="breeze-money">{formatPaisaToNpr(quotedVat)}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5 font-bold">
                <span>Total</span>
                <span className="breeze-money">
                  {formatPaisaToNpr(quotedTotal)}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={createOrderMutation.isPending || quoteLoading}
                onClick={() => {
                  setTicketSheetOpen(false);
                  handleCreateOrder("held");
                }}
                className="min-h-11"
              >
                Hold Order
              </Button>
              <Button
                type="button"
                disabled={createOrderMutation.isPending || quoteLoading}
                onClick={() => {
                  setTicketSheetOpen(false);
                  handleCreateOrder("confirmed");
                }}
                className="breeze-primary-button min-h-11"
              >
                Place Order · {formatPaisaToNpr(quotedTotal)}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <PosShortcutsDialog
        open={shortcutsOpen}
        onOpenChange={setShortcutsOpen}
      />
    </AppSidebarLayout>
  );
}

function formatElapsedLabel(isoDate: string): string {
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return "";
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString("en-NP", {
    month: "short",
    day: "numeric",
  });
}

function getOrderItemCount(ord: PosOrder): number {
  return (ord.items ?? []).reduce(
    (sum, item) => sum + (item.quantity ?? item.qty ?? 1),
    0,
  );
}

function RecentOrdersDataTable({
  orders,
  search,
  viewMode,
  pagination,
  onPaginationChange,
  isLoading,
  isFetching,
  canRefund,
  onCollectPayment,
  onHold,
  onResume,
  onConfirm,
  onCancel,
  onVoid,
  onRefund,
}: {
  orders: readonly PosOrder[];
  search: string;
  viewMode: ViewMode;
  pagination: { pageIndex: number; pageSize: number };
  onPaginationChange: (next: { pageIndex: number; pageSize: number }) => void;
  isLoading: boolean;
  isFetching: boolean;
  canRefund: boolean;
  onCollectPayment: (ord: PosOrder) => void;
  onHold: (ord: PosOrder) => void;
  onResume: (ord: PosOrder) => void;
  onConfirm: (ord: PosOrder) => void;
  onCancel: (ord: PosOrder) => void;
  onVoid: (ord: PosOrder) => void;
  onRefund: (ord: PosOrder) => void;
}) {
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.status.toLowerCase().includes(q) ||
        o.orderType.toLowerCase().includes(q) ||
        (o.paymentMethod ?? "").toLowerCase().includes(q),
    );
  }, [orders, search]);

  const columns = useMemo<ColumnDef<PosOrder>[]>(
    () => [
      {
        id: "orderNumber",
        header: "Order #",
        accessorKey: "orderNumber",
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: ord } }) => (
          <Link
            to={`/pos/orders/${ord.orderId ?? ord.slug}`}
            className="font-mono font-medium whitespace-nowrap text-primary-ink hover:underline"
          >
            {ord.orderNumber}
          </Link>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: ord } }) => (
          <StatusBadge status={ord.status} />
        ),
      },
      {
        id: "orderType",
        header: "Type",
        accessorKey: "orderType",
        cellClassName: "whitespace-nowrap capitalize text-muted-foreground",
        cell: ({ row: { original: ord } }) => (
          <span className="whitespace-nowrap">
            {ord.orderType.replace(/_/g, " ")}
          </span>
        ),
      },
      {
        id: "totalNpr",
        header: "Total",
        accessorFn: (o) => o.totalNpr,
        headerClassName: "text-right",
        cellClassName: "text-right whitespace-nowrap",
        cell: ({ row: { original: ord } }) => (
          <div className="text-right">
            <span className="font-medium tabular-nums text-foreground">
              NPR {ord.totalNpr.toLocaleString()}
            </span>
            {ord.paymentMethod ? (
              <span className="block text-xs capitalize text-muted-foreground">
                via {ord.paymentMethod}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        id: "actions",
        header: <span className="block text-right">Actions</span>,
        enableSorting: false,
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: ord } }) => {
          const isDraftOrHeld =
            ord.lifecycleStatus === "draft" || ord.lifecycleStatus === "held";
          const isOpenLifecycle =
            ord.lifecycleStatus === "confirmed" || isDraftOrHeld;
          return (
            <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
              {ord.lifecycleStatus === "confirmed" && ord.orderId ? (
                <TableActionButton
                  icon={QrCode}
                  label={`Collect payment for ${ord.orderNumber}`}
                  onClick={() => onCollectPayment(ord)}
                />
              ) : null}
              {ord.lifecycleStatus === "draft" ? (
                <TableActionButton
                  icon={Pause}
                  label={`Hold ${ord.orderNumber}`}
                  onClick={() => onHold(ord)}
                />
              ) : null}
              {ord.lifecycleStatus === "held" ? (
                <>
                  <TableActionButton
                    icon={Play}
                    label={`Resume ${ord.orderNumber}`}
                    onClick={() => onResume(ord)}
                  />
                  <TableActionButton
                    icon={Check}
                    label={`Confirm ${ord.orderNumber}`}
                    onClick={() => onConfirm(ord)}
                  />
                </>
              ) : null}
              {isOpenLifecycle ? (
                isDraftOrHeld ? (
                  <TableActionButton
                    icon={XCircle}
                    label={`Cancel ${ord.orderNumber}`}
                    onClick={() => onCancel(ord)}
                    className="text-destructive-soft-foreground"
                  />
                ) : (
                  <TableActionButton
                    icon={Ban}
                    label={`Void ${ord.orderNumber}`}
                    onClick={() => onVoid(ord)}
                    className="text-destructive-soft-foreground"
                  />
                )
              ) : null}
              {ord.status === "paid" && canRefund ? (
                <TableActionButton
                  icon={RotateCcw}
                  label={`Refund ${ord.orderNumber}`}
                  onClick={() => onRefund(ord)}
                  className="text-destructive-soft-foreground"
                />
              ) : null}
            </div>
          );
        },
      },
    ],
    [
      canRefund,
      onCancel,
      onCollectPayment,
      onConfirm,
      onHold,
      onRefund,
      onResume,
      onVoid,
    ],
  );

  const navigate = useNavigate();

  const renderOrderActions = (ord: PosOrder) => {
    const isDraftOrHeld =
      ord.lifecycleStatus === "draft" || ord.lifecycleStatus === "held";
    const isOpenLifecycle =
      ord.lifecycleStatus === "confirmed" || isDraftOrHeld;
    return (
      <div
        className="flex items-center justify-end gap-1"
        onClick={(e) => e.stopPropagation()}
      >
        {ord.lifecycleStatus === "confirmed" && ord.orderId ? (
          <TableActionButton
            icon={QrCode}
            label={`Collect payment for ${ord.orderNumber}`}
            onClick={() => onCollectPayment(ord)}
          />
        ) : null}
        {ord.lifecycleStatus === "draft" ? (
          <TableActionButton
            icon={Pause}
            label={`Hold ${ord.orderNumber}`}
            onClick={() => onHold(ord)}
          />
        ) : null}
        {ord.lifecycleStatus === "held" ? (
          <>
            <TableActionButton
              icon={Play}
              label={`Resume ${ord.orderNumber}`}
              onClick={() => onResume(ord)}
            />
            <TableActionButton
              icon={Check}
              label={`Confirm ${ord.orderNumber}`}
              onClick={() => onConfirm(ord)}
            />
          </>
        ) : null}
        {isOpenLifecycle ? (
          isDraftOrHeld ? (
            <TableActionButton
              icon={XCircle}
              label={`Cancel ${ord.orderNumber}`}
              onClick={() => onCancel(ord)}
              className="text-destructive-soft-foreground"
            />
          ) : (
            <TableActionButton
              icon={Ban}
              label={`Void ${ord.orderNumber}`}
              onClick={() => onVoid(ord)}
              className="text-destructive-soft-foreground"
            />
          )
        ) : null}
        {ord.status === "paid" && canRefund ? (
          <TableActionButton
            icon={RotateCcw}
            label={`Refund ${ord.orderNumber}`}
            onClick={() => onRefund(ord)}
            className="text-destructive-soft-foreground"
          />
        ) : null}
      </div>
    );
  };

  if (viewMode === "table") {
    return (
      <DataTable
        caption="Active and recent POS orders"
        mode="client"
        data={filtered}
        columns={columns}
        getRowId={(o) => o.orderId ?? o.slug}
        onRowClick={(ord) => navigate(`/pos/orders/${ord.orderId ?? ord.slug}`)}
        pagination={pagination}
        onPaginationChange={onPaginationChange}
        rowCount={filtered.length}
        isLoading={isLoading}
        isFetching={isFetching}
        emptyMessage="No orders match your filter"
      />
    );
  }

  const startIdx = pagination.pageIndex * pagination.pageSize;
  const pagedOrders = filtered.slice(startIdx, startIdx + pagination.pageSize);

  if (isLoading && filtered.length === 0) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse rounded-xl border border-border bg-muted/40"
          />
        ))}
      </div>
    );
  }

  if (pagedOrders.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center text-sm text-muted-foreground">
        No orders match your filter
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      {viewMode === "cards" ? (
        <div className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-2">
          {pagedOrders.map((ord) => {
            const itemCount = getOrderItemCount(ord);
            const elapsed = formatElapsedLabel(ord.createdAt);
            const channelLabel =
              ord.table?.name ?? ord.orderType.replace(/_/g, " ");
            return (
              <div
                key={ord.orderId ?? ord.slug}
                role="button"
                tabIndex={0}
                onClick={() =>
                  navigate(`/pos/orders/${ord.orderId ?? ord.slug}`)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/pos/orders/${ord.orderId ?? ord.slug}`);
                  }
                }}
                className="group flex cursor-pointer flex-col justify-between gap-3 rounded-xl border border-border bg-background p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-[13px] font-semibold whitespace-nowrap text-primary-ink group-hover:underline">
                      {ord.orderNumber}
                    </span>
                    <span className="shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums text-foreground">
                      NPR {ord.totalNpr.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
                      <Badge
                        variant="outline"
                        className="rounded-md px-1.5 py-0 text-[11px] capitalize"
                      >
                        {channelLabel}
                      </Badge>
                      <span className="tabular-nums">
                        {itemCount} {itemCount === 1 ? "item" : "items"}
                      </span>
                      {elapsed ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="size-3" aria-hidden="true" />
                            {elapsed}
                          </span>
                        </>
                      ) : null}
                    </div>
                    {ord.paymentMethod ? (
                      <span className="text-[11px] capitalize text-muted-foreground">
                        via {ord.paymentMethod}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={ord.status} />
                    {ord.fulfillmentStatus &&
                    ord.fulfillmentStatus !== ord.status ? (
                      <StatusBadge status={ord.fulfillmentStatus} />
                    ) : null}
                    {ord.paymentStatus && ord.paymentStatus !== ord.status ? (
                      <StatusBadge status={ord.paymentStatus} />
                    ) : null}
                  </div>
                  {renderOrderActions(ord)}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {pagedOrders.map((ord) => {
            const itemCount = getOrderItemCount(ord);
            const elapsed = formatElapsedLabel(ord.createdAt);
            const channelLabel =
              ord.table?.name ?? ord.orderType.replace(/_/g, " ");
            return (
              <li
                key={ord.orderId ?? ord.slug}
                role="button"
                tabIndex={0}
                onClick={() =>
                  navigate(`/pos/orders/${ord.orderId ?? ord.slug}`)
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    navigate(`/pos/orders/${ord.orderId ?? ord.slug}`);
                  }
                }}
                className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-mono text-sm font-semibold text-primary-ink">
                    {ord.orderNumber}
                  </span>
                  <Badge
                    variant="outline"
                    className="rounded-md px-1.5 py-0 text-[11px] capitalize"
                  >
                    {channelLabel}
                  </Badge>
                  <StatusBadge status={ord.status} />
                  {ord.fulfillmentStatus &&
                  ord.fulfillmentStatus !== ord.status ? (
                    <StatusBadge status={ord.fulfillmentStatus} />
                  ) : null}
                  {ord.paymentStatus && ord.paymentStatus !== ord.status ? (
                    <StatusBadge status={ord.paymentStatus} />
                  ) : null}
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {itemCount} {itemCount === 1 ? "item" : "items"}
                    {elapsed ? ` · ${elapsed}` : ""}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      NPR {ord.totalNpr.toLocaleString()}
                    </span>
                    {ord.paymentMethod ? (
                      <span className="block text-[11px] capitalize text-muted-foreground">
                        via {ord.paymentMethod}
                      </span>
                    ) : null}
                  </div>
                  {renderOrderActions(ord)}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AppPagination
        page={pagination.pageIndex + 1}
        pageSize={pagination.pageSize}
        totalItems={filtered.length}
        isFetching={isFetching}
        onPageChange={(nextPage) =>
          onPaginationChange({
            ...pagination,
            pageIndex: Math.max(0, nextPage - 1),
          })
        }
        onPageSizeChange={(nextSize) =>
          onPaginationChange({
            pageIndex: 0,
            pageSize: nextSize,
          })
        }
      />
    </div>
  );
}

export default PosTerminalPage;
