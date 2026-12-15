import { notify } from "@/lib/notifications/notification";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Clock,
  CreditCard,
  History,
  Laptop,
  LifeBuoy,
  RefreshCw,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { normalizeAuditAction } from "@/lib/audit-actions";
import { fetchPlatformOverview } from "../api/platform-overview.api";
import {
  formatTimestamp,
  getSyncStatusBadgeClass,
} from "../utils/device-formatters";

export function PlatformOverviewPage() {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const overviewQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: fetchPlatformOverview,
    enabled: isAuthenticated,
  });

  const data = overviewQuery.data;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Platform Operations"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Platform Operations"
          title="Platform Overview"
          description="Monitor active cafés, trials ending soon, overdue subscriptions, terminal sync health, and recent admin activity."
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  notify.promise(overviewQuery.refetch(), {
                    loading: "Refreshing platform overview...",
                    success: "Platform overview updated",
                    error: "Failed to refresh platform overview",
                  });
                }}
                disabled={overviewQuery.isFetching}
                className="gap-2 rounded-full bg-background"
              >
                <span
                  className={
                    overviewQuery.isFetching ? "animate-spin" : undefined
                  }
                  aria-hidden="true"
                >
                  <RefreshCw className="size-4" />
                </span>
                <span>Refresh</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => navigate("/admin/cafes")}
                className="min-h-10 gap-1.5 rounded-full bg-primary px-4 text-label-md text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                <span>Manage Cafés</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </>
          }
        />

        {overviewQuery.isError ? (
          <Alert variant="destructive" role="alert">
            <AlertTitle>Unable to load platform overview</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>
                {(overviewQuery.error as Error)?.message ||
                  "Platform Admin role required."}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => overviewQuery.refetch()}
                className="rounded-full bg-background text-foreground"
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : null}

        {overviewQuery.isLoading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
              <Skeleton className="h-32 rounded-xl" />
            </div>
            <Skeleton className="h-64 rounded-xl" />
          </div>
        ) : data ? (
          <>
            {/* 4 Primary Clickable KPI Cards */}
            <section
              aria-label="Platform metrics"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <StatCard
                label="Active Cafés"
                value={data.metrics.activeTenants}
                hint={`${data.metrics.totalTenants} total · ${data.metrics.totalOutlets} outlets`}
                icon={Building2}
                iconTone="primary"
                to="/admin/cafes"
              />
              <StatCard
                label="Trials Ending Soon"
                value={data.metrics.trialsEndingSoonCount}
                hint="Next 7 days"
                icon={Clock}
                iconTone="secondary"
                to="/admin/cafes"
              />
              <StatCard
                label="Overdue Subscriptions"
                value={data.metrics.overdueSubscriptionsCount}
                hint={`MRR NPR ${data.metrics.mrrNpr.toLocaleString()}`}
                icon={CreditCard}
                iconTone={
                  data.metrics.overdueSubscriptionsCount > 0
                    ? "warning"
                    : "tertiary"
                }
                to="/admin/billing"
              />
              <StatCard
                label="Terminals Online"
                value={`${data.metrics.onlineDevices} / ${data.metrics.totalDevices}`}
                hint={`${data.metrics.attentionDevicesCount} sync alerts · ${data.metrics.totalPendingOrders} queued`}
                icon={Laptop}
                iconTone={
                  data.metrics.attentionDevicesCount > 0
                    ? "warning"
                    : "tertiary"
                }
                to="/admin/devices"
              />
            </section>

            {/* Support & Sync Operational Strip */}
            <section
              aria-label="Operational quick links"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              <Link
                to="/admin/support"
                className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 transition-colors hover:bg-muted/40"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary-soft text-secondary-ink">
                    <LifeBuoy className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-title-md text-foreground">
                      Open Support Cases
                    </p>
                    <p className="text-body-sm text-muted-foreground">
                      Time-limited, audited tenant support sessions
                    </p>
                  </div>
                </div>
                <span className="breeze-money shrink-0 text-headline-md text-foreground tabular-nums">
                  {data.metrics.openSupportCasesCount}
                </span>
              </Link>

              <Link
                to="/admin/devices"
                className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card px-5 py-4 transition-colors hover:bg-muted/40"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning-ink">
                    <AlertTriangle className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-title-md text-foreground">
                      Pending Sync Orders
                    </p>
                    <p className="text-body-sm text-muted-foreground">
                      Queued orders waiting across offline POS terminals
                    </p>
                  </div>
                </div>
                <span className="breeze-money shrink-0 text-headline-md text-foreground tabular-nums">
                  {data.metrics.totalPendingOrders}
                </span>
              </Link>
            </section>

            {/* Attention Terminals & Subscription Watch */}
            <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-12">
              <section className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-7">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="text-title-lg text-foreground">
                      Terminals Needing Attention
                    </h2>
                    <p className="text-body-sm text-muted-foreground">
                      Devices with delayed sync or sync errors
                    </p>
                  </div>
                  <Link
                    to="/admin/devices"
                    className="breeze-link text-label-md"
                  >
                    View all
                  </Link>
                </div>

                {data.attentionDevices.length === 0 ? (
                  <p className="rounded-lg border border-border bg-muted/40 p-4 text-body-sm text-muted-foreground">
                    All terminals are syncing normally.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {data.attentionDevices.map((dev) => (
                      <li
                        key={dev.slug}
                        className="flex flex-wrap items-center justify-between gap-3 p-4 transition-colors hover:bg-muted/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-title-md text-foreground">
                            {dev.name}
                          </p>
                          <p className="truncate text-body-sm text-muted-foreground">
                            {dev.tenant.name} ·{" "}
                            {dev.outlet?.name ?? "Unassigned"} · Last reported{" "}
                            {formatTimestamp(dev.lastReportedAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="breeze-money text-label-sm text-foreground">
                            {dev.pendingOrdersCount} pending
                          </span>
                          <Badge
                            variant="secondary"
                            className={`rounded-full capitalize ${getSyncStatusBadgeClass(dev.syncStatus)}`}
                          >
                            {dev.syncStatus}
                          </Badge>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-5 rounded-xl border border-border bg-card p-5 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-title-lg text-foreground">
                      Plan Distribution
                    </h2>
                    <p className="text-body-sm text-muted-foreground">
                      Cafés by subscription tier
                    </p>
                  </div>
                  <Link
                    to="/admin/plans"
                    className="breeze-link text-label-md"
                  >
                    Manage plans
                  </Link>
                </div>

                {data.planBreakdown.length === 0 ? (
                  <p className="text-body-sm text-muted-foreground">
                    No cafés registered yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {data.planBreakdown.map((item) => (
                      <li
                        key={item.planId}
                        className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3"
                      >
                        <span className="text-label-md text-foreground capitalize">
                          {item.planId}
                        </span>
                        <span className="breeze-money text-title-md text-foreground">
                          {item.count} cafés
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="border-t border-border pt-4">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="text-title-md text-foreground">
                      Trials & Overdue Watch
                    </h3>
                    <Link
                      to="/admin/billing"
                      className="breeze-link text-label-sm"
                    >
                      Open billing
                    </Link>
                  </div>
                  {data.trialsEndingSoon.length === 0 &&
                  data.overdueTenants.length === 0 ? (
                    <p className="rounded-lg border border-border bg-muted/40 p-3 text-body-sm text-muted-foreground">
                      No trials expiring soon or overdue accounts.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {data.overdueTenants.map((tenant) => (
                        <li
                          key={tenant.slug}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                        >
                          <Link
                            to={`/admin/cafes/${tenant.slug}`}
                            className="truncate text-label-md text-foreground hover:underline"
                          >
                            {tenant.name}
                          </Link>
                          <StatusBadge status={tenant.status} />
                        </li>
                      ))}
                      {data.trialsEndingSoon.map((tenant) => (
                        <li
                          key={tenant.slug}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2"
                        >
                          <Link
                            to={`/admin/cafes/${tenant.slug}`}
                            className="truncate text-label-md text-foreground hover:underline"
                          >
                            {tenant.name}
                          </Link>
                          <Badge
                            variant="secondary"
                            className="rounded-full bg-secondary-soft text-secondary-ink"
                          >
                            Trial
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>

            {/* Recent Platform Audit Events */}
            <section className="space-y-4 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <History
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <h2 className="text-title-lg text-foreground">
                    Recent Platform Audit Events
                  </h2>
                </div>
                <Link
                  to="/admin/activity"
                  className="breeze-link text-label-md"
                >
                  View full audit log
                </Link>
              </div>

              {data.recentAudits.length === 0 ? (
                <p className="text-body-sm text-muted-foreground">
                  No recent audit events recorded.
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {data.recentAudits.map((event) => (
                    <li
                      key={event.slug}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-muted/30"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-label-md text-foreground">
                            {normalizeAuditAction(
                              event.auditAction ?? event.action,
                            )}
                          </span>
                          <StatusBadge status={event.severity} />
                        </div>
                        <p className="text-body-sm text-muted-foreground">
                          {event.actor
                            ? `${event.actor.name} (${event.actor.role.replace("_", " ")})`
                            : "System"}
                          {event.reason ? ` — ${event.reason}` : ""}
                        </p>
                      </div>
                      <span className="breeze-money text-body-sm text-muted-foreground">
                        {formatTimestamp(event.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        ) : null}
      </div>
    </AppSidebarLayout>
  );
}

export default PlatformOverviewPage;
