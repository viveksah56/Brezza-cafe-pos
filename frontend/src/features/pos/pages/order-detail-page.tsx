import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Receipt } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { DocumentActions } from "@/components/shared/documents/document-actions";
import { ErrorState } from "@/components/shared/saas/error-state";
import { LoadingState } from "@/components/shared/saas/loading-state";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { useAuth } from "@/context";
import { downloadOrderReceiptPdf } from "@/features/reports/api/reports.api";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import { fetchPosOrderDetail } from "../api/pos.api";

export function OrderDetailPage() {
  const { orderId = "" } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, authChecked, user } = useAuth();
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const orderQuery = useQuery({
    queryKey: ["pos-order-detail", orderId],
    queryFn: ({ signal }) => fetchPosOrderDetail(orderId, signal),
    enabled: isAuthenticated && Boolean(orderId),
  });

  const order = orderQuery.data;
  const items = order?.items ?? [];

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="POS Counter"
    >
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            to="/pos/terminal"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-body-sm font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to POS terminal</span>
          </Link>

          {order ? (
            <DocumentActions
              canDownloadPdf
              canPrint
              isLoading={downloading}
              pdfLabel={downloading ? "Generating PDF…" : "80mm Receipt PDF"}
              onDownloadPdf={async () => {
                setDownloading(true);
                try {
                  await downloadOrderReceiptPdf(
                    order.orderId ?? order.slug,
                    "80mm",
                  );
                  notify.success(`Downloaded ${order.orderNumber} receipt PDF`);
                } catch (err) {
                  notify.error(
                    err instanceof Error
                      ? err.message
                      : "Failed to download receipt PDF",
                  );
                } finally {
                  setDownloading(false);
                }
              }}
              onPrint={() => window.print()}
            />
          ) : null}
        </div>

        {orderQuery.isLoading ? (
          <LoadingState label="Loading order details…" rows={6} />
        ) : orderQuery.error || !order ? (
          <ErrorState
            title="Failed to load order details"
            error={orderQuery.error ?? new Error("Order not found")}
            onRetry={() => orderQuery.refetch()}
          />
        ) : (
          <article className="overflow-hidden rounded-2xl border border-border bg-card print:border-0">
            <header className="flex flex-col justify-between gap-4 border-b border-border bg-muted/25 px-6 py-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-mono text-2xl font-bold text-foreground">
                    {order.orderNumber}
                  </h1>
                  <StatusBadge status={order.status} />
                </div>
                <p className="text-body-sm capitalize text-muted-foreground">
                  {order.orderType.replace(/_/g, " ")} order
                  {order.paymentMethod
                    ? ` · Paid via ${order.paymentMethod}`
                    : ""}
                </p>
              </div>
              <div className="sm:text-right">
                <p className="text-label-sm text-muted-foreground">Order total</p>
                <p className="text-2xl font-bold tabular-nums text-foreground">
                  {order.totalPaisa
                    ? formatPaisaToNpr(order.totalPaisa)
                    : `NPR ${order.totalNpr.toLocaleString()}`}
                </p>
              </div>
            </header>

            <section className="overflow-x-auto border-b border-border">
              <div className="flex items-center gap-2 px-6 pt-5 pb-3">
                <Receipt className="size-4 text-primary-ink" aria-hidden="true" />
                <h2 className="text-title-md font-semibold text-foreground">
                  Order items ({items.length})
                </h2>
              </div>
              <table className="w-full border-collapse text-left text-body-sm">
                <thead className="border-y border-border bg-muted/30 text-label-sm text-muted-foreground">
                  <tr>
                    <th className="whitespace-nowrap px-6 py-3 font-medium">
                      Item
                    </th>
                    <th className="whitespace-nowrap px-6 py-3 text-right font-medium">
                      Qty
                    </th>
                    <th className="whitespace-nowrap px-6 py-3 text-right font-medium">
                      Unit price
                    </th>
                    <th className="whitespace-nowrap px-6 py-3 text-right font-medium">
                      Line total
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-6 py-5 text-center text-muted-foreground"
                      >
                        No line items recorded on this order.
                      </td>
                    </tr>
                  ) : (
                    items.map((item, idx) => {
                      const itemTitle =
                        item.itemNameSnapshot ?? item.name ?? "Menu item";
                      const qty = item.quantity ?? item.qty ?? 1;
                      const unitPrice = item.unitPricePaisa
                        ? formatPaisaToNpr(item.unitPricePaisa)
                        : item.priceNpr !== undefined
                          ? `NPR ${item.priceNpr.toLocaleString()}`
                          : "—";
                      const lineTotal = item.lineTotalPaisa
                        ? formatPaisaToNpr(item.lineTotalPaisa)
                        : item.priceNpr !== undefined
                          ? `NPR ${(item.priceNpr * qty).toLocaleString()}`
                          : "—";
                      return (
                        <tr key={item.orderItemId ?? `${itemTitle}-${idx}`}>
                          <td className="px-6 py-3.5 text-foreground">
                            <p className="font-medium">{itemTitle}</p>
                            {item.variantNameSnapshot ? (
                              <p className="text-xs text-muted-foreground">
                                {item.variantNameSnapshot}
                              </p>
                            ) : null}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right tabular-nums text-muted-foreground">
                            {qty}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right tabular-nums text-muted-foreground">
                            {unitPrice}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right font-medium tabular-nums text-foreground">
                            {lineTotal}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </section>

            <section className="flex justify-end bg-muted/15 px-6 py-5">
              <dl className="w-full max-w-xs space-y-2 text-body-sm">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Subtotal</dt>
                  <dd className="tabular-nums text-foreground">
                    {formatPaisaToNpr(order.subtotalPaisa ?? "0")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Discount</dt>
                  <dd className="tabular-nums text-foreground">
                    {formatPaisaToNpr(order.discountPaisa ?? "0")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">VAT / Tax</dt>
                  <dd className="tabular-nums text-foreground">
                    {formatPaisaToNpr(order.vatPaisa ?? "0")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-border pt-2 text-base font-semibold text-foreground">
                  <dt>Total</dt>
                  <dd className="tabular-nums">
                    {order.totalPaisa
                      ? formatPaisaToNpr(order.totalPaisa)
                      : `NPR ${order.totalNpr.toLocaleString()}`}
                  </dd>
                </div>
              </dl>
            </section>
          </article>
        )}
      </div>
    </AppSidebarLayout>
  );
}
