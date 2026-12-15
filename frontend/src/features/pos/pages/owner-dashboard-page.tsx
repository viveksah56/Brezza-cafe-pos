import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Banknote,
  Building2,
  Calendar,
  FileBarChart2,
  Package,
  Plus,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Store,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { formatTimestamp } from "@/features/platform-admin/utils/device-formatters";
import { notify } from "@/lib/notifications/notification";
import { UserRole } from "@/lib/enums/domain.enum";
import { normalizeClientRole } from "@/lib/rbac";
import {
  type DashboardDateRange,
  fetchPosDashboard,
} from "../api/pos.api";

const DATE_RANGE_OPTIONS: Array<{ value: DashboardDateRange; label: string }> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
];

export function OwnerDashboardPage() {
  const navigate = useNavigate();
  const { isAuthenticated, authChecked, user, tenant } = useAuth();
  const canonicalRole = normalizeClientRole(user?.canonicalRole ?? user?.role);
  const isManager = canonicalRole === UserRole.MANAGER;

  const [selectedOutletSlug, setSelectedOutletSlug] = useState("all");
  const [dateRange, setDateRange] = useState<DashboardDateRange>("today");

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    } else if (
      authChecked &&
      isAuthenticated &&
      canonicalRole === UserRole.PLATFORM_ADMIN
    ) {
      navigate("/admin", { replace: true });
    }
  }, [authChecked, isAuthenticated, canonicalRole, navigate]);

  const dashboardQuery = useQuery({
    queryKey: [
      "pos-dashboard",
      user?.slug,
      canonicalRole,
      selectedOutletSlug,
      dateRange,
    ],
    queryFn: () =>
      fetchPosDashboard({
        outletSlug: selectedOutletSlug,
        dateRange,
      }),
    enabled: isAuthenticated && canonicalRole !== UserRole.PLATFORM_ADMIN,
  });

  const d = dashboardQuery.data;
  const outletOptions = [
    ...(!isManager ? [{ value: "all", label: "All Outlets" }] : []),
    ...(d?.outlets ?? []).map((o) => ({ value: o.slug, label: o.name })),
  ];
  const totalPaymentSplitNpr = (d?.paymentSplit ?? []).reduce(
    (sum, p) => sum + (p.amountNpr ?? 0),
    0,
  );
  const rangeLabel =
    DATE_RANGE_OPTIONS.find((opt) => opt.value === dateRange)?.label ?? "Today";

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel={isManager ? "Outlet Operations" : "Owner Mode"}
    >
      <div className="space-y-5">
        <PageHeader
          eyebrow={
            isManager
              ? `Outlet: ${user?.assignedOutlet?.name ?? "Assigned Branch"}`
              : `${d?.tenant?.name ?? tenant?.name ?? "Café"} · ${d?.tenant?.planId ?? tenant?.planId ?? "starter"} plan`
          }
          title={isManager ? "Outlet Operations Dashboard" : "Owner Dashboard"}
          description={
            isManager
              ? "Monitor sales, cash in drawer, open orders, and exceptions for your assigned outlet."
              : "Review café sales, top items, payment split, cash in drawer, alerts, outlets, staff, and subscription status."
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <SelectField
                  aria-label="Date range"
                  icon={Calendar}
                  options={DATE_RANGE_OPTIONS}
                  value={dateRange}
                  onValueChange={(val) =>
                    setDateRange(val as DashboardDateRange)
                  }
                />
              </div>
              {outletOptions.length > 1 ? (
                <div className="w-44">
                  <SelectField
                    aria-label="Outlet filter"
                    icon={Store}
                    options={outletOptions}
                    value={selectedOutletSlug}
                    onValueChange={setSelectedOutletSlug}
                  />
                </div>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  notify.promise(dashboardQuery.refetch(), {
                    loading: "Refreshing dashboard...",
                    success: "Dashboard updated",
                    error: "Failed to refresh dashboard",
                  });
                }}
                disabled={dashboardQuery.isFetching}
                className="min-h-10 gap-2 rounded-full bg-background"
              >
                <span
                  className={
                    dashboardQuery.isFetching ? "animate-spin" : undefined
                  }
                  aria-hidden="true"
                >
                  <RefreshCw className="size-4" />
                </span>
                <span>Refresh</span>
              </Button>
              <Link to="/pos/terminal">
                <Button
                  size="sm"
                  className="min-h-10 gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
                >
                  <Receipt className="size-4" aria-hidden="true" />
                  <span>Open POS</span>
                </Button>
              </Link>
            </div>
          }
        />

        {d?.capabilities.isReadOnly ? (
          <Alert variant="destructive">
            <AlertTriangle className="size-4" />
            <AlertTitle>Subscription Read-Only Mode</AlertTitle>
            <AlertDescription>
              Your café subscription is currently {d.tenant?.status}. Reports
              remain available, while new orders and mutations are paused.
            </AlertDescription>
          </Alert>
        ) : null}

        {dashboardQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : d ? (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label={`${rangeLabel} Sales`}
                value={`NPR ${(d.metrics.totalSalesNpr ?? 0).toLocaleString()}`}
                hint={`${d.metrics.ordersCount} paid orders`}
                icon={Banknote}
                iconTone="primary"
              />
              <StatCard
                label="Average Bill"
                value={`NPR ${(d.metrics.averageBillNpr ?? 0).toLocaleString()}`}
                hint={`${d.metrics.openOrdersCount} open / preparing`}
                icon={ShoppingBag}
                iconTone="tertiary"
              />
              <StatCard
                label="Cash in Drawer"
                value={`NPR ${(d.metrics.cashInDrawerNpr ?? 0).toLocaleString()}`}
                hint={
                  d.activeShift
                    ? `Float: NPR ${(d.activeShift.openingFloat ?? 0).toLocaleString()}`
                    : "No open shift"
                }
                icon={Wallet}
                iconTone="secondary"
              />
              <StatCard
                label={isManager ? "Exceptions" : "Alerts & Exceptions"}
                value={
                  d.metrics.exceptionsCount +
                  d.metrics.openAlertsCount +
                  (d.metrics.lowStockCount ?? 0)
                }
                hint={`${d.metrics.exceptionsCount} voids/refunds · ${d.metrics.lowStockCount ?? 0} low stock`}
                icon={AlertTriangle}
                iconTone="warning"
              />
            </section>

            {/* Quick Actions */}
            <section className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3">
              <span className="px-2 text-label-sm text-muted-foreground">
                Quick Actions:
              </span>
              <Link to="/pos/terminal">
                <Button variant="outline" size="sm" className="min-h-10 gap-1.5 rounded-full">
                  <Receipt className="size-4" aria-hidden="true" />
                  <span>New Order</span>
                </Button>
              </Link>
              <Link to="/menu">
                <Button variant="outline" size="sm" className="min-h-10 gap-1.5 rounded-full">
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Menu &amp; Pricing</span>
                </Button>
              </Link>
              <Link to="/customers">
                <Button variant="outline" size="sm" className="min-h-10 gap-1.5 rounded-full">
                  <Users className="size-4" aria-hidden="true" />
                  <span>
                    Customers (Udharo: NPR{" "}
                    {(d.metrics.outstandingUdharoNpr ?? 0).toLocaleString()})
                  </span>
                </Button>
              </Link>
              <Link to="/reports">
                <Button variant="outline" size="sm" className="min-h-10 gap-1.5 rounded-full">
                  <FileBarChart2 className="size-4" aria-hidden="true" />
                  <span>Reports</span>
                </Button>
              </Link>
              {!isManager ? (
                <Link to="/multi-outlet">
                  <Button variant="outline" size="sm" className="min-h-10 gap-1.5 rounded-full">
                    <Building2 className="size-4" aria-hidden="true" />
                    <span>Multi-Outlet</span>
                  </Button>
                </Link>
              ) : null}
            </section>

            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
              <section className="space-y-3 rounded-xl border border-border bg-card p-5 lg:col-span-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-title-lg text-foreground">Top Items</h2>
                  <Link
                    to="/menu"
                    className="text-label-sm text-primary-ink hover:underline"
                  >
                    Manage Menu
                  </Link>
                </div>
                {d.topItems.length === 0 ? (
                  <p className="rounded-lg border border-border bg-muted/40 p-4 text-body-sm text-muted-foreground">
                    No paid orders recorded for {rangeLabel.toLowerCase()} yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {d.topItems.map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-body-sm"
                      >
                        <span className="truncate font-medium text-foreground">
                          {item.name}
                        </span>
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          {item.qty} sold · NPR{" "}
                          {(item.revenueNpr ?? 0).toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="space-y-3 rounded-xl border border-border bg-card p-5 lg:col-span-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-title-lg text-foreground">
                    Payment Split
                  </h2>
                  <Link
                    to="/reports"
                    className="text-label-sm text-primary-ink hover:underline"
                  >
                    Full Report
                  </Link>
                </div>
                {d.paymentSplit.length === 0 ? (
                  <p className="rounded-lg border border-border bg-muted/40 p-4 text-body-sm text-muted-foreground">
                    No payments collected for {rangeLabel.toLowerCase()} yet.
                  </p>
                ) : (
                  <ul className="space-y-2.5">
                    {d.paymentSplit.map((p) => {
                      const pct =
                        totalPaymentSplitNpr > 0
                          ? Math.round((p.amountNpr / totalPaymentSplitNpr) * 100)
                          : 0;
                      return (
                        <li
                          key={p.method}
                          className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-4 py-3"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-label-md text-foreground capitalize">
                              {p.method.replace(/_/g, " ")}
                            </span>
                            <Badge variant="secondary" className="rounded-full text-label-sm tabular-nums">
                              {pct}%
                            </Badge>
                          </div>
                          <span className="text-title-md text-foreground tabular-nums">
                            NPR {(p.amountNpr ?? 0).toLocaleString()}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>

            {!isManager ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-3">
                    <Building2
                      className="size-5 text-primary-ink"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-label-sm text-muted-foreground">
                        Outlets
                      </p>
                      <p className="text-title-lg text-foreground tabular-nums">
                        {d.outlets.length}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/setup"
                    className="text-label-md text-primary-ink hover:underline"
                  >
                    Manage
                  </Link>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-3">
                    <Users
                      className="size-5 text-tertiary-ink"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-label-sm text-muted-foreground">
                        Active Staff
                      </p>
                      <p className="text-title-lg text-foreground tabular-nums">
                        {d.staffCount}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/staff"
                    className="text-label-md text-primary-ink hover:underline"
                  >
                    Staff &amp; PINs
                  </Link>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-3">
                    <Package
                      className="size-5 text-warning-ink"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-label-sm text-muted-foreground">
                        Low Stock
                      </p>
                      <p className="text-title-lg text-foreground tabular-nums">
                        {d.metrics.lowStockCount ?? 0}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/menu"
                    className="text-label-md text-primary-ink hover:underline"
                  >
                    Inventory
                  </Link>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div>
                    <p className="text-label-sm text-muted-foreground">
                      Subscription
                    </p>
                    <p className="text-title-lg text-foreground capitalize">
                      {d.tenant?.planId} · {d.tenant?.status}
                    </p>
                  </div>
                  <Badge variant="secondary" className="rounded-full capitalize">
                    {d.capabilities.auditLevel} audit
                  </Badge>
                </div>
              </div>
            ) : null}

            {/* Recent Orders */}
            <section className="space-y-3 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-title-lg text-foreground">Recent Orders</h2>
                <Link
                  to="/pos/terminal"
                  className="text-label-sm text-primary-ink hover:underline"
                >
                  Open POS Terminal
                </Link>
              </div>
              {!d.recentOrders || d.recentOrders.length === 0 ? (
                <p className="text-body-sm text-muted-foreground">
                  No orders recorded for {rangeLabel.toLowerCase()}.
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {d.recentOrders.map((ord) => (
                    <li
                      key={ord.slug}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-body-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="font-medium text-foreground tabular-nums">
                          {ord.orderNumber}
                        </span>
                        <span className="text-muted-foreground">
                          · {ord.outletName} · {ord.orderType.replace(/_/g, " ")}
                        </span>
                        <StatusBadge status={ord.status} />
                      </div>
                      <div className="flex items-center gap-3 tabular-nums">
                        <span className="font-medium text-foreground">
                          NPR {(ord.totalNpr ?? 0).toLocaleString()}
                        </span>
                        <span className="text-muted-foreground">
                          {formatTimestamp(ord.createdAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="space-y-3 rounded-xl border border-border bg-card p-5">
              <h2 className="text-title-lg text-foreground">
                Recent Permitted Activity
              </h2>
              {d.recentAudits.length === 0 ? (
                <p className="text-body-sm text-muted-foreground">
                  No recent events recorded.
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {d.recentAudits.map((a) => (
                    <li
                      key={a.slug}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-body-sm"
                    >
                      <div>
                        <span className="font-medium text-foreground">
                          {a.action}
                        </span>
                        <span className="text-muted-foreground">
                          {" "}
                          · {a.actor?.name ?? "System"}
                          {a.reason ? ` — ${a.reason}` : ""}
                        </span>
                      </div>
                      <span className="text-muted-foreground tabular-nums">
                        {formatTimestamp(a.createdAt)}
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

export default OwnerDashboardPage;
