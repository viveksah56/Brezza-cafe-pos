import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, ReceiptText } from "lucide-react";
import { useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  fetchCafePayments,
  recordCafePayment,
  updateCafeSubscription,
  type AdminCafeSummary,
  type PlanId,
  type SubscriptionPaymentMethod,
  type TenantStatus,
} from "../api/admin-cafes.api";
import {
  assignPlatformSubscription,
  fetchPlatformRegisteredFeatures,
  fetchPlatformSubscriptions,
  fetchPlatformTenantEntitlements,
  fetchPlatformVersionedPlans,
  grantPlatformTenantOverride,
  revokePlatformTenantOverride,
} from "../api/platform-saas.api";
import { formatTimestamp } from "../utils/device-formatters";

const PLAN_OPTIONS = [
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "enterprise", label: "Enterprise" },
];

const STATUS_OPTIONS = [
  { value: "trial", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "past_due", label: "Past Due" },
  { value: "suspended", label: "Suspended" },
  { value: "cancelled", label: "Cancelled" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: "fonepay", label: "Fonepay QR" },
  { value: "bank_transfer", label: "Bank Transfer" },
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
];

interface SubscriptionSheetProps {
  cafe: AdminCafeSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SubscriptionSheet({
  cafe,
  open,
  onOpenChange,
}: SubscriptionSheetProps) {
  const queryClient = useQueryClient();

  const [planId, setPlanId] = useState<PlanId | null>(null);
  const [status, setStatus] = useState<TenantStatus | null>(null);
  const [reason, setReason] = useState("");

  const [payPlanId, setPayPlanId] = useState<PlanId | null>(null);
  const [amountNpr, setAmountNpr] = useState("2500");
  const [paymentMethod, setPaymentMethod] =
    useState<SubscriptionPaymentMethod>("fonepay");
  const [referenceNo, setReferenceNo] = useState("");
  const [periodMonths, setPeriodMonths] = useState("1");
  const [notes, setNotes] = useState("");

  const resolvedPlanId = (planId ?? (cafe?.planId as PlanId) ?? "starter");
  const resolvedStatus = status ?? cafe?.status ?? "trial";
  const resolvedPayPlanId =
    (payPlanId ?? (cafe?.planId as PlanId) ?? "starter");

  const paymentsQuery = useQuery({
    queryKey: ["admin-cafe-payments", cafe?.slug],
    queryFn: () => fetchCafePayments(cafe!.slug),
    enabled: Boolean(open && cafe?.slug),
  });

  const platformSubsQuery = useQuery({
    queryKey: ["platform-subscriptions"],
    queryFn: fetchPlatformSubscriptions,
    enabled: Boolean(open),
  });

  const resolvedTenantId = platformSubsQuery.data?.find(
    (s) => s.tenantSlug === cafe?.slug,
  )?.tenantId;

  const versionedPlansQuery = useQuery({
    queryKey: ["platform-versioned-plans"],
    queryFn: fetchPlatformVersionedPlans,
    enabled: Boolean(open),
  });

  const featuresQuery = useQuery({
    queryKey: ["platform-features"],
    queryFn: fetchPlatformRegisteredFeatures,
    enabled: Boolean(open),
  });

  const tenantEntitlementsQuery = useQuery({
    queryKey: ["platform-tenant-entitlements", resolvedTenantId],
    queryFn: () => fetchPlatformTenantEntitlements(resolvedTenantId!),
    enabled: Boolean(open && resolvedTenantId),
  });

  const [assignVersionId, setAssignVersionId] = useState("");
  const [assignReason, setAssignReason] = useState("");
  const [overrideFeatureKey, setOverrideFeatureKey] = useState("multiOutlet");
  const [overrideReason, setOverrideReason] = useState("");

  const assignMutation = useMutation({
    mutationFn: assignPlatformSubscription,
    onSuccess: () => {
      notify.success(`Assigned versioned plan to ${cafe?.name}`);
      setAssignReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-cafes"] });
      queryClient.invalidateQueries({ queryKey: ["platform-subscriptions"] });
      queryClient.invalidateQueries({
        queryKey: ["platform-tenant-entitlements", resolvedTenantId],
      });
    },
    onError: (err) => notify.error(err.message || "Failed to assign plan"),
  });

  const grantOverrideMutation = useMutation({
    mutationFn: (payload: { featureKey: string; reason: string }) =>
      grantPlatformTenantOverride(resolvedTenantId!, {
        featureKey: payload.featureKey,
        value: true,
        reason: payload.reason,
      }),
    onSuccess: () => {
      notify.success("Feature override granted");
      setOverrideReason("");
      queryClient.invalidateQueries({
        queryKey: ["platform-tenant-entitlements", resolvedTenantId],
      });
    },
    onError: (err) => notify.error(err.message || "Failed to grant override"),
  });

  const revokeOverrideMutation = useMutation({
    mutationFn: (overrideId: string) =>
      revokePlatformTenantOverride(resolvedTenantId!, overrideId),
    onSuccess: () => {
      notify.success("Feature override revoked");
      queryClient.invalidateQueries({
        queryKey: ["platform-tenant-entitlements", resolvedTenantId],
      });
    },
    onError: (err) => notify.error(err.message || "Failed to revoke override"),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: {
      planId: PlanId;
      status: TenantStatus;
      reason: string;
    }) => updateCafeSubscription(cafe!.slug, payload),
    onSuccess: () => {
      notify.success(`Subscription updated for ${cafe?.name}`);
      setReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-cafes"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => {
      notify.error(err.message || "Failed to update subscription");
    },
  });

  const paymentMutation = useMutation({
    mutationFn: (payload: {
      planId: PlanId;
      amountNpr: number;
      paymentMethod: SubscriptionPaymentMethod;
      referenceNo?: string;
      periodMonths: number;
      notes?: string;
    }) => recordCafePayment(cafe!.slug, payload),
    onSuccess: () => {
      notify.success(`Payment recorded and subscription activated`);
      setReferenceNo("");
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["admin-cafes"] });
      queryClient.invalidateQueries({
        queryKey: ["admin-cafe-payments", cafe?.slug],
      });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => {
      notify.error(err.message || "Failed to record payment");
    },
  });

  if (!cafe) return null;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setPlanId(null);
          setStatus(null);
          setPayPlanId(null);
          setReason("");
        }
        onOpenChange(next);
      }}
    >
      <SheetContent className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
        <SheetHeader className="border-b border-border pb-4">
          <SheetTitle>{cafe.name}</SheetTitle>
          <SheetDescription>
            Manage subscription plan, trial/account status, and record payments.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 p-4 sm:p-6">
          {/* Plan & Status Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateMutation.mutate({
                planId: resolvedPlanId,
                status: resolvedStatus,
                reason: reason.trim(),
              });
            }}
            className="space-y-4 rounded-lg border border-border bg-card p-4"
          >
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-primary-ink" aria-hidden="true" />
              <h3 className="text-title-md text-foreground">
                Plan &amp; Account Status
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SelectField
                label="Subscription Plan"
                options={PLAN_OPTIONS}
                value={resolvedPlanId}
                onValueChange={(v) => setPlanId(v as PlanId)}
              />
              <SelectField
                label="Account Status"
                options={STATUS_OPTIONS}
                value={resolvedStatus}
                onValueChange={(v) => setStatus(v as TenantStatus)}
              />
            </div>

            <div className="grid grid-cols-1 gap-2 rounded-md bg-muted p-3 text-body-sm text-muted-foreground sm:grid-cols-2">
              <div>
                <span className="block text-label-sm">Trial Ends</span>
                <span className="text-foreground tabular-nums">
                  {formatTimestamp(cafe.trialEndsAt)}
                </span>
              </div>
              <div>
                <span className="block text-label-sm">Renewal Date</span>
                <span className="text-foreground tabular-nums">
                  {formatTimestamp(cafe.subscriptionEndsAt)}
                </span>
              </div>
            </div>

            <TextField
              label="Audit Reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Upgraded to Pro or suspended for non-payment"
              required
            />

            <Button
              type="submit"
              disabled={reason.trim().length < 3 || updateMutation.isPending}
              className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
            >
              {updateMutation.isPending
                ? "Saving..."
                : "Update Plan & Status"}
            </Button>
          </form>

          {/* Record Subscription Payment */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              paymentMutation.mutate({
                planId: resolvedPayPlanId,
                amountNpr: Number(amountNpr),
                paymentMethod,
                referenceNo: referenceNo.trim() || undefined,
                periodMonths: Number(periodMonths),
                notes: notes.trim() || undefined,
              });
            }}
            className="space-y-4 rounded-lg border border-border bg-card p-4"
          >
            <div className="flex items-center gap-2">
              <ReceiptText className="size-4 text-tertiary-ink" aria-hidden="true" />
              <h3 className="text-title-md text-foreground">
                Record Subscription Payment
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SelectField
                label="Paid Plan"
                options={PLAN_OPTIONS}
                value={resolvedPayPlanId}
                onValueChange={(v) => setPayPlanId(v as PlanId)}
              />
              <TextField
                label="Amount (NPR)"
                type="number"
                value={amountNpr}
                onChange={(e) => setAmountNpr(e.target.value)}
                required
              />
              <SelectField
                label="Payment Method"
                options={PAYMENT_METHOD_OPTIONS}
                value={paymentMethod}
                onValueChange={(v) =>
                  setPaymentMethod(v as SubscriptionPaymentMethod)
                }
              />
              <TextField
                label="Duration (Months)"
                type="number"
                value={periodMonths}
                onChange={(e) => setPeriodMonths(e.target.value)}
                required
              />
            </div>

            <TextField
              label="Reference / Transaction ID"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. FONE-992841"
            />

            <TextField
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional payment note"
            />

            <Button
              type="submit"
              disabled={
                Number(amountNpr) <= 0 ||
                Number(periodMonths) <= 0 ||
                paymentMutation.isPending
              }
              variant="outline"
              className="w-full rounded-full"
            >
              {paymentMutation.isPending
                ? "Recording..."
                : "Record Payment & Extend Renewal"}
            </Button>
          </form>

          {/* Payment History */}
          <div className="space-y-3">
            <h3 className="text-title-md text-foreground">Payment History</h3>
            {paymentsQuery.isLoading ? (
              <p className="text-body-sm text-muted-foreground">
                Loading payments...
              </p>
            ) : (paymentsQuery.data?.payments.length ?? 0) === 0 ? (
              <p className="rounded-md border border-border bg-muted/40 p-3 text-body-sm text-muted-foreground">
                No subscription payments recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-md border border-border bg-card">
                {paymentsQuery.data?.payments.map((p) => (
                  <li key={p.slug} className="space-y-1 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-title-md text-foreground tabular-nums">
                        NPR {p.amountNpr.toLocaleString()}
                      </span>
                      <Badge
                        variant="secondary"
                        className="rounded-full capitalize"
                      >
                        {p.planId} · {p.paymentMethod.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-body-sm text-muted-foreground tabular-nums">
                      Valid until {formatTimestamp(p.periodEnd)}
                      {p.referenceNo ? ` · Ref: ${p.referenceNo}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Assign Versioned / Custom Plan */}
          {resolvedTenantId ? (
            <div className="space-y-3 rounded-lg border border-border bg-card p-4">
              <h3 className="text-title-md text-foreground">
                Assign Versioned / Custom Plan
              </h3>
              <SelectField
                label="Published Plan Version"
                value={assignVersionId}
                onValueChange={setAssignVersionId}
                options={(versionedPlansQuery.data ?? []).flatMap((p) =>
                  p.versions
                    .filter((v) => v.status === "published")
                    .map((v) => ({
                      value: v.versionId,
                      label: `${p.name} v${v.versionNumber} (${p.visibility})`,
                    })),
                )}
              />
              <TextField
                label="Assignment Reason"
                value={assignReason}
                onChange={(e) => setAssignReason(e.target.value)}
                placeholder="Custom Growth rollout"
              />
              <Button
                type="button"
                disabled={
                  !assignVersionId ||
                  assignReason.trim().length < 3 ||
                  assignMutation.isPending
                }
                onClick={() =>
                  assignMutation.mutate({
                    tenantId: resolvedTenantId,
                    planVersionId: assignVersionId,
                    reason: assignReason.trim(),
                  })
                }
                className="min-h-10 w-full rounded-full"
              >
                {assignMutation.isPending ? "Assigning..." : "Assign Plan Version"}
              </Button>
            </div>
          ) : null}

          {/* Tenant Feature Overrides */}
          {resolvedTenantId ? (
            <div className="space-y-3 rounded-lg border border-border bg-card p-4">
              <h3 className="text-title-md text-foreground">
                Tenant Feature Overrides
              </h3>
              <SelectField
                label="Feature"
                value={overrideFeatureKey}
                onValueChange={setOverrideFeatureKey}
                options={(featuresQuery.data ?? [])
                  .filter((f) => f.isImplemented !== false)
                  .map((f) => ({ value: f.featureKey, label: f.name }))}
              />
              <TextField
                label="Override Reason"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Pilot access for 30 days"
              />
              <Button
                type="button"
                variant="outline"
                disabled={
                  overrideReason.trim().length < 3 ||
                  grantOverrideMutation.isPending
                }
                onClick={() =>
                  grantOverrideMutation.mutate({
                    featureKey: overrideFeatureKey,
                    reason: overrideReason.trim(),
                  })
                }
                className="min-h-10 w-full rounded-full"
              >
                Grant Feature Override
              </Button>
              {(tenantEntitlementsQuery.data?.overrides ?? []).filter(
                (o) => !o.revokedAt,
              ).length > 0 ? (
                <ul className="divide-y divide-border rounded-md border border-border">
                  {(tenantEntitlementsQuery.data?.overrides ?? [])
                    .filter((o) => !o.revokedAt)
                    .map((ov) => (
                      <li
                        key={ov.overrideId}
                        className="flex items-center justify-between gap-2 p-2.5 text-body-sm"
                      >
                        <div>
                          <p className="font-mono text-xs font-medium">
                            {ov.featureKey}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {ov.reason}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={revokeOverrideMutation.isPending}
                          onClick={() =>
                            revokeOverrideMutation.mutate(ov.overrideId)
                          }
                          className="min-h-10 rounded-full"
                        >
                          Revoke
                        </Button>
                      </li>
                    ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
