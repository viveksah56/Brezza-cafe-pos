import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  CreditCard,
  ExternalLink,
  QrCode,
  RefreshCw,
  Split,
} from "lucide-react";
import { useEffect, useState } from "react";
import { TextField } from "@/components/shared/form/text-field";
import { PaymentGatewayLogo } from "@/components/shared/payments/payment-gateway-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/context";
import { NumericKeypad } from "@/features/pos/components/numeric-keypad";
import { ApiError } from "@/lib/api/api-error";
import {
  formatPaisaToNpr,
  parseNprInputToPaisaString,
} from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import { PaymentIntentStatus } from "@/lib/enums/domain.enum";
import {
  createPaymentIntent,
  fetchOrderBills,
  fetchOrderPayments,
  fetchPaymentMethods,
  splitOrderBills,
  verifyPaymentIntent,
  type GatewayProvider,
  type PaymentIntentItem,
  type SplitBillPayload,
} from "../api/payments.api";
import { CheckoutCompletion } from "./checkout/checkout-completion";
import { CheckoutSummary } from "./checkout/checkout-summary";
import { SplitBillPanel } from "./checkout/split-bill-panel";
import {
  formatProviderDisplay,
  PaymentStatusBadge,
} from "./payment-status-badge";

interface CheckoutPaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string | null;
  orderNumber: string;
}

const PAYMENT_METHOD_OPTIONS: ReadonlyArray<{
  id: GatewayProvider;
  label: string;
  icon?: typeof Banknote;
}> = [
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "manual_card", label: "Card", icon: CreditCard },
  { id: "fonepay", label: "Fonepay" },
  { id: "esewa", label: "eSewa" },
  { id: "khalti", label: "Khalti" },
  { id: "nepalpay", label: "NEPALPAY" },
];

export function CheckoutPaymentDialog({
  open,
  onOpenChange,
  orderId,
  orderNumber,
}: CheckoutPaymentDialogProps) {
  const { tenant } = useAuth();
  const queryClient = useQueryClient();
  const [selectedBillId, setSelectedBillId] = useState<string>("");
  const [provider, setProvider] = useState<GatewayProvider>("cash");
  const [collectNpr, setCollectNpr] = useState("");
  const [tenderedNpr, setTenderedNpr] = useState("");
  const [manualRef, setManualRef] = useState("");
  const [splitPanelOpen, setSplitPanelOpen] = useState(false);
  const [pendingIntent, setPendingIntent] = useState<PaymentIntentItem | null>(
    null,
  );
  const [lastChangePaisa, setLastChangePaisa] = useState("0");
  const [idemKey, setIdemKey] = useState(() => crypto.randomUUID());

  const billsQuery = useQuery({
    queryKey: ["order-bills", orderId],
    queryFn: () => fetchOrderBills(orderId!),
    enabled: open && Boolean(orderId),
  });

  const orderPaymentsQuery = useQuery({
    queryKey: ["order-payments", orderId],
    queryFn: () => fetchOrderPayments(orderId!),
    enabled: open && Boolean(orderId),
  });

  const methodsQuery = useQuery({
    queryKey: ["payment-methods", "checkout"],
    queryFn: () => fetchPaymentMethods(),
    enabled: open,
    staleTime: 30_000,
  });

  const methodsByProvider = new Map(
    (methodsQuery.data?.methods ?? []).map((m) => [m.provider, m]),
  );

  const bills = billsQuery.data ?? orderPaymentsQuery.data?.bills ?? [];
  const activeBill =
    bills.find((b) => b.billId === selectedBillId) ??
    bills.find((b) => b.status !== "paid") ??
    bills[0] ??
    null;

  const existingUnresolvedIntent =
    pendingIntent ??
    (orderPaymentsQuery.data?.intents ?? []).find(
      (i) =>
        i.billId === activeBill?.billId &&
        ["created", "initiating", "pending", "unknown"].includes(i.status),
    ) ??
    null;

  const allBillsSettled =
    bills.length > 0 && bills.every((b) => b.status === "paid");

  const canSplitBills =
    bills.length > 0 &&
    bills.every((b) => b.status === "open") &&
    (orderPaymentsQuery.data?.payments ?? []).length === 0 &&
    BigInt(orderPaymentsQuery.data?.reservedPaisa ?? "0") === 0n;

  const splitMutation = useMutation({
    mutationFn: (payload: SplitBillPayload) => splitOrderBills(orderId!, payload),
    onSuccess: () => {
      setSplitPanelOpen(false);
      notify.success("Order bill split applied");
      void billsQuery.refetch();
      void orderPaymentsQuery.refetch();
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Failed to split bill"),
  });

  const resolvedAmountPaisa = (() => {
    if (!activeBill) return "0";
    if (!collectNpr.trim()) return activeBill.remainingPaisa;
    try {
      const parsed = BigInt(parseNprInputToPaisaString(collectNpr));
      const remaining = BigInt(activeBill.remainingPaisa);
      if (parsed <= 0n || parsed > remaining) return null;
      return parsed.toString();
    } catch {
      return null;
    }
  })();

  const payMutation = useMutation({
    mutationFn: async () => {
      if (!activeBill) throw new Error("No open bill selected");
      if (!resolvedAmountPaisa || BigInt(resolvedAmountPaisa) <= 0n) {
        throw new Error("Invalid payment amount");
      }
      const tenderedPaisa =
        provider === "cash" && tenderedNpr.trim()
          ? parseNprInputToPaisaString(tenderedNpr)
          : undefined;
      return createPaymentIntent(
        activeBill.billId,
        {
          provider,
          amountPaisa: resolvedAmountPaisa,
          ...(tenderedPaisa ? { tenderedPaisa } : {}),
          ...(provider === "manual_card" ? { manualRef: manualRef.trim() } : {}),
          returnUrl: window.location.href,
        },
        idemKey,
      );
    },
    onSuccess: (res) => {
      setIdemKey(crypto.randomUUID());
      if (res.intent.status === PaymentIntentStatus.SUCCEEDED) {
        const change = res.payment?.changePaisa ?? "0";
        setLastChangePaisa(change);
        notify.success(
          BigInt(change) > 0n
            ? `Settled! Change due: ${formatPaisaToNpr(change)}`
            : "Payment settled!",
        );
        setPendingIntent(null);
        setTenderedNpr("");
        setCollectNpr("");
        void billsQuery.refetch();
        void orderPaymentsQuery.refetch();
        void queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
        void queryClient.invalidateQueries({ queryKey: ["pos-dashboard"] });
        void queryClient.invalidateQueries({ queryKey: ["payment-transactions"] });
        void queryClient.invalidateQueries({ queryKey: ["payment-workspace-summary"] });
      } else {
        setPendingIntent(res.intent);
        notify.info(
          `Verification pending (${formatProviderDisplay(res.intent.provider)})`,
        );
        void orderPaymentsQuery.refetch();
        void queryClient.invalidateQueries({ queryKey: ["payment-pending-intents"] });
      }
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Checkout failed"),
  });

  const verifyMutation = useMutation({
    mutationFn: (intentId: string) => verifyPaymentIntent(intentId),
    onSuccess: (res) => {
      setPendingIntent(res.intent);
      if (res.intent.status === PaymentIntentStatus.SUCCEEDED) {
        notify.success("Digital payment verified and settled");
        setPendingIntent(null);
        void billsQuery.refetch();
        void orderPaymentsQuery.refetch();
        void queryClient.invalidateQueries({ queryKey: ["pos-orders"] });
        void queryClient.invalidateQueries({ queryKey: ["payment-transactions"] });
        void queryClient.invalidateQueries({ queryKey: ["payment-pending-intents"] });
      } else {
        notify.info(`Current status: ${res.intent.status}`);
      }
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Verification failed"),
  });

  // Non-destructive POS checkout shortcuts: F8 selects Cash, F9 verifies pending intent
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F8") {
        e.preventDefault();
        setProvider("cash");
      } else if (
        e.key === "F9" &&
        existingUnresolvedIntent &&
        !verifyMutation.isPending
      ) {
        e.preventDefault();
        verifyMutation.mutate(existingUnresolvedIntent.intentId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, existingUnresolvedIntent, verifyMutation]);

  const cashInsufficient = (() => {
    if (!resolvedAmountPaisa || provider !== "cash" || !tenderedNpr.trim()) {
      return false;
    }
    try {
      return (
        BigInt(parseNprInputToPaisaString(tenderedNpr)) <
        BigInt(resolvedAmountPaisa)
      );
    } catch {
      return true;
    }
  })();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-dvh min-h-0 w-full max-w-none flex-col gap-0 overflow-hidden bg-background p-0 text-foreground sm:max-w-none md:w-[82vw] lg:w-[70vw] xl:w-[62vw] data-[side=right]:sm:max-w-none data-[side=right]:md:w-[82vw] data-[side=right]:lg:w-[70vw] data-[side=right]:xl:w-[62vw]"
      >
        {/* Fixed Sheet Header */}
        <SheetHeader className="shrink-0 border-b border-border px-5 py-4 pr-14">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <SheetTitle className="text-lg font-semibold">
                {allBillsSettled
                  ? `Receipt · ${orderNumber}`
                  : `POS Checkout · ${orderNumber}`}
              </SheetTitle>
              <SheetDescription className="text-xs">
                {allBillsSettled
                  ? "Authoritative customer receipt · Safe reprint anytime"
                  : "Authoritative integer-paisa settlement · F8 Cash · F9 Verify Pending"}
              </SheetDescription>
            </div>
            {canSplitBills && !allBillsSettled ? (
              <Button
                type="button"
                size="sm"
                variant={splitPanelOpen ? "secondary" : "outline"}
                onClick={() => setSplitPanelOpen((prev) => !prev)}
                className="h-9 gap-1.5"
              >
                <Split className="size-4" aria-hidden="true" />
                Split Bill
              </Button>
            ) : null}
          </div>
        </SheetHeader>

        {/* Full-Page Receipt Sheet when Settled */}
        {allBillsSettled && orderId ? (
          <CheckoutCompletion
            orderId={orderId}
            orderNumber={orderNumber}
            tenantName={tenant?.name}
            summary={orderPaymentsQuery.data}
            lastChangePaisa={lastChangePaisa}
            onClose={() => onOpenChange(false)}
          />
        ) : (
          /* 40:60 Professional Checkout Split Workspace inside Sheet */
          <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto md:grid-cols-12 md:overflow-hidden">
            <div className="md:col-span-5 md:min-h-0 md:overflow-y-auto">
              <CheckoutSummary
                orderNumber={orderNumber}
                summary={orderPaymentsQuery.data}
                activeBill={activeBill}
              />
            </div>

            <div className="flex min-h-0 flex-col md:col-span-7">
              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
                {splitPanelOpen && orderPaymentsQuery.data ? (
                  <SplitBillPanel
                    orderTotalPaisa={orderPaymentsQuery.data.totalPaisa}
                    isPending={splitMutation.isPending}
                    onApplySplit={(payload) => splitMutation.mutate(payload)}
                    onCancel={() => setSplitPanelOpen(false)}
                  />
                ) : null}

                {/* Active Bill Selector when split */}
                {bills.length > 1 ? (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Select Bill Portion ({bills.length})
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {bills.map((b) => (
                        <Button
                          key={b.billId}
                          type="button"
                          variant={
                            activeBill?.billId === b.billId
                              ? "default"
                              : "outline"
                          }
                          className="min-h-11 justify-between gap-2 px-3"
                          onClick={() => {
                            setSelectedBillId(b.billId);
                            setCollectNpr("");
                            setTenderedNpr("");
                          }}
                        >
                          <span className="min-w-0 truncate text-xs">
                            {b.billNumber}
                          </span>
                          <Badge
                            variant="secondary"
                            className="breeze-money shrink-0"
                          >
                            {b.status === "paid"
                              ? "Paid"
                              : formatPaisaToNpr(b.remainingPaisa)}
                          </Badge>
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : null}

                {activeBill && activeBill.status !== "paid" ? (
                  <>
                    {/* Payment Method Grid (48px touch controls) */}
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Payment Method
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {PAYMENT_METHOD_OPTIONS.map((m) => {
                          const Icon = m.icon ?? null;
                          const meta = methodsByProvider.get(m.id);
                          const isOperational =
                            m.id === "cash" ||
                            m.id === "manual_card" ||
                            Boolean(meta?.available);

                          return (
                            <Button
                              key={m.id}
                              type="button"
                              variant={
                                provider === m.id ? "default" : "outline"
                              }
                              disabled={!isOperational}
                              className="min-h-12 flex-col items-start justify-center gap-0.5 px-3 py-2 text-left"
                              onClick={() => setProvider(m.id)}
                            >
                              <span className="flex w-full items-center gap-2">
                                {Icon ? (
                                  <Icon
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <PaymentGatewayLogo
                                    provider={m.id}
                                    size="sm"
                                  />
                                )}
                                <span className="truncate font-medium">
                                  {m.label}
                                </span>
                              </span>
                              {!isOperational ? (
                                <span className="text-[10px] font-normal opacity-80">
                                  Not configured
                                </span>
                              ) : null}
                            </Button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Intentional Partial / Split Payment Amount */}
                    <TextField
                      label="Amount to Collect (NPR — blank for full remaining)"
                      value={collectNpr}
                      onChange={(e) => setCollectNpr(e.target.value)}
                      placeholder={formatPaisaToNpr(activeBill.remainingPaisa)}
                      helperText={
                        resolvedAmountPaisa === null
                          ? `Enter between NPR 0.01 and ${formatPaisaToNpr(activeBill.remainingPaisa)}`
                          : "Supports split payments across multiple methods on the same bill."
                      }
                    />

                    {provider === "cash" ? (
                      <div className="space-y-3">
                        <TextField
                          label="Cash Tendered (NPR, optional for exact)"
                          value={tenderedNpr}
                          onChange={(e) => setTenderedNpr(e.target.value)}
                          placeholder={formatPaisaToNpr(
                            resolvedAmountPaisa ?? activeBill.remainingPaisa,
                          )}
                        />

                        <NumericKeypad
                          value={tenderedNpr}
                          onChange={setTenderedNpr}
                          amountDuePaisa={
                            resolvedAmountPaisa ?? activeBill.remainingPaisa
                          }
                        />
                      </div>
                    ) : null}

                    {provider === "manual_card" ? (
                      <TextField
                        label="POS Terminal Approval Reference"
                        value={manualRef}
                        onChange={(e) => setManualRef(e.target.value)}
                        placeholder="AUTH-123456"
                      />
                    ) : null}

                    {/* Unresolved Intent Recovery Alert */}
                    {existingUnresolvedIntent ? (
                      <div
                        role="alert"
                        className="space-y-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm text-warning-ink"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2">
                            <AlertTriangle
                              className="mt-0.5 size-4 shrink-0 text-warning-ink"
                              aria-hidden="true"
                            />
                            <div>
                              <p className="font-semibold text-warning-ink">
                                Payment status uncertain. Do not pay again.
                              </p>
                              <p className="text-xs text-warning-ink/90">
                                {formatProviderDisplay(
                                  existingUnresolvedIntent.provider,
                                )}{" "}
                                attempt is preserved safely even if this sheet
                                closes.
                              </p>
                            </div>
                          </div>
                          <PaymentStatusBadge
                            status={existingUnresolvedIntent.status}
                          />
                        </div>

                        {existingUnresolvedIntent.qrPayload ? (
                          <div className="rounded-lg border border-border bg-background p-3">
                            <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
                              <QrCode
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Dynamic QR Payload
                            </p>
                            <p className="break-all font-mono text-[11px] text-muted-foreground">
                              {existingUnresolvedIntent.qrPayload}
                            </p>
                          </div>
                        ) : null}

                        <div className="flex flex-wrap items-center gap-2">
                          {existingUnresolvedIntent.checkoutUrl ? (
                            <a
                              href={existingUnresolvedIntent.checkoutUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                                className: "gap-1.5",
                              })}
                            >
                              <ExternalLink
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Open Provider Checkout
                            </a>
                          ) : null}
                          <Button
                            type="button"
                            size="sm"
                            disabled={verifyMutation.isPending}
                            onClick={() =>
                              verifyMutation.mutate(
                                existingUnresolvedIntent.intentId,
                              )
                            }
                            className="gap-1.5"
                          >
                            <RefreshCw
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            Verify Status Now (F9)
                          </Button>
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>

              {/* Persistent Sticky Sheet Footer */}
              <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-background px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-12"
                  onClick={() => onOpenChange(false)}
                >
                  Close
                </Button>
                {activeBill && activeBill.status !== "paid" ? (
                  <Button
                    type="button"
                    className="min-h-12 flex-1 px-6 text-base font-semibold sm:flex-initial"
                    disabled={
                      payMutation.isPending ||
                      cashInsufficient ||
                      !resolvedAmountPaisa ||
                      Boolean(existingUnresolvedIntent)
                    }
                    onClick={() => payMutation.mutate()}
                  >
                    {cashInsufficient
                      ? "Insufficient Cash"
                      : resolvedAmountPaisa
                        ? `Settle ${formatPaisaToNpr(resolvedAmountPaisa)}`
                        : "Enter Valid Amount"}
                  </Button>
                ) : null}
              </footer>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
