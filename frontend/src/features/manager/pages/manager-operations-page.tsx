import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  CheckCircle2,
  CircleAlert,
  FileSpreadsheet,
  FileText,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { PageHeader } from "@/components/shared/saas/page-header";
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
  downloadManagerOperationsDocument,
  fetchManagerOperations,
  fetchManagerOutlets,
} from "../api/manager.api";

export default function ManagerOperationsPage() {
  const { user, tenant } = useAuth();
  const navGroups = getWorkspaceNavGroups(user?.role, tenant?.capabilities);

  const operationsQuery = useQuery({
    queryKey: ["manager", "operations"],
    queryFn: ({ signal }) => fetchManagerOperations(undefined, signal),
  });

  const outletsQuery = useQuery({
    queryKey: ["manager", "outlets"],
    queryFn: ({ signal }) => fetchManagerOutlets(signal),
  });

  const ops = operationsQuery.data;
  const outlets = outletsQuery.data ?? [];

  const handleExport = (format: "pdf" | "xlsx") => {
    void notify.promise(downloadManagerOperationsDocument(format), {
      loading: `Generating ${format.toUpperCase()} closing report...`,
      success: `Closing summary ${format.toUpperCase()} downloaded`,
      error: "Failed to export closing summary",
    });
  };

  return (
    <AppSidebarLayout
      navGroups={navGroups}
      badgeLabel={tenant?.name ?? "Daily Operations"}
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Daily Operations · Closing Readiness"
          title="Daily Operations & Closing Readiness"
          description="Verify open orders, active kitchen tickets, open cash shifts, and sync conflicts before end-of-day closing."
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleExport("pdf")}
              >
                <FileText className="size-4" aria-hidden="true" />
                Export PDF
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleExport("xlsx")}
              >
                <FileSpreadsheet className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void operationsQuery.refetch();
                  void outletsQuery.refetch();
                }}
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Refresh
              </Button>
            </div>
          }
        />

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">End-of-Day Closing Checklist</CardTitle>
              <CardDescription>
                Authoritative live readiness checks across your assigned outlets.
              </CardDescription>
            </div>
            {ops && (
              <StatusBadge
                status={ops.closingReady ? "ready" : "warning"}
                label={ops.closingReady ? "Closing Ready" : "Action Needed"}
              />
            )}
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2">
            {(ops?.checks ?? []).map((check) => (
              <div
                key={check.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
              >
                <div className="flex items-center gap-3">
                  {check.ready ? (
                    <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden="true" />
                  ) : (
                    <CircleAlert className="size-5 shrink-0 text-warning" aria-hidden="true" />
                  )}
                  <div>
                    <div className="text-sm font-medium">{check.label}</div>
                    <div className="text-xs text-muted-foreground">
                      {check.count === 0
                        ? "Clear"
                        : `${check.count} item(s) requiring attention`}
                    </div>
                  </div>
                </div>
                <Button size="sm" variant="outline" render={<Link to={check.targetRoute} />}>
                  Inspect
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Authorized Outlets</CardTitle>
            <CardDescription>
              Live branch operational status scoped to your role and outlet assignment.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {outlets.map((outlet) => (
              <div
                key={outlet.outletId}
                className="space-y-2 rounded-lg border border-border p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="font-medium">{outlet.name}</div>
                  <StatusBadge
                    status={outlet.openShifts > 0 ? "active" : "inactive"}
                    label={`${outlet.openShifts} open shift(s)`}
                  />
                </div>
                <div className="text-xs text-muted-foreground">
                  {outlet.address ?? "Authorized café branch"}
                </div>
                <div className="flex items-center justify-between pt-1 text-sm">
                  <span>Today Net Sales</span>
                  <span className="breeze-money font-semibold">
                    {formatPaisaToNpr(outlet.todayNetSalesPaisa)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Open Orders: {outlet.openOrders}</span>
                  <span>Low Stock: {outlet.lowStockAlerts}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppSidebarLayout>
  );
}
