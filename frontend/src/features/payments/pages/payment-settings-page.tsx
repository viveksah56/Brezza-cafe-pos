import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  CheckCircle2,
  FlaskConical,
  PowerOff,
  RotateCcw,
} from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { IconContainer } from "@/components/shared/icons";
import { PaymentGatewayLogo } from "@/components/shared/payments/payment-gateway-logo";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAuth } from "@/context";
import { ApiError } from "@/lib/api/api-error";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { normalizeClientRole } from "@/lib/rbac";
import {
  activatePaymentConfig,
  fetchPaymentConfigs,
  fetchPaymentMethods,
  fetchReconciliationRuns,
  removePaymentOutletOverride,
  testPaymentConfig,
  upsertPaymentConfig,
  type GatewayProvider,
} from "../api/payments.api";
import {
  ProviderCredentialForm,
  type ProviderCredentialSubmitPayload,
} from "../components/merchant/provider-credential-form";

const PROVIDER_LABELS: Record<string, string> = {
  cash: "Cash",
  fonepay: "Fonepay QR",
  esewa: "eSewa",
  khalti: "Khalti",
  nepalpay: "NEPALPAY QR",
  manual_card: "Manual Card Terminal",
};

function formatProviderName(provider: string): string {
  return PROVIDER_LABELS[provider.toLowerCase()] ?? provider;
}

function formatQualificationLabel(status: string): string {
  switch (status.toLowerCase()) {
    case "live_qualified":
      return "Live Qualified";
    case "sandbox_qualified":
      return "Sandbox Qualified";
    case "blocked_external":
      return "Awaiting Provider Spec";
    case "unverified":
      return "Unverified";
    case "unconfigured":
      return "Not Configured";
    default:
      return status
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
  }
}

function formatScopeLabel(scope: string): string {
  if (scope === "outlet_override") return "Outlet Override";
  if (scope === "tenant_default") return "Tenant Default";
  return "Unconfigured";
}

export default function PaymentSettingsPage() {
  const { user, tenant } = useAuth();
  const { provider: routeProvider } = useParams<{ provider?: string }>();
  const role = normalizeClientRole(user?.role);
  const queryClient = useQueryClient();

  const initialProvider: GatewayProvider =
    routeProvider === "fonepay" ||
    routeProvider === "esewa" ||
    routeProvider === "khalti" ||
    routeProvider === "nepalpay" ||
    routeProvider === "manual_card"
      ? routeProvider
      : "khalti";

  const [provider, setProvider] = useState<GatewayProvider>(initialProvider);
  const [environment, setEnvironment] = useState<"sandbox" | "live">("sandbox");

  const methodsQuery = useQuery({
    queryKey: ["payment-methods", tenant?.slug],
    queryFn: () => fetchPaymentMethods(),
  });

  const configsQuery = useQuery({
    queryKey: ["payment-configs", tenant?.slug],
    queryFn: fetchPaymentConfigs,
  });

  const reconQuery = useQuery({
    queryKey: ["reconciliation-runs", tenant?.slug],
    queryFn: () => fetchReconciliationRuns(),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["payment-configs"] });
    void queryClient.invalidateQueries({ queryKey: ["payment-methods"] });
  };

  const saveMutation = useMutation({
    mutationFn: (payload: ProviderCredentialSubmitPayload) =>
      upsertPaymentConfig(payload),
    onSuccess: () => {
      notify.success("Encrypted merchant gateway configuration saved");
      invalidateAll();
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Failed to save config"),
  });

  const testMutation = useMutation({
    mutationFn: testPaymentConfig,
    onSuccess: () => {
      notify.success("Gateway configuration validated");
      invalidateAll();
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Validation failed"),
  });

  const activateMutation = useMutation({
    mutationFn: (p: { configId: string; active: boolean }) =>
      activatePaymentConfig(p.configId, p.active),
    onSuccess: (_data, vars) => {
      notify.success(vars.active ? "Gateway activated" : "Gateway disabled");
      invalidateAll();
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Activation blocked"),
  });

  const restoreDefaultMutation = useMutation({
    mutationFn: removePaymentOutletOverride,
    onSuccess: () => {
      notify.success("Outlet override removed — restored to tenant default");
      invalidateAll();
    },
    onError: (err) =>
      notify.error(err instanceof ApiError ? err.message : "Could not restore default"),
  });

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(role, tenant?.capabilities)}
      badgeLabel="Payments & Gateways"
    >
      <div className="space-y-6">
        <PageHeader
          title="Merchant Payment Gateways"
          description="Manage tenant & outlet payment methods with write-only AES-256-GCM encrypted credentials. Secrets are never returned after save."
          actions={
            <Link
              to="/payments"
              className={buttonVariants({ variant: "outline" })}
            >
              Payment Operations
            </Link>
          }
        />

        {/* Payment Methods & Live Circuit Health Strip */}
        <section
          aria-label="Payment methods and circuit health"
          className="rounded-xl border border-border bg-card p-5"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <IconContainer tone="pos" size="sm">
                <Activity className="size-4 shrink-0" aria-hidden="true" />
              </IconContainer>
              <div>
                <h2 className="text-title-lg text-foreground">
                  Payment Methods &amp; Gateway Readiness
                </h2>
                <p className="text-xs text-muted-foreground">
                  Tenant commerce methods resolved per outlet override → tenant default. Cash remains available offline.
                </p>
              </div>
            </div>
            <Badge variant="outline" className="text-xs">
              {methodsQuery.data?.livePaymentsGloballyEnabled
                ? "Live Mode Enabled"
                : "Sandbox / Cash-Only Mode"}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {(methodsQuery.data?.methods ?? []).map((method) => (
              <div
                key={method.provider}
                className="flex items-start justify-between gap-3 rounded-xl border border-border/80 bg-background/60 p-3.5 transition-colors hover:border-primary/40"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <PaymentGatewayLogo provider={method.provider} size="md" className="mt-0.5" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-foreground">
                        {formatProviderName(method.provider)}
                      </span>
                      <Badge variant="secondary" className="text-[11px] uppercase">
                        {method.environment}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {method.provider === "cash"
                        ? "Built-in Register Ledger"
                        : formatScopeLabel(method.scope)}
                      {method.maskedIdentifier ? ` · ${method.maskedIdentifier}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <StatusBadge
                    status={method.available ? "active" : "inactive"}
                    label={method.available ? "Available" : formatQualificationLabel(method.qualificationStatus)}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    Circuit: {method.circuitState}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Main 2-Column Workspace: Configure Form + Configured Gateways */}
        <div className="grid gap-6 lg:grid-cols-12">
          <ProviderCredentialForm
            provider={provider}
            environment={environment}
            onProviderChange={setProvider}
            onEnvironmentChange={setEnvironment}
            outlets={[]}
            isPending={saveMutation.isPending}
            onSubmit={(payload) => saveMutation.mutate(payload)}
          />

          <section
            aria-label="Configured gateways"
            className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-7"
          >
            <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
              <div>
                <h2 className="text-title-lg text-foreground">Configured Gateways</h2>
                <p className="text-xs text-muted-foreground">
                  Validate merchant credentials before activating a gateway for cashier checkout.
                </p>
              </div>
              <Badge variant="outline" className="tabular-nums">
                {(configsQuery.data ?? []).length} Configured
              </Badge>
            </div>

            {configsQuery.isLoading ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Loading merchant gateway configurations...
              </p>
            ) : (configsQuery.data ?? []).length === 0 ? (
              <p className="rounded-lg border border-dashed border-border py-8 text-center text-sm text-muted-foreground">
                No custom digital gateways configured yet. Cash checkout is built-in and active.
              </p>
            ) : (
              <ul className="space-y-3">
                {(configsQuery.data ?? []).map((cfg) => (
                  <li
                    key={cfg.configId}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-4 transition-colors hover:border-border-strong 2xl:flex-row 2xl:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <PaymentGatewayLogo provider={cfg.provider} size="lg" className="mt-0.5" />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="whitespace-nowrap text-sm font-bold text-foreground">
                            {formatProviderName(cfg.provider)}
                          </span>
                          <Badge
                            variant={cfg.environment === "live" ? "default" : "secondary"}
                            className="text-[11px] uppercase"
                          >
                            {cfg.environment}
                          </Badge>
                          <StatusBadge
                            status={cfg.isActive ? "active" : "inactive"}
                            label={formatQualificationLabel(cfg.qualificationStatus)}
                          />
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                          {cfg.outletId ? "Outlet Override" : "Tenant Default"} · {cfg.alias} · Secret v{cfg.secretVersion}
                          {cfg.maskedIdentifier ? ` · ${cfg.maskedIdentifier}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {cfg.outletId ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-9 rounded-lg px-3"
                          disabled={restoreDefaultMutation.isPending}
                          onClick={() => restoreDefaultMutation.mutate(cfg.configId)}
                        >
                          <RotateCcw className="mr-1.5 size-3.5 shrink-0" aria-hidden="true" />
                          Restore Default
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-9 rounded-lg px-3.5"
                        disabled={testMutation.isPending}
                        onClick={() => testMutation.mutate(cfg.configId)}
                      >
                        <FlaskConical className="mr-1.5 size-4 shrink-0" aria-hidden="true" />
                        Test
                      </Button>
                      <Button
                        size="sm"
                        variant={cfg.isActive ? "outline" : "default"}
                        className={
                          cfg.isActive
                            ? "h-9 rounded-lg border-destructive/40 px-3.5 text-destructive hover:bg-destructive-soft"
                            : "h-9 rounded-lg px-3.5"
                        }
                        disabled={activateMutation.isPending}
                        onClick={() =>
                          activateMutation.mutate({
                            configId: cfg.configId,
                            active: !cfg.isActive,
                          })
                        }
                      >
                        {cfg.isActive ? (
                          <>
                            <PowerOff className="mr-1.5 size-4 shrink-0" aria-hidden="true" />
                            Disable
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="mr-1.5 size-4 shrink-0" aria-hidden="true" />
                            Activate
                          </>
                        )}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Recent Reconciliation Runs */}
        <section
          aria-label="Recent reconciliation runs"
          className="rounded-xl border border-border bg-card p-5"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-title-lg text-foreground">
                Recent Reconciliation Runs
              </h2>
              <p className="text-xs text-muted-foreground">
                Settlement matching between provider statements and verified Brezza collections.
              </p>
            </div>
            <Badge variant="outline" className="tabular-nums">
              {(reconQuery.data ?? []).length} Runs
            </Badge>
          </div>
          {(reconQuery.data ?? []).length === 0 ? (
            <p className="rounded-lg border border-dashed border-border py-6 text-center text-sm text-muted-foreground">
              No reconciliation runs recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border">
              {(reconQuery.data ?? []).map((r) => (
                <div
                  key={r.runId}
                  className="flex flex-wrap items-center justify-between gap-3 bg-background/40 px-4 py-3 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <PaymentGatewayLogo provider={r.provider} size="sm" />
                    <span className="font-medium text-foreground">{r.businessDate}</span>
                    <span className="text-muted-foreground">·</span>
                    <span className="font-semibold text-foreground">
                      {formatProviderName(r.provider)}
                    </span>
                    <Badge variant="secondary" className="text-[11px] uppercase">
                      {r.environment}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="breeze-money font-semibold text-foreground">
                      Net: {formatPaisaToNpr(r.netPaisa)}
                    </span>
                    <StatusBadge
                      status={r.discrepancyCount > 0 ? "warning" : "active"}
                      label={
                        r.discrepancyCount > 0
                          ? `${r.discrepancyCount} Discrepancy`
                          : "Matched"
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppSidebarLayout>
  );
}
