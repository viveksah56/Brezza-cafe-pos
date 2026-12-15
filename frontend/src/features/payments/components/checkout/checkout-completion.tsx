import { CheckCircle2, ExternalLink, Printer, Receipt } from "lucide-react";
import { Link } from "react-router-dom";
import { PaymentGatewayLogo } from "@/components/shared/payments/payment-gateway-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import type { OrderCheckoutSummary } from "../../api/payments.api";
import { formatProviderDisplay } from "../payment-status-badge";

interface CheckoutCompletionProps {
  orderId: string;
  orderNumber: string;
  tenantName?: string;
  summary: OrderCheckoutSummary | undefined;
  lastChangePaisa?: string;
  onClose: () => void;
}

export function CheckoutCompletion({
  orderId,
  orderNumber,
  tenantName = "Brezza Café",
  summary,
  lastChangePaisa = "0",
  onClose,
}: CheckoutCompletionProps) {
  const items = summary?.items ?? [];
  const payments = summary?.payments ?? [];
  const totalPaisa = summary?.totalPaisa ?? "0";
  const subtotalPaisa = summary?.subtotalPaisa ?? totalPaisa;
  const discountPaisa = summary?.discountPaisa ?? "0";
  const serviceChargePaisa = summary?.serviceChargePaisa ?? "0";
  const vatPaisa = summary?.vatPaisa ?? "0";
  const settledAt =
    payments[payments.length - 1]?.settledAt ?? new Date().toISOString();

  const totalTenderedPaisa = payments
    .reduce((acc, p) => acc + BigInt(p.tenderedPaisa || "0"), 0n)
    .toString();
  const totalChangePaisa =
    BigInt(lastChangePaisa) > 0n
      ? lastChangePaisa
      : payments
          .reduce((acc, p) => acc + BigInt(p.changePaisa || "0"), 0n)
          .toString();

  const handlePrint = () => {
    try {
      window.print();
    } catch {
      notify.error(
        "Browser print dialog could not be opened — payment remains safely settled.",
      );
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Scrollable Full-Page Receipt Body */}
      <div className="flex-1 overflow-y-auto bg-muted/30 px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-lg space-y-5">
          {/* Settled Status Banner */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-success/30 bg-success-soft px-4 py-3.5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-success/15 text-success-ink">
              <CheckCircle2 className="size-6" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-success-ink">
                Payment Confirmed · {orderNumber}
              </p>
              <p className="text-xs text-success-ink/90">
                Total settled{" "}
                <strong className="tabular-nums text-success-ink">
                  {formatPaisaToNpr(totalPaisa)}
                </strong>
                {BigInt(totalChangePaisa) > 0n ? (
                  <>
                    {" "}
                    · Change due:{" "}
                    <strong className="tabular-nums text-success-ink">
                      {formatPaisaToNpr(totalChangePaisa)}
                    </strong>
                  </>
                ) : null}
              </p>
            </div>
            <Badge
              variant="outline"
              className="shrink-0 rounded-full border-success/40 bg-background text-success-ink"
            >
              Paid
            </Badge>
          </div>

          {/* Authentic Full-Height Café Receipt Card */}
          <article
            aria-label={`Receipt for ${orderNumber}`}
            className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs"
          >
            {/* Receipt Header */}
            <div className="border-b border-dashed border-border px-6 py-5 text-center">
              <div className="mx-auto mb-2 flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary-ink">
                <Receipt className="size-4" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold tracking-tight text-foreground">
                {tenantName}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Official Customer Receipt · Authoritative POS Settlement
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="font-mono font-semibold text-foreground">
                  {orderNumber}
                </span>
                {summary?.orderType ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">
                      {summary.orderType.replace(/_/g, " ")}
                    </span>
                  </>
                ) : null}
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {new Date(settledAt).toLocaleString("en-NP")}
                </span>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="border-b border-dashed border-border px-6 py-4">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <span>Item</span>
                <span>Amount</span>
              </div>
              {items.length === 0 ? (
                <p className="py-2 text-xs text-muted-foreground">
                  Settled order items recorded on {orderNumber}.
                </p>
              ) : (
                <ul className="space-y-2.5">
                  {items.map((item, idx) => {
                    const qty = item.quantity ?? item.qty ?? 1;
                    const name =
                      item.itemNameSnapshot ?? item.name ?? "Menu Item";
                    const lineTotal = item.lineTotalPaisa
                      ? formatPaisaToNpr(item.lineTotalPaisa)
                      : item.priceNpr != null
                        ? `NPR ${(item.priceNpr * qty).toLocaleString()}`
                        : "";
                    return (
                      <li
                        key={`${name}-${idx}`}
                        className="flex items-start justify-between gap-3 text-sm"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-foreground">
                            <span className="mr-1.5 font-mono text-xs text-muted-foreground">
                              {qty}×
                            </span>
                            {name}
                            {item.variantNameSnapshot ? (
                              <span className="ml-1 text-xs text-muted-foreground">
                                ({item.variantNameSnapshot})
                              </span>
                            ) : null}
                          </p>
                          {item.modifiers && item.modifiers.length > 0 ? (
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              +{" "}
                              {item.modifiers
                                .map((m) =>
                                  typeof m === "string" ? m : m.titleSnapshot,
                                )
                                .join(", ")}
                            </p>
                          ) : null}
                        </div>
                        <span className="shrink-0 font-medium tabular-nums text-foreground">
                          {lineTotal}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* Totals Breakdown */}
            <dl className="space-y-1.5 border-b border-dashed border-border px-6 py-4 text-sm">
              <div className="flex items-center justify-between text-muted-foreground">
                <dt>Subtotal</dt>
                <dd className="tabular-nums">
                  {formatPaisaToNpr(subtotalPaisa)}
                </dd>
              </div>
              {BigInt(discountPaisa) > 0n ? (
                <div className="flex items-center justify-between text-primary-ink">
                  <dt>
                    Discount
                    {summary?.discountPercent
                      ? ` (${summary.discountPercent}%)`
                      : ""}
                  </dt>
                  <dd className="tabular-nums">
                    -{formatPaisaToNpr(discountPaisa)}
                  </dd>
                </div>
              ) : null}
              {BigInt(serviceChargePaisa) > 0n ? (
                <div className="flex items-center justify-between text-muted-foreground">
                  <dt>Service Charge</dt>
                  <dd className="tabular-nums">
                    {formatPaisaToNpr(serviceChargePaisa)}
                  </dd>
                </div>
              ) : null}
              {BigInt(vatPaisa) > 0n ? (
                <div className="flex items-center justify-between text-muted-foreground">
                  <dt>VAT</dt>
                  <dd className="tabular-nums">{formatPaisaToNpr(vatPaisa)}</dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between border-t border-border pt-2.5 text-base font-bold text-foreground">
                <dt>Grand Total</dt>
                <dd className="tabular-nums">{formatPaisaToNpr(totalPaisa)}</dd>
              </div>
            </dl>

            {/* Payment Allocations & Cash Tender/Change */}
            <div className="space-y-2.5 border-b border-dashed border-border px-6 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Payment Allocations ({payments.length})
              </p>
              <ul className="space-y-2">
                {payments.map((p) => (
                  <li
                    key={p.paymentId}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <PaymentGatewayLogo provider={p.provider} size="sm" />
                      <div className="min-w-0">
                        <p className="font-medium text-foreground">
                          {formatProviderDisplay(p.provider)}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          Ref: {p.merchantRef}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-foreground">
                      {formatPaisaToNpr(p.amountPaisa)}
                    </span>
                  </li>
                ))}
              </ul>

              {BigInt(totalTenderedPaisa) > 0n ? (
                <div className="mt-2 space-y-1 rounded-xl bg-muted/40 px-3.5 py-2.5 text-xs">
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Cash Tendered</span>
                    <span className="font-medium tabular-nums text-foreground">
                      {formatPaisaToNpr(totalTenderedPaisa)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-success-ink">
                    <span className="font-medium">Change Returned</span>
                    <span className="font-bold tabular-nums">
                      {formatPaisaToNpr(totalChangePaisa)}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Receipt Footer Note */}
            <div className="px-6 py-4 text-center text-xs text-muted-foreground">
              <p className="font-medium text-foreground">
                Thank you for visiting {tenantName}
              </p>
              <p className="mt-1">
                A printing failure never reverses or repeats a confirmed
                payment. Reprints are available anytime from Order Details.
              </p>
            </div>
          </article>
        </div>
      </div>

      {/* Persistent Sticky Sheet Footer */}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-border bg-background px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
        <Link
          to={`/pos/orders/${orderId}`}
          onClick={onClose}
          className={buttonVariants({
            variant: "outline",
            className: "min-h-11 gap-1.5",
          })}
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          Open Order Details
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 gap-1.5"
            onClick={handlePrint}
          >
            <Printer className="size-4" aria-hidden="true" />
            Print Receipt
          </Button>
          <Button type="button" className="min-h-11 px-6 font-semibold" onClick={onClose}>
            Done
          </Button>
        </div>
      </footer>
    </div>
  );
}
