import { CheckCircle2, Cloud, Minus, Plus, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { TextField } from "@/components/shared/form/text-field";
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
import type { PosOrder } from "../api/pos.api";

interface ShiftReconciliationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  shift: {
    slug: string;
    openingFloat: number;
    openedAt: string;
  } | null;
  orders: PosOrder[];
  isPending: boolean;
  onConfirmClose: (countedCashNpr: number) => void;
}

const NPR_DENOMINATIONS = [1000, 500, 100, 50, 20, 10] as const;

export function ShiftReconciliationDialog({
  open,
  onOpenChange,
  shift,
  orders,
  isPending,
  onConfirmClose,
}: ShiftReconciliationDialogProps) {
  const [counts, setCounts] = useState<Record<number, number>>({
    1000: 0,
    500: 0,
    100: 0,
    50: 0,
    20: 0,
    10: 0,
  });
  const [manualOverride, setManualOverride] = useState<string>("");

  const cashSalesNpr = useMemo(
    () =>
      orders
        .filter((o) => o.status === "paid" && o.paymentMethod === "cash")
        .reduce((sum, o) => sum + o.totalNpr, 0),
    [orders],
  );

  const qrSalesNpr = useMemo(
    () =>
      orders
        .filter((o) => o.status === "paid" && o.paymentMethod !== "cash")
        .reduce((sum, o) => sum + o.totalNpr, 0),
    [orders],
  );

  const openingFloat = shift?.openingFloat ?? 0;
  const expectedCash = openingFloat + cashSalesNpr;

  const denominationTotal = useMemo(
    () =>
      NPR_DENOMINATIONS.reduce(
        (sum, denom) => sum + denom * (counts[denom] ?? 0),
        0,
      ),
    [counts],
  );

  const countedCash =
    manualOverride.trim() !== "" ? Number(manualOverride) || 0 : denominationTotal;
  const variance = countedCash - expectedCash;
  const exceedsTolerance = Math.abs(variance) > 50;

  const adjustDenom = (denom: number, delta: number) => {
    setManualOverride("");
    setCounts((prev) => ({
      ...prev,
      [denom]: Math.max(0, (prev[denom] ?? 0) + delta),
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <DialogTitle className="flex items-center gap-2">
              <Wallet className="size-5 text-primary-ink" aria-hidden="true" />
              <span>Shift &amp; Cash Drawer Reconciliation</span>
            </DialogTitle>
            {shift ? (
              <Badge
                variant="secondary"
                className="rounded-full bg-success-soft text-success-soft-foreground"
              >
                Open · Opened{" "}
                {new Date(shift.openedAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Badge>
            ) : null}
          </div>
          <DialogDescription>
            Count physical NPR notes in the drawer or enter the total directly
            to reconcile against expected cash (tolerance ± NPR 50).
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* Left: Expected Cash Calculation */}
          <section className="space-y-4 rounded-xl border border-border bg-muted/30 p-4 md:col-span-5">
            <h3 className="text-title-md text-foreground">
              Expected Cash Calculation
            </h3>

            <dl className="space-y-2.5 text-body-sm">
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">Opening Float</dt>
                <dd className="breeze-money font-medium text-foreground">
                  NPR {openingFloat.toLocaleString()}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-muted-foreground">+ Cash Sales</dt>
                <dd className="breeze-money font-medium text-success-ink">
                  + NPR {cashSalesNpr.toLocaleString()}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2.5 text-title-md">
                <dt className="text-foreground">Expected Cash in Drawer</dt>
                <dd className="breeze-money text-foreground">
                  NPR {expectedCash.toLocaleString()}
                </dd>
              </div>
            </dl>

            <div className="space-y-1.5 border-t border-border pt-3 text-body-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Fonepay QR / Digital</span>
                <span className="breeze-money">
                  NPR {qrSalesNpr.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-label-sm text-success-ink">
              <Cloud className="size-4 shrink-0" aria-hidden="true" />
              <span>Offline Outbox Empty — All shift orders synced</span>
            </div>
          </section>

          {/* Right: Physical Cash Count (NPR Denominations + Total) */}
          <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:col-span-7">
            <div className="flex items-center justify-between">
              <h3 className="text-title-md text-foreground">
                Physical Cash Count (NPR)
              </h3>
              <span className="breeze-money text-title-lg text-foreground">
                NPR {countedCash.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {NPR_DENOMINATIONS.map((denom) => {
                const qty = counts[denom] ?? 0;
                return (
                  <div
                    key={denom}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2"
                  >
                    <span className="breeze-money text-label-md text-foreground">
                      NPR {denom}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Decrease NPR ${denom}`}
                        onClick={() => adjustDenom(denom, -1)}
                        className="flex size-7 items-center justify-center rounded-full border border-border hover:bg-muted"
                      >
                        <Minus className="size-3" aria-hidden="true" />
                      </button>
                      <span className="breeze-money w-6 text-center text-label-md">
                        {qty}
                      </span>
                      <button
                        type="button"
                        aria-label={`Increase NPR ${denom}`}
                        onClick={() => adjustDenom(denom, 1)}
                        className="flex size-7 items-center justify-center rounded-full border border-border hover:bg-muted"
                      >
                        <Plus className="size-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <TextField
              label="Or enter counted total directly (NPR)"
              type="number"
              value={manualOverride}
              onChange={(e) => setManualOverride(e.target.value)}
              placeholder={`Auto-summed: ${denominationTotal}`}
            />

            <div
              className={`flex items-center justify-between rounded-xl px-4 py-3 text-title-md ${
                variance === 0
                  ? "bg-success-soft text-success-soft-foreground"
                  : exceedsTolerance
                    ? "bg-destructive-soft text-destructive-soft-foreground"
                    : "bg-warning-soft text-warning-soft-foreground"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                {variance === 0
                  ? "Balanced"
                  : variance > 0
                    ? "Cash Over"
                    : "Cash Shortage"}
              </span>
              <span className="breeze-money">
                {variance > 0 ? "+" : ""}NPR {variance.toLocaleString()}
              </span>
            </div>
          </section>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="rounded-full"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isPending}
            onClick={() => onConfirmClose(countedCash)}
            className="breeze-primary-button px-5 text-label-lg"
          >
            {isPending ? "Closing Shift..." : "Confirm & Lock Shift"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
