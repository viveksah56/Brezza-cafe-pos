import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, RefreshCw, ShieldAlert, XCircle } from "lucide-react";
import { PaymentGatewayLogo } from "@/components/shared/payments/payment-gateway-logo";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/lib/api/api-error";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import { PaymentIntentStatus } from "@/lib/enums/domain.enum";
import {
  cancelPaymentIntent,
  verifyPaymentIntent,
  type PendingPaymentIntentItem,
} from "../api/payments.api";
import {
  formatProviderDisplay,
  PaymentStatusBadge,
} from "./payment-status-badge";

interface PaymentRecoveryPanelProps {
  intents: PendingPaymentIntentItem[];
  isLoading: boolean;
}

export function PaymentRecoveryPanel({
  intents,
  isLoading,
}: PaymentRecoveryPanelProps) {
  const queryClient = useQueryClient();

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["payment-pending-intents"] });
    void queryClient.invalidateQueries({ queryKey: ["payment-transactions"] });
    void queryClient.invalidateQueries({ queryKey: ["payment-workspace-summary"] });
  };

  const verifyMutation = useMutation({
    mutationFn: (intentId: string) => verifyPaymentIntent(intentId),
    onSuccess: (res) => {
      if (res.intent.status === PaymentIntentStatus.SUCCEEDED) {
        notify.success("Payment authoritatively verified and settled");
      } else {
        notify.info(`Verified status: ${res.intent.status}`);
      }
      invalidate();
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Verification check failed"),
  });

  const cancelMutation = useMutation({
    mutationFn: (intentId: string) => cancelPaymentIntent(intentId),
    onSuccess: () => {
      notify.success("Unresolved intent cancelled safely");
      invalidate();
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Cancellation blocked"),
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="h-24 animate-pulse rounded-xl border border-border bg-muted/40"
          />
        ))}
      </div>
    );
  }

  if (intents.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center">
        <p className="text-sm font-medium text-foreground">
          No pending or uncertain payment intents
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          All checkout attempts for this scope are settled or cleanly resolved.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div
        role="alert"
        className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning-soft p-4 text-sm text-warning-ink"
      >
        <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning-ink" aria-hidden="true" />
        <div>
          <p className="font-semibold">
            Payment status uncertain. Do not pay again.
          </p>
          <p className="mt-0.5 text-xs opacity-90">
            Verify pending or unknown provider attempts authoritatively before accepting a replacement payment. Fallback is enabled only after the payment engine confirms an attempt has failed or expired.
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {intents.map((intent) => (
          <div
            key={intent.intentId}
            className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <PaymentGatewayLogo provider={intent.provider} size="sm" />
                <span className="font-mono text-sm font-semibold text-foreground">
                  {intent.orderNumber}
                </span>
                <span className="text-xs text-muted-foreground">
                  · {intent.billNumber} · {intent.outletName}
                </span>
                <PaymentStatusBadge status={intent.status} />
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span>
                  {formatProviderDisplay(intent.provider)} ({intent.environment})
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatPaisaToNpr(intent.requestedPaisa)}
                </span>
                {intent.externalRef ? (
                  <span className="font-mono">Ref: {intent.externalRef}</span>
                ) : null}
                <span>
                  Updated {new Date(intent.updatedAt).toLocaleString("en-NP")}
                </span>
              </div>
              {intent.uncertainStatus ? (
                <p className="flex items-center gap-1.5 text-xs font-medium text-warning-ink">
                  <ShieldAlert className="size-3.5 shrink-0" aria-hidden="true" />
                  Payment status uncertain. Do not pay again — run authoritative verification.
                </p>
              ) : intent.failureReason ? (
                <p className="text-xs text-destructive-ink">
                  Failure: {intent.failureReason} — Safe to collect via fallback method.
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {intent.uncertainStatus ? (
                <Button
                  type="button"
                  size="sm"
                  disabled={verifyMutation.isPending}
                  onClick={() => verifyMutation.mutate(intent.intentId)}
                  className="gap-1.5"
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Verify Status
                </Button>
              ) : null}
              {intent.status === PaymentIntentStatus.CREATED || intent.status === PaymentIntentStatus.PENDING ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={cancelMutation.isPending}
                  onClick={() => cancelMutation.mutate(intent.intentId)}
                  className="gap-1.5"
                >
                  <XCircle className="size-4" aria-hidden="true" />
                  Cancel
                </Button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
