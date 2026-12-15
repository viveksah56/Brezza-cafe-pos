import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RotateCcw, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { TextField } from "@/components/shared/form/text-field";
import { PaymentGatewayLogo } from "@/components/shared/payments/payment-gateway-logo";
import { AppSheet } from "@/components/shared/sheet/app-sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { ApiError } from "@/lib/api/api-error";
import { formatPaisaToNpr, parseNprInputToPaisaString } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import { requestRefund, type PaymentTransactionItem } from "../api/payments.api";
import {
  formatProviderDisplay,
  PaymentStatusBadge,
} from "./payment-status-badge";

interface PaymentDetailSheetProps {
  transaction: PaymentTransactionItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canRequestRefund?: boolean;
}

export function PaymentDetailSheet({
  transaction,
  open,
  onOpenChange,
  canRequestRefund = true,
}: PaymentDetailSheetProps) {
  const queryClient = useQueryClient();
  const [refundOpen, setRefundOpen] = useState(false);
  const [refundNpr, setRefundNpr] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [idemKey, setIdemKey] = useState(() => crypto.randomUUID());

  const refundMutation = useMutation({
    mutationFn: async () => {
      if (!transaction) throw new Error("No transaction selected");
      const amountPaisa = refundNpr.trim()
        ? parseNprInputToPaisaString(refundNpr)
        : transaction.refundablePaisa;
      return requestRefund(
        transaction.paymentId,
        { amountPaisa, reason: refundReason.trim() },
        idemKey,
      );
    },
    onSuccess: () => {
      setIdemKey(crypto.randomUUID());
      setRefundOpen(false);
      setRefundNpr("");
      setRefundReason("");
      notify.success("Refund requested — awaiting independent approval");
      void queryClient.invalidateQueries({ queryKey: ["payment-transactions"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-workspace-summary"] });
      void queryClient.invalidateQueries({ queryKey: ["payment-refunds"] });
      onOpenChange(false);
    },
    onError: (err) => {
      notify.error(err instanceof ApiError ? err.message : "Refund request failed");
    },
  });

  if (!transaction) return null;

  const hasRefundableBalance = BigInt(transaction.refundablePaisa) > 0n;

  return (
    <AppSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) setRefundOpen(false);
        onOpenChange(next);
      }}
      title={
        <span className="flex items-center gap-2.5">
          <PaymentGatewayLogo provider={transaction.provider} size="sm" />
          <span className="truncate font-mono text-lg">{transaction.merchantRef}</span>
        </span>
      }
      description={`${formatProviderDisplay(transaction.provider)} · ${transaction.outletName} · ${new Date(transaction.settledAt).toLocaleString("en-NP")}`}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/pos/orders/${transaction.orderId}`}
              className={buttonVariants({ variant: "outline" })}
            >
              Open Order {transaction.orderNumber}
            </Link>
            {canRequestRefund && hasRefundableBalance && !refundOpen ? (
              <Button
                type="button"
                variant="destructive"
                onClick={() => {
                  setRefundNpr(
                    (Number(transaction.refundablePaisa) / 100).toFixed(2),
                  );
                  setRefundOpen(true);
                }}
                className="gap-1.5"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Request Refund
              </Button>
            ) : null}
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Top Financial Summary */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Confirmed Amount</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
              {formatPaisaToNpr(transaction.amountPaisa)}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Refundable Balance</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
              {formatPaisaToNpr(transaction.refundablePaisa)}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-muted/30 p-3.5">
            <p className="text-xs text-muted-foreground">Verification Source</p>
            <div className="mt-1.5">
              <PaymentStatusBadge status={transaction.evidenceType} />
            </div>
          </div>
        </div>

        {/* Authoritative References */}
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShieldCheck className="size-4 text-primary-ink" aria-hidden="true" />
            Authoritative Payment Record
          </h3>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-muted-foreground">Order &amp; Bill</dt>
              <dd className="mt-0.5 font-mono font-medium text-foreground">
                {transaction.orderNumber} · {transaction.billNumber}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Environment &amp; Outlet</dt>
              <dd className="mt-0.5 capitalize text-foreground">
                {transaction.environment} · {transaction.outletName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Merchant Reference</dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-foreground">
                {transaction.merchantRef}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Provider Txn ID</dt>
              <dd className="mt-0.5 break-all font-mono text-xs text-foreground">
                {transaction.providerTxnId ?? "Local / Register Settlement"}
              </dd>
            </div>
            {BigInt(transaction.tenderedPaisa) > 0n ? (
              <>
                <div>
                  <dt className="text-xs text-muted-foreground">Cash Tendered</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                    {formatPaisaToNpr(transaction.tenderedPaisa)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Change Returned</dt>
                  <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                    {formatPaisaToNpr(transaction.changePaisa)}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>
        </section>

        {/* Inline Refund Request Form */}
        {refundOpen ? (
          <section className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Request Full or Partial Refund
              </h3>
              <p className="text-xs text-muted-foreground">
                Refund requests reserve the refundable balance and require independent approval before money moves.
              </p>
            </div>
            <TextField
              label="Refund Amount (NPR)"
              value={refundNpr}
              onChange={(e) => setRefundNpr(e.target.value)}
              helperText={`Maximum refundable: ${formatPaisaToNpr(transaction.refundablePaisa)}`}
            />
            <TextField
              label="Reason (required)"
              value={refundReason}
              onChange={(e) => setRefundReason(e.target.value)}
              placeholder="e.g. Customer returned untouched beverage"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRefundOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={refundMutation.isPending || refundReason.trim().length < 3}
                onClick={() => refundMutation.mutate()}
              >
                {refundMutation.isPending ? "Submitting..." : "Submit Refund Request"}
              </Button>
            </div>
          </section>
        ) : null}

        {/* Refund History */}
        <section className="rounded-xl border border-border bg-card p-4">
          <h3 className="mb-3 text-sm font-semibold text-foreground">
            Refund History ({transaction.refunds.length})
          </h3>
          {transaction.refunds.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No refund requests recorded against this payment.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {transaction.refunds.map((ref) => (
                <li
                  key={ref.refundId}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground">{ref.reason}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(ref.createdAt).toLocaleString("en-NP")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatPaisaToNpr(ref.amountPaisa)}
                    </span>
                    <PaymentStatusBadge status={ref.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppSheet>
  );
}
