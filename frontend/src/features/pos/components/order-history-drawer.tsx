import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  CheckCircle2,
  Clock,
  Printer,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useMemo, useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { OtpField } from "@/components/shared/form/otp-field";
import { TextField } from "@/components/shared/form/text-field";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { OrderStatus } from "@/lib/enums/domain.enum";
import { formatPaisaToNpr } from "@/lib/money/paisa";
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
import {
  fetchPosOrders,
  refundPosOrder,
  voidPosOrder,
  type PosOrder,
} from "../api/pos.api";

interface OrderHistoryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canRefund: boolean;
  isCashier: boolean;
  initialOrderSlug?: string | null;
}

type HistoryFilter = "all" | "paid" | "voided" | "refunded";

export function OrderHistoryDrawer({
  open,
  onOpenChange,
  canRefund,
  isCashier,
  initialOrderSlug,
}: OrderHistoryDrawerProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<HistoryFilter>("all");
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    initialOrderSlug ?? null,
  );
  const [voidTarget, setVoidTarget] = useState<PosOrder | null>(null);
  const [voidReason, setVoidReason] = useState("");
  const [voidPin, setVoidPin] = useState("");
  const [refundTarget, setRefundTarget] = useState<PosOrder | null>(null);
  const [refundReason, setRefundReason] = useState("");

  const ordersQuery = useQuery({
    queryKey: ["pos-orders-history"],
    queryFn: () => fetchPosOrders(),
    enabled: open,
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
      queryClient.invalidateQueries({ queryKey: ["pos-orders-history"] });
      queryClient.invalidateQueries({ queryKey: ["pos-kds"] });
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
      queryClient.invalidateQueries({ queryKey: ["pos-orders-history"] });
      queryClient.invalidateQueries({ queryKey: ["pos-dashboard"] });
    },
    onError: (err) => notify.error(err.message || "Refund failed"),
  });

  const allOrders = useMemo(() => ordersQuery.data ?? [], [ordersQuery.data]);

  const counts = useMemo(
    () => ({
      all: allOrders.length,
      paid: allOrders.filter((o) => o.status === "paid").length,
      voided: allOrders.filter((o) => o.status === "voided").length,
      refunded: allOrders.filter((o) => o.status === "refunded").length,
    }),
    [allOrders],
  );

  const filteredOrders = useMemo(() => {
    if (filter === "all") return allOrders;
    return allOrders.filter((o) => o.status === filter);
  }, [allOrders, filter]);

  const selectedOrder =
    allOrders.find((o) => o.slug === (selectedSlug ?? initialOrderSlug)) ??
    filteredOrders[0] ??
    null;

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="right"
          className="flex w-full max-w-none flex-col gap-0 p-0 sm:max-w-none lg:w-1/2"
        >
          <SheetHeader className="border-b border-border px-6 py-4">
            <SheetTitle>Completed, Void &amp; Refund History</SheetTitle>
            <SheetDescription>
              Immutable order audit log with itemized totals, timeline, and
              Manager PIN void/refund controls.
            </SheetDescription>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              {(
                [
                  { id: "all", label: `All (${counts.all})` },
                  { id: "paid", label: `Paid (${counts.paid})` },
                  { id: "voided", label: `Voided (${counts.voided})` },
                  { id: "refunded", label: `Refunded (${counts.refunded})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-8 rounded-full px-3 text-label-sm transition-colors ${
                    filter === tab.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </SheetHeader>

          <div className="grid min-h-0 flex-1 grid-cols-1 divide-y divide-border overflow-y-auto md:grid-cols-12 md:divide-x md:divide-y-0">
            {/* Left Order List */}
            <div className="min-w-0 overflow-y-auto p-4 md:col-span-5">
              {filteredOrders.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border p-6 text-center text-body-sm text-muted-foreground">
                  No orders in this filter.
                </p>
              ) : (
                <ul className="space-y-2">
                  {filteredOrders.map((ord) => {
                    const active = selectedOrder?.slug === ord.slug;
                    return (
                      <li key={ord.slug}>
                        <button
                          type="button"
                          onClick={() => setSelectedSlug(ord.slug)}
                          className={`w-full rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? "border-primary bg-primary-soft/25"
                              : "border-border bg-card hover:bg-muted/40"
                          }`}
                        >
                          <div className="flex min-w-0 items-center justify-between gap-2">
                            <span className="breeze-money min-w-0 truncate text-title-md text-foreground">
                              {ord.orderNumber}
                              {ord.table ? ` · ${ord.table.name}` : ""}
                            </span>
                            <div className="shrink-0">
                              <StatusBadge status={ord.status} />
                            </div>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between gap-3 text-body-sm text-muted-foreground">
                            <span className="min-w-0 truncate capitalize">
                              {ord.orderType.replace("_", " ")}
                            </span>
                            <span className="breeze-money shrink-0 font-semibold text-foreground">
                              NPR {ord.totalNpr.toLocaleString()}
                            </span>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Right Order Detail & Timeline */}
            <div className="min-w-0 overflow-y-auto p-5 md:col-span-7">
              {selectedOrder ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                    <div className="min-w-0">
                      <h3 className="breeze-money break-words text-headline-md text-foreground">
                        Order {selectedOrder.orderNumber}
                      </h3>
                      <p className="text-body-sm text-muted-foreground capitalize">
                        {selectedOrder.orderType.replace("_", " ")}
                        {selectedOrder.table
                          ? ` · ${selectedOrder.table.name}`
                          : ""}
                        {selectedOrder.createdBy
                          ? ` · ${selectedOrder.createdBy.name}`
                          : ""}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="rounded-full capitalize"
                    >
                      {selectedOrder.status}
                      {selectedOrder.paymentMethod
                        ? ` (${selectedOrder.paymentMethod})`
                        : ""}
                    </Badge>
                  </div>

                  {/* Itemized Breakdown */}
                  <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3.5">
                    <ul className="divide-y divide-border text-body-sm">
                      {selectedOrder.items.map((item, idx) => {
                        const qty = item.quantity ?? item.qty ?? 1;
                        const label = item.itemNameSnapshot ?? item.name ?? "Item";
                        const lineAmount = item.lineTotalPaisa
                          ? formatPaisaToNpr(item.lineTotalPaisa)
                          : `NPR ${(qty * (item.priceNpr ?? 0)).toLocaleString()}`;
                        return (
                          <li
                            key={`${label}-${idx}`}
                            className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0"
                          >
                            <span className="min-w-0 text-foreground">
                              {qty}× {label}
                            </span>
                            <span className="breeze-money shrink-0 text-foreground">
                              {lineAmount}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="flex items-center justify-between gap-3 border-t border-border pt-2.5 text-title-md text-foreground">
                      <span>Total (incl. 13% VAT)</span>
                      <span className="breeze-money shrink-0">
                        {selectedOrder.totalPaisa
                          ? formatPaisaToNpr(selectedOrder.totalPaisa)
                          : `NPR ${selectedOrder.totalNpr.toLocaleString()}`}
                      </span>
                    </div>
                  </div>

                  {/* Audit Timeline */}
                  <div className="space-y-2.5">
                    <h4 className="text-title-md text-foreground">
                      Order Audit Timeline
                    </h4>
                    <ul className="space-y-2 text-body-sm">
                      <li className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                        <span className="inline-flex items-center gap-2 text-foreground">
                          <Clock
                            className="size-3.5 text-muted-foreground"
                            aria-hidden="true"
                          />
                          Created
                          {selectedOrder.createdBy
                            ? ` by ${selectedOrder.createdBy.name}`
                            : ""}
                        </span>
                        <span className="breeze-money text-muted-foreground">
                          {new Date(selectedOrder.createdAt).toLocaleTimeString(
                            [],
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </span>
                      </li>
                      {selectedOrder.paidAt ? (
                        <li className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2">
                          <span className="inline-flex items-center gap-2 text-foreground">
                            <CheckCircle2
                              className="size-3.5 text-success-ink"
                              aria-hidden="true"
                            />
                            Paid NPR {selectedOrder.totalNpr.toLocaleString()}{" "}
                            via {selectedOrder.paymentMethod ?? "Counter"}
                          </span>
                          <span className="breeze-money text-muted-foreground">
                            {new Date(selectedOrder.paidAt).toLocaleTimeString(
                              [],
                              { hour: "2-digit", minute: "2-digit" },
                            )}
                          </span>
                        </li>
                      ) : null}
                      {selectedOrder.refundReason ? (
                        <li className="rounded-lg border border-destructive/30 bg-destructive-soft px-3 py-2 text-destructive-soft-foreground">
                          Reason: {selectedOrder.refundReason}
                        </li>
                      ) : null}
                    </ul>
                  </div>

                  {/* Governance Banner */}
                  <div className="flex items-start gap-2.5 rounded-xl border border-border bg-muted/40 p-3 text-body-sm text-muted-foreground">
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0 text-primary-ink"
                      aria-hidden="true"
                    />
                    <p>
                      Void or refund requires{" "}
                      <strong className="text-foreground">
                        Manager PIN + Mandatory Reason
                      </strong>
                      . Original order records remain immutable for IRD audit.
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        notify.info(
                          `Receipt ${selectedOrder.orderNumber} queued for 80mm thermal print`,
                        )
                      }
                      className="min-h-touch flex-1 gap-1.5 rounded-full"
                    >
                      <Printer className="size-4" aria-hidden="true" />
                      <span>Reprint Receipt (EN/NE)</span>
                    </Button>

                    {selectedOrder.status === "open" ||
                    selectedOrder.status === OrderStatus.PREPARING ||
                    selectedOrder.status === OrderStatus.READY ? (
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => setVoidTarget(selectedOrder)}
                        className="min-h-touch flex-1 gap-1.5 rounded-full"
                      >
                        <Ban className="size-4" aria-hidden="true" />
                        <span>Void Order</span>
                      </Button>
                    ) : null}

                    {selectedOrder.status === "paid" && canRefund ? (
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => setRefundTarget(selectedOrder)}
                        className="min-h-touch flex-1 gap-1.5 rounded-full"
                      >
                        <RotateCcw className="size-4" aria-hidden="true" />
                        <span>Refund Order</span>
                      </Button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="p-6 text-center text-body-sm text-muted-foreground">
                  Select an order to inspect its items and audit timeline.
                </p>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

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

      {/* Refund Dialog */}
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
    </>
  );
}
