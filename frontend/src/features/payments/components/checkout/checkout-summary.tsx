import { ChevronDown, ChevronUp, Receipt, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { PaymentGatewayLogo } from "@/components/shared/payments/payment-gateway-logo";
import { Badge } from "@/components/ui/badge";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import type {
  OrderBillItem,
  OrderCheckoutSummary,
} from "../../api/payments.api";
import {
  formatProviderDisplay,
  PaymentStatusBadge,
} from "../payment-status-badge";

interface CheckoutSummaryProps {
  orderNumber: string;
  summary: OrderCheckoutSummary | undefined;
  activeBill: OrderBillItem | null;
}

export function CheckoutSummary({
  orderNumber,
  summary,
  activeBill,
}: CheckoutSummaryProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);

  const items = summary?.items ?? [];
  const payments = summary?.payments ?? [];
  const totalPaisa = summary?.totalPaisa ?? activeBill?.totalPaisa ?? "0";
  const subtotalPaisa = summary?.subtotalPaisa ?? totalPaisa;
  const discountPaisa = summary?.discountPaisa ?? "0";
  const serviceChargePaisa = summary?.serviceChargePaisa ?? "0";
  const vatPaisa = summary?.vatPaisa ?? "0";
  const reservedPaisa = summary?.reservedPaisa ?? "0";

  const confirmedPaidPaisa = payments
    .reduce((acc, p) => acc + BigInt(p.amountPaisa), 0n)
    .toString();
  const outstandingPaisa = activeBill?.remainingPaisa ?? totalPaisa;

  return (
    <aside
      aria-label="Authoritative order and bill summary"
      className="flex flex-col border-b border-border bg-muted/25 md:h-full md:border-r md:border-b-0"
    >
      {/* Mobile collapsible header */}
      <button
        type="button"
        onClick={() => setMobileExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left md:hidden"
        aria-expanded={mobileExpanded}
      >
        <div className="flex items-center gap-2">
          <Receipt className="size-4 text-primary-ink" aria-hidden="true" />
          <span className="text-sm font-semibold text-foreground">
            Order Summary · {orderNumber}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tabular-nums text-primary-ink">
            {formatPaisaToNpr(outstandingPaisa)}
          </span>
          {mobileExpanded ? (
            <ChevronUp className="size-4 text-muted-foreground" aria-hidden="true" />
          ) : (
            <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
      </button>

      {/* Summary body (always visible on md+, collapsible on mobile) */}
      <div
        className={`${mobileExpanded ? "flex" : "hidden"} flex-1 flex-col justify-between gap-4 overflow-y-auto px-4 pb-4 md:flex md:p-5`}
      >
        <div className="space-y-4">
          <div className="hidden items-center justify-between border-b border-border pb-3 md:flex">
            <div className="flex items-center gap-2">
              <Receipt className="size-4 text-primary-ink" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-foreground">
                Authoritative Bill Summary
              </h3>
            </div>
            {summary?.orderType ? (
              <Badge variant="outline" className="rounded-md text-[11px] capitalize">
                {summary.orderType.replace(/_/g, " ")}
              </Badge>
            ) : null}
          </div>

          {/* Line Items */}
          {items.length > 0 ? (
            <ul className="divide-y divide-border/70 rounded-xl border border-border bg-background">
              {items.map((item, idx) => {
                const qty = item.quantity ?? item.qty ?? 1;
                const name = item.itemNameSnapshot ?? item.name ?? "Menu Item";
                const lineTotal = item.lineTotalPaisa
                  ? formatPaisaToNpr(item.lineTotalPaisa)
                  : item.priceNpr != null
                    ? `NPR ${(item.priceNpr * qty).toLocaleString()}`
                    : "";
                return (
                  <li
                    key={`${name}-${idx}`}
                    className="flex items-start justify-between gap-2 px-3 py-2.5 text-sm"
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
                            .map((m) => (typeof m === "string" ? m : m.titleSnapshot))
                            .join(", ")}
                        </p>
                      ) : null}
                    </div>
                    {lineTotal ? (
                      <span className="shrink-0 font-medium tabular-nums text-foreground">
                        {lineTotal}
                      </span>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}

          {/* Authoritative Breakdown */}
          <dl className="space-y-1.5 rounded-xl border border-border bg-background p-3.5 text-sm">
            <div className="flex items-center justify-between text-muted-foreground">
              <dt>Subtotal</dt>
              <dd className="tabular-nums">{formatPaisaToNpr(subtotalPaisa)}</dd>
            </div>
            {BigInt(discountPaisa) > 0n ? (
              <div className="flex items-center justify-between text-primary-ink">
                <dt>
                  Discount
                  {summary?.discountPercent ? ` (${summary.discountPercent}%)` : ""}
                </dt>
                <dd className="tabular-nums">-{formatPaisaToNpr(discountPaisa)}</dd>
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
            <div className="flex items-center justify-between border-t border-border pt-2 font-semibold text-foreground">
              <dt>Order Total</dt>
              <dd className="tabular-nums">{formatPaisaToNpr(totalPaisa)}</dd>
            </div>
            <div className="flex items-center justify-between text-success-ink">
              <dt>Confirmed Collections</dt>
              <dd className="font-medium tabular-nums">
                {formatPaisaToNpr(confirmedPaidPaisa)}
              </dd>
            </div>
            {BigInt(reservedPaisa) > 0n ? (
              <div className="flex items-center justify-between text-warning-ink">
                <dt>Pending Reservations</dt>
                <dd className="font-medium tabular-nums">
                  {formatPaisaToNpr(reservedPaisa)}
                </dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t border-border pt-2 text-base font-bold text-primary-ink">
              <dt>
                {activeBill ? `Due (${activeBill.billNumber})` : "Outstanding"}
              </dt>
              <dd className="tabular-nums">{formatPaisaToNpr(outstandingPaisa)}</dd>
            </div>
          </dl>

          {/* Confirmed Allocations List */}
          {payments.length > 0 ? (
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <ShieldCheck className="size-3.5 text-success-ink" aria-hidden="true" />
                Confirmed Allocations ({payments.length})
              </p>
              <ul className="divide-y divide-border rounded-xl border border-border bg-background">
                {payments.map((p) => (
                  <li
                    key={p.paymentId}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <PaymentGatewayLogo provider={p.provider} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-foreground">
                          {formatProviderDisplay(p.provider)}
                        </p>
                        <PaymentStatusBadge status={p.evidenceType} className="mt-0.5 px-1.5 py-0 text-[10px]" />
                      </div>
                    </div>
                    <span className="shrink-0 font-semibold tabular-nums text-foreground">
                      {formatPaisaToNpr(p.amountPaisa)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}
