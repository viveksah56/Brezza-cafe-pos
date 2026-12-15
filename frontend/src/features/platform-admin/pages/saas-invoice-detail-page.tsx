import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  FileSpreadsheet,
  FileText,
  Printer,
  Receipt,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { ErrorState } from "@/components/shared/saas/error-state";
import { LoadingState } from "@/components/shared/saas/loading-state";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context";
import { notify } from "@/lib/notifications/notification";
import {
  downloadPlatformInvoiceExcel,
  downloadPlatformInvoicePdf,
  fetchPlatformBillingInvoiceDetail,
  formatPaisaAsNpr,
  verifyPlatformInvoicePayment,
} from "../api/platform-saas.api";
import { formatTimestamp } from "../utils/device-formatters";

export function SaasInvoiceDetailPage() {
  const { invoiceId = "" } = useParams<{ invoiceId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const detailQuery = useQuery({
    queryKey: ["platform-billing-invoice-detail", invoiceId],
    queryFn: ({ signal }) => fetchPlatformBillingInvoiceDetail(invoiceId, signal),
    enabled: isAuthenticated && Boolean(invoiceId),
  });

  const [verifyOpen, setVerifyOpen] = useState(false);
  const [payMethod, setPayMethod] = useState<
    "bank_transfer" | "cash" | "fonepay" | "khalti" | "esewa"
  >("bank_transfer");
  const [payAmountNpr, setPayAmountNpr] = useState("");
  const [payRef, setPayRef] = useState("");
  const [payNotes, setPayNotes] = useState("");
  const [downloading, setDownloading] = useState<"pdf" | "xlsx" | null>(null);

  const verifyMutation = useMutation({
    mutationFn: () => {
      const paisa = Math.round(Number(payAmountNpr) * 100);
      return verifyPlatformInvoicePayment(invoiceId, {
        method: payMethod,
        amountPaisa: String(paisa),
        referenceNo: payRef.trim(),
        idempotencyKey: `plat-inv-${invoiceId}-${Date.now()}`,
        notes: payNotes.trim() || undefined,
      });
    },
    onSuccess: () => {
      notify.success("Invoice payment verified and receipt recorded");
      setVerifyOpen(false);
      queryClient.invalidateQueries({
        queryKey: ["platform-billing-invoice-detail", invoiceId],
      });
      queryClient.invalidateQueries({ queryKey: ["platform-billing-invoices"] });
      queryClient.invalidateQueries({
        queryKey: ["platform-subscription-analytics"],
      });
    },
    onError: (err) => {
      notify.error(err.message || "Failed to verify invoice payment");
    },
  });

  const detail = detailQuery.data;
  const balancePaisa = detail
    ? (BigInt(detail.totalPaisa) - BigInt(detail.paidPaisa)).toString()
    : "0";
  const hasBalance = detail
    ? BigInt(balancePaisa) > 0n && detail.status !== "void"
    : false;

  const handleDownload = async (format: "pdf" | "xlsx") => {
    if (!detail) return;
    setDownloading(format);
    try {
      if (format === "pdf") {
        await downloadPlatformInvoicePdf(detail.invoiceId, detail.invoiceNumber);
        notify.success(`Downloaded ${detail.invoiceNumber}-receipt.pdf`);
      } else {
        await downloadPlatformInvoiceExcel(detail.invoiceId, detail.invoiceNumber);
        notify.success(`Downloaded ${detail.invoiceNumber}-report.xlsx`);
      }
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : `Failed to export ${format.toUpperCase()}`,
      );
    } finally {
      setDownloading(null);
    }
  };

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Revenue & Plans"
    >
      <div className="mx-auto max-w-5xl space-y-5">
        {/* Top Navigation & Export Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            to="/admin/billing"
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-body-sm font-medium text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span>Back to SaaS billing</span>
          </Link>

          {detail ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDownload("pdf")}
                disabled={downloading !== null}
                className="min-h-11 gap-2"
              >
                <FileText className="size-4" aria-hidden="true" />
                <span>
                  {downloading === "pdf" ? "Generating PDF…" : "PDF receipt"}
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDownload("xlsx")}
                disabled={downloading !== null}
                className="min-h-11 gap-2"
              >
                <FileSpreadsheet className="size-4" aria-hidden="true" />
                <span>
                  {downloading === "xlsx"
                    ? "Generating Excel…"
                    : "Excel report"}
                </span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
                className="min-h-11 gap-2"
              >
                <Printer className="size-4" aria-hidden="true" />
                <span>Print</span>
              </Button>
              {hasBalance ? (
                <Button
                  type="button"
                  onClick={() => {
                    setPayAmountNpr(
                      String(Math.max(0, Number(balancePaisa) / 100)),
                    );
                    setPayRef(`REF-${Date.now()}`);
                    setPayNotes("");
                    setVerifyOpen(true);
                  }}
                  className="min-h-11 gap-2"
                >
                  <Receipt className="size-4" aria-hidden="true" />
                  <span>Verify payment</span>
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        {detailQuery.isLoading ? (
          <LoadingState label="Loading invoice and payment receipt…" rows={6} />
        ) : detailQuery.error || !detail ? (
          <ErrorState
            title="Failed to load invoice details"
            error={detailQuery.error ?? new Error("Invoice not found")}
            onRetry={() => detailQuery.refetch()}
          />
        ) : (
          /* Unified Financial Invoice & Receipt Sheet */
          <article className="overflow-hidden rounded-2xl border border-border bg-card print:border-0">
            {/* Document Header Band */}
            <header className="flex flex-col justify-between gap-6 border-b border-border bg-muted/25 px-6 py-6 sm:flex-row sm:items-start">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-mono text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {detail.invoiceNumber}
                  </h1>
                  <StatusBadge status={detail.status} />
                </div>
                <p className="text-body-sm text-muted-foreground">
                  SaaS subscription invoice and payment receipt
                </p>
              </div>

              <div className="sm:text-right">
                <p className="text-label-sm text-muted-foreground">
                  {BigInt(balancePaisa) === 0n ? "Total settled" : "Balance due"}
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {BigInt(balancePaisa) === 0n
                    ? formatPaisaAsNpr(detail.paidPaisa)
                    : formatPaisaAsNpr(balancePaisa)}
                </p>
                <p className="mt-1 text-body-sm text-muted-foreground tabular-nums">
                  {detail.paidAt
                    ? `Paid ${formatTimestamp(detail.paidAt)}`
                    : `Due ${formatTimestamp(detail.dueAt)}`}
                </p>
              </div>
            </header>

            {/* Billed To & Subscription Metadata */}
            <section className="grid grid-cols-1 gap-6 border-b border-border px-6 py-5 md:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-label-sm text-muted-foreground">Billed to</p>
                <p className="text-title-md font-semibold text-foreground">
                  <Link
                    to={`/admin/cafes/${detail.tenantSlug}`}
                    className="hover:text-primary-ink hover:underline"
                  >
                    {detail.tenantName}
                  </Link>
                </p>
                <p className="font-mono text-body-sm text-muted-foreground">
                  {detail.tenantSlug}
                </p>
              </div>

              <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-body-sm">
                <div>
                  <dt className="text-label-sm text-muted-foreground">Plan</dt>
                  <dd className="mt-0.5 font-medium capitalize text-foreground">
                    {detail.planName} (v{detail.versionNumber},{" "}
                    {detail.billingCycle})
                  </dd>
                </div>
                <div>
                  <dt className="text-label-sm text-muted-foreground">
                    Billing period
                  </dt>
                  <dd className="mt-0.5 font-mono capitalize text-foreground">
                    {detail.periodKey} ({detail.kind.replace(/_/g, " ")})
                  </dd>
                </div>
                <div>
                  <dt className="text-label-sm text-muted-foreground">
                    Issued date
                  </dt>
                  <dd className="mt-0.5 whitespace-nowrap tabular-nums text-foreground">
                    {formatTimestamp(detail.issuedAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-label-sm text-muted-foreground">
                    Due date
                  </dt>
                  <dd className="mt-0.5 whitespace-nowrap tabular-nums text-foreground">
                    {formatTimestamp(detail.dueAt)}
                  </dd>
                </div>
              </dl>
            </section>

            {/* Line Items Table + Right-Aligned Financial Ledger */}
            <section className="border-b border-border">
              <div className="px-6 pt-5 pb-2">
                <h2 className="text-title-md font-semibold text-foreground">
                  Invoice breakdown
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-body-sm">
                  <thead className="border-b border-border bg-muted/30 text-label-sm text-muted-foreground">
                    <tr>
                      <th className="whitespace-nowrap px-6 py-3 font-medium">
                        Description
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 text-right font-medium">
                        Qty
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 text-right font-medium">
                        Unit price
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {detail.lines.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-6 py-5 text-center text-muted-foreground"
                        >
                          No line items recorded for this invoice.
                        </td>
                      </tr>
                    ) : (
                      detail.lines.map((line) => (
                        <tr key={line.lineId}>
                          <td className="px-6 py-3.5 text-foreground">
                            {line.description}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right tabular-nums text-muted-foreground">
                            {line.quantity}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right tabular-nums text-muted-foreground">
                            {formatPaisaAsNpr(line.unitPricePaisa)}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right font-medium tabular-nums text-foreground">
                            {line.isCredit ? "-" : ""}
                            {formatPaisaAsNpr(line.amountPaisa)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Right-Aligned Totals Ledger */}
              <div className="flex justify-end bg-muted/15 px-6 py-5">
                <dl className="w-full max-w-xs space-y-2 text-body-sm">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">Subtotal</dt>
                    <dd className="tabular-nums text-foreground">
                      {formatPaisaAsNpr(detail.subtotalPaisa)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">Credit</dt>
                    <dd className="tabular-nums text-foreground">
                      {formatPaisaAsNpr(detail.creditPaisa)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">Tax</dt>
                    <dd className="tabular-nums text-foreground">
                      {formatPaisaAsNpr(detail.taxPaisa)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-border pt-2 font-semibold text-foreground">
                    <dt>Total</dt>
                    <dd className="tabular-nums">
                      {formatPaisaAsNpr(detail.totalPaisa)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">Paid</dt>
                    <dd className="font-medium tabular-nums text-primary-ink">
                      {formatPaisaAsNpr(detail.paidPaisa)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-border pt-2 text-base font-semibold text-foreground">
                    <dt>Balance due</dt>
                    <dd className="tabular-nums">
                      {formatPaisaAsNpr(balancePaisa)}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>

            {/* Verified Payment Receipts Ledger */}
            <section>
              <div className="flex items-center gap-2 px-6 pt-5 pb-3">
                <CheckCircle2
                  className="size-4 text-primary-ink"
                  aria-hidden="true"
                />
                <h2 className="text-title-md font-semibold text-foreground">
                  Payment receipts ({detail.payments.length})
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-body-sm">
                  <thead className="border-y border-border bg-muted/30 text-label-sm text-muted-foreground">
                    <tr>
                      <th className="whitespace-nowrap px-6 py-3 font-medium">
                        Method
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 font-medium">
                        Reference #
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 font-medium">
                        Status
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 font-medium">
                        Verified / recorded
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 font-medium">
                        Notes
                      </th>
                      <th className="whitespace-nowrap px-6 py-3 text-right font-medium">
                        Amount
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {detail.payments.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="px-6 py-6 text-center text-muted-foreground"
                        >
                          No verified payment receipts recorded for this invoice
                          yet.
                        </td>
                      </tr>
                    ) : (
                      detail.payments.map((pay) => (
                        <tr key={pay.billingPaymentId}>
                          <td className="whitespace-nowrap px-6 py-3.5 font-medium capitalize text-foreground">
                            {pay.method.replace(/_/g, " ")}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 font-mono text-muted-foreground">
                            {pay.referenceNo ?? "—"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5">
                            <StatusBadge status={pay.status} />
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 tabular-nums text-muted-foreground">
                            {formatTimestamp(pay.verifiedAt ?? pay.createdAt)}
                          </td>
                          <td className="px-6 py-3.5 text-muted-foreground">
                            {pay.notes ?? "—"}
                          </td>
                          <td className="whitespace-nowrap px-6 py-3.5 text-right font-medium tabular-nums text-foreground">
                            {formatPaisaAsNpr(pay.amountPaisa)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </article>
        )}
      </div>

      <Dialog open={verifyOpen} onOpenChange={setVerifyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify SaaS invoice payment</DialogTitle>
            <DialogDescription>
              {detail
                ? `Record authoritative payment for ${detail.invoiceNumber} (${detail.tenantName}).`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyMutation.mutate();
            }}
            className="space-y-4"
          >
            <SelectField
              label="Payment method"
              value={payMethod}
              onValueChange={(v) =>
                setPayMethod(
                  v as "bank_transfer" | "cash" | "fonepay" | "khalti" | "esewa",
                )
              }
              options={[
                { value: "bank_transfer", label: "Bank Transfer" },
                { value: "fonepay", label: "Fonepay" },
                { value: "khalti", label: "Khalti" },
                { value: "esewa", label: "eSewa" },
                { value: "cash", label: "Cash" },
              ]}
            />
            <TextField
              label="Amount (NPR)"
              type="number"
              min="1"
              step="0.01"
              value={payAmountNpr}
              onChange={(e) => setPayAmountNpr(e.target.value)}
              required
            />
            <TextField
              label="Provider / bank reference"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              required
            />
            <TextField
              label="Verification notes (optional)"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setVerifyOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={verifyMutation.isPending}>
                {verifyMutation.isPending ? "Verifying..." : "Confirm payment"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}
