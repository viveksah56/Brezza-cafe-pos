import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  ChefHat,
  ClipboardCheck,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  PackageCheck,
  Printer,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Store,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/context";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import { notify } from "@/lib/notifications/notification";
import {
  downloadManagerOperationsDocument,
  fetchManagerDashboard,
} from "../api/manager.api";

export default function ManagerDashboardPage() {
  const { user, tenant } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role, tenant?.capabilities);

  const [selectedOutletId, setSelectedOutletId] = useState<string>("");

  const dashboardQuery = useQuery({
    queryKey: ["manager", "dashboard", selectedOutletId || "default"],
    queryFn: ({ signal }) =>
      fetchManagerDashboard(selectedOutletId || undefined, signal),
    refetchInterval: 30_000,
  });

  const data = dashboardQuery.data;

  const handleExport = (format: "pdf" | "xlsx") => {
    void notify.promise(
      downloadManagerOperationsDocument(format, selectedOutletId || undefined),
      {
        loading: `Generating ${format.toUpperCase()} summary...`,
        success: `Operations ${format.toUpperCase()} downloaded`,
        error: "Unable to export daily operations summary",
      },
    );
  };

  return (
    <AppSidebarLayout
      navGroups={navGroups}
      badgeLabel={tenant?.name ?? "Manager Workspace"}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Manager Workspace · Daily Operations"
          title="Manager Operational Dashboard"
          description={
            data
              ? `Business Date ${data.businessDate} · Authoritative live outlet telemetry`
              : "Live outlet performance, active shifts, approvals, and operational alerts."
          }
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {dashboardQuery.dataUpdatedAt > 0 ? (
                <Badge
                  variant="secondary"
                  className="breeze-money gap-1.5 rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground"
                >
                  <Clock className="size-3.5" aria-hidden="true" />
                  <span>
                    Synced{" "}
                    {new Date(dashboardQuery.dataUpdatedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </Badge>
              ) : null}
              {data && data.authorizedOutlets.length > 1 && (
                <div className="min-w-48">
                  <SelectField
                    label="Outlet Scope"
                    hideLabel
                    value={selectedOutletId || "all"}
                    onValueChange={(v) => setSelectedOutletId(v === "all" ? "" : v)}
                    options={[
                      { value: "all", label: "All Authorized Outlets" },
                      ...data.authorizedOutlets.map((o) => ({
                        value: o.outletId,
                        label: o.name,
                      })),
                    ]}
                  />
                </div>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => handleExport("pdf")}
              >
                <FileText className="h-4 w-4" />
                PDF Summary
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleExport("xlsx")}
              >
                <FileSpreadsheet className="h-4 w-4" />
                Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void dashboardQuery.refetch()}
                disabled={dashboardQuery.isFetching}
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
          }
        />

        {/* Primary Operational KPI Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Today Net Sales"
            value={data ? formatPaisaToNpr(data.sales.netSalesPaisa) : "—"}
            hint={`${data?.sales.completedOrderCount ?? 0} completed orders`}
            icon={CreditCard}
          />
          <StatCard
            label="Active Orders"
            value={String(data?.operations.activeOrders ?? 0)}
            hint={`Preparing: ${data?.operations.preparingOrders ?? 0} · Ready: ${data?.operations.readyOrders ?? 0}`}
            icon={ShoppingBag}
          />
          <StatCard
            label="Average Bill"
            value={data ? formatPaisaToNpr(data.sales.averageBillPaisa) : "—"}
            hint={`Cash: ${data ? formatPaisaToNpr(data.sales.cashCollectedPaisa) : "—"}`}
            icon={Receipt}
          />
          <StatCard
            label="Pending Approvals"
            value={String(data?.approvals.pendingCount ?? 0)}
            hint={`${data?.approvals.pendingExpenses ?? 0} expenses · ${data?.approvals.pendingPurchaseOrders ?? 0} POs`}
            icon={CheckSquare}
          />
        </div>

        {/* Secondary Live Operations Strip */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Open Shifts"
            value={String(data?.operations.openShifts ?? 0)}
            hint="Active cashier registers"
            icon={Clock}
          />
          <StatCard
            label="Table Occupancy"
            value={`${data?.operations.occupiedTables ?? 0} / ${data?.operations.totalTables ?? 0}`}
            hint="Occupied vs total tables"
            icon={UtensilsCrossed}
          />
          <StatCard
            label="Low-Stock Alerts"
            value={String(data?.inventory.lowStockItems ?? 0)}
            hint="Ingredients below threshold"
            icon={PackageCheck}
          />
          <StatCard
            label="Print & Sync Health"
            value={
              data
                ? `${data.operations.failedPrintJobs} print · ${data.operations.openSyncConflicts} sync`
                : "—"
            }
            hint="Failed prints & open conflicts"
            icon={Printer}
          />
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Quick Operational Actions</CardTitle>
            <CardDescription>
              Jump directly to daily café workflows within your authorized outlet scope.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button render={<Link to="/pos/terminal" />}>
              <Receipt className="h-4 w-4" />
              Open POS Terminal
            </Button>
            <Button variant="outline" render={<Link to="/pos/kds" />}>
              <ChefHat className="h-4 w-4" />
              Kitchen Display
            </Button>
            <Button variant="outline" render={<Link to="/pos/tables" />}>
              <Store className="h-4 w-4" />
              Table Floor Plan
            </Button>
            <Button variant="outline" render={<Link to="/manager/approvals" />}>
              <CheckSquare className="h-4 w-4" />
              Approval Centre ({data?.approvals.pendingCount ?? 0})
            </Button>
            <Button variant="outline" render={<Link to="/manager/operations" />}>
              <ClipboardCheck className="h-4 w-4" />
              Closing Readiness
            </Button>
            <Button variant="outline" render={<Link to="/expenses" />}>
              Expenses
            </Button>
            <Button variant="outline" render={<Link to="/inventory" />}>
              Inventory & Stock
            </Button>
            <Button variant="outline" render={<Link to="/printing/queue" />}>
              Print Queue
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Actionable Attention Centre */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-primary" />
                Attention Centre
              </CardTitle>
              <CardDescription>
                Actionable operational exceptions requiring manager follow-up.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data || data.alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No active operational alerts for the selected outlet scope.
                </p>
              ) : (
                data.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge
                          status={
                            alert.severity === "critical"
                              ? "critical"
                              : alert.severity === "warning"
                                ? "warning"
                                : "info"
                          }
                          label={alert.category}
                        />
                        <span className="text-sm font-medium">{alert.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {alert.detail}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      render={<Link to={alert.targetRoute} />}
                    >
                      Open
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* Staff on Verified Active Shifts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-primary" />
                Staff on Active Shifts
              </CardTitle>
              <CardDescription>
                Verified open register shifts (never inferred from login sessions).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data || data.staffOnDuty.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No open register shifts right now.
                </p>
              ) : (
                data.staffOnDuty.map((shift) => (
                  <div
                    key={shift.shiftId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">{shift.name}</span>
                        <Badge variant="outline">{shift.role}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {shift.outletName} · Float{" "}
                        {formatPaisaToNpr(shift.openingFloatPaisa)}
                      </p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(shift.openedAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

        {/* Payment Method Breakdown */}
        {data && data.paymentBreakdown.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Today&apos;s Settled Collections by Method
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {data.paymentBreakdown.map((item) => (
                <div
                  key={item.method}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <span className="text-sm font-medium capitalize">
                    {item.method.replace(/_/g, " ")}
                  </span>
                  <span className="text-sm font-semibold">
                    {formatPaisaToNpr(item.amountPaisa)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </AppSidebarLayout>
  );
}
