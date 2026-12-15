import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Printer,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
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
  downloadCashierShiftDocument,
  fetchCashierDashboard,
} from "../api/cashier.api";

export default function CashierDashboardPage() {
  const { user, tenant } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role, tenant?.capabilities);

  const dashboardQuery = useQuery({
    queryKey: ["cashier", "dashboard"],
    queryFn: ({ signal }) => fetchCashierDashboard(undefined, signal),
    refetchInterval: 30_000,
  });

  const data = dashboardQuery.data;

  const handleExport = (format: "pdf" | "xlsx") => {
    void notify.promise(downloadCashierShiftDocument(format), {
      loading: `Generating ${format.toUpperCase()} shift summary...`,
      success: `Shift ${format.toUpperCase()} downloaded`,
      error: "Unable to export shift summary",
    });
  };

  return (
    <AppSidebarLayout
      navGroups={navGroups}
      badgeLabel={data?.outlet?.name ?? tenant?.name ?? "Cashier Workspace"}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow={
            data?.activeShift
              ? `Shift Open · ${data.activeShift.slug}`
              : "Cashier Workspace · Shift Closed"
          }
          title="Cashier Operational Dashboard"
          description={
            data
              ? `Business Date ${data.businessDate} · ${data.outlet?.name ?? "Assigned Outlet"}`
              : "Manage your active shift, POS terminal, cash register, and recent orders."
          }
          actions={
            <div className="flex flex-wrap gap-2">
              <Button render={<Link to="/pos/terminal" />}>
                <Receipt className="h-4 w-4" />
                Open POS Terminal
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleExport("pdf")}
              >
                <FileText className="h-4 w-4" />
                Shift PDF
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

        {/* Primary Shift KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Shift Sales"
            value={data ? formatPaisaToNpr(data.kpis.shiftSalesPaisa) : "—"}
            hint={`${data?.kpis.completedOrders ?? 0} completed orders`}
            icon={CreditCard}
          />
          <StatCard
            label="Expected Register Cash"
            value={data ? formatPaisaToNpr(data.kpis.expectedCashPaisa) : "—"}
            hint={
              data?.activeShift
                ? `Float: ${formatPaisaToNpr(data.activeShift.openingFloatPaisa)}`
                : "No open shift"
            }
            icon={Wallet}
          />
          <StatCard
            label="Cash vs Digital"
            value={
              data ? formatPaisaToNpr(data.kpis.cashCollectionsPaisa) : "—"
            }
            hint={`Digital: ${data ? formatPaisaToNpr(data.kpis.digitalCollectionsPaisa) : "—"}`}
            icon={ShoppingBag}
          />
          <StatCard
            label="Pending & Held"
            value={`${data?.kpis.heldOrdersCount ?? 0} held`}
            hint={`Pending digital: ${data ? formatPaisaToNpr(data.kpis.pendingPaymentPaisa) : "—"}`}
            icon={Clock}
          />
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Cashier Quick Actions</CardTitle>
            <CardDescription>
              Touch-friendly shortcuts for counter orders, register movements, and receipts.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            <Button render={<Link to="/pos/terminal" />}>
              <Receipt className="h-4 w-4" />
              POS Register
            </Button>
            <Button variant="outline" render={<Link to="/cashier/register" />}>
              <Wallet className="h-4 w-4" />
              Cash Register &amp; Shift
            </Button>
            <Button variant="outline" render={<Link to="/pos/tables" />}>
              <UtensilsCrossed className="h-4 w-4" />
              Table Map
            </Button>
            <Button variant="outline" render={<Link to="/printing/queue" />}>
              <Printer className="h-4 w-4" />
              Print Queue ({data?.kpis.failedPrintJobsCount ?? 0} failed)
            </Button>
            <Button variant="outline" render={<Link to="/customers" />}>
              <Users className="h-4 w-4" />
              Customers
            </Button>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Operational Alerts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <AlertTriangle className="h-4 w-4 text-primary" />
                Operational Alerts
              </CardTitle>
              <CardDescription>
                Shift status, pending digital verifications, and print queue alerts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!data || data.alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No active operational alerts for your shift.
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
                          status={alert.severity}
                          label={alert.severity}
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

          {/* Recent Outlet Orders */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent Orders</CardTitle>
              <CardDescription>
                Latest orders at {data?.outlet?.name ?? "your outlet"}.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {!data || data.recentOrders.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No recent orders recorded yet.
                </p>
              ) : (
                data.recentOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/pos/orders/${order.orderId}`}
                          className="text-sm font-medium hover:underline"
                        >
                          {order.orderNumber}
                        </Link>
                        <StatusBadge status={order.status} label={order.status} />
                      </div>
                      <p className="text-xs text-muted-foreground capitalize">
                        {order.orderType.replace(/_/g, " ")}
                        {order.paymentMethod ? ` · ${order.paymentMethod}` : ""}
                      </p>
                    </div>
                    <span className="text-sm font-semibold">
                      {formatPaisaToNpr(order.totalPaisa)}
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppSidebarLayout>
  );
}
