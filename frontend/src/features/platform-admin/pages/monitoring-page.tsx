import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Building2,
  Cpu,
  Database,
  Laptop,
  LifeBuoy,
  RefreshCw,
  Server,
} from "lucide-react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { formatTimestamp } from "@/features/platform-admin/utils/device-formatters";
import { notify } from "@/lib/notifications/notification";
import { fetchPlatformMonitoring } from "../api/admin-monitoring.api";

export default function MonitoringPage() {
  const { user, tenant } = useAuth();

  const monitoringQuery = useQuery({
    queryKey: ["platform-monitoring"],
    queryFn: fetchPlatformMonitoring,
  });

  const m = monitoringQuery.data;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, tenant?.capabilities)}
      badgeLabel="Platform Monitoring"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Platform Operations"
          title="System Monitoring & Telemetry"
          description="Live measured API, PostgreSQL, synchronization conflict, and background job health."
          actions={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                notify.promise(monitoringQuery.refetch(), {
                  loading: "Refreshing telemetry...",
                  success: "Telemetry updated",
                  error: "Failed to fetch telemetry",
                })
              }
              disabled={monitoringQuery.isFetching}
              className="min-h-10 gap-2 rounded-full"
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          }
        />

        {monitoringQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        ) : m ? (
          <>
            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="PostgreSQL Latency"
                value={`${m.services.postgres.latencyMs} ms`}
                hint={`Status: ${m.services.postgres.status}`}
                icon={Database}
                iconTone="primary"
              />
              <StatCard
                label="API Uptime"
                value={`${m.uptimeSeconds}s`}
                hint={`${m.environment} · ${m.nodeVersion}`}
                icon={Server}
                iconTone="tertiary"
              />
              <StatCard
                label="Process Memory"
                value={`${m.memory.heapUsedMb} MB`}
                hint={`RSS: ${m.memory.rssMb} MB`}
                icon={Cpu}
                iconTone="secondary"
              />
              <StatCard
                label="Sync & Job Issues"
                value={m.counts.syncConflictsOpen + m.counts.paymentJobsFailed}
                hint={`${m.counts.syncConflictsOpen} conflicts · ${m.counts.paymentJobsFailed} dead-letter jobs`}
                icon={Activity}
                iconTone="warning"
              />
            </section>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="space-y-3 rounded-xl border border-border bg-card p-5 lg:col-span-6">
                <h2 className="text-title-lg text-foreground">
                  Service Health
                </h2>
                <ul className="divide-y divide-border rounded-lg border border-border text-body-sm">
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="font-medium">Express 5 API</span>
                    <StatusBadge status={m.services.api.status} />
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="font-medium">
                      PostgreSQL ({m.services.postgres.latencyMs} ms)
                    </span>
                    <StatusBadge status={m.services.postgres.status} />
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="font-medium">Redis Cache / Queue</span>
                    <StatusBadge status={m.services.redis.status} />
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="font-medium">Transactional Email Provider</span>
                    <StatusBadge status={m.services.email.status} />
                  </li>
                </ul>
                <p className="text-body-sm text-muted-foreground tabular-nums">
                  Collected at: {formatTimestamp(m.collectedAt)}
                </p>
              </section>

              <section className="space-y-3 rounded-xl border border-border bg-card p-5 lg:col-span-6">
                <h2 className="text-title-lg text-foreground">
                  Platform Resource Footprint
                </h2>
                <ul className="divide-y divide-border rounded-lg border border-border text-body-sm">
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Building2 className="size-4" aria-hidden="true" />
                      Active / Total Tenants
                    </span>
                    <span className="font-medium tabular-nums">
                      {m.counts.activeTenants} / {m.counts.tenantsTotal}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Server className="size-4" aria-hidden="true" />
                      Registered Outlets
                    </span>
                    <span className="font-medium tabular-nums">
                      {m.counts.outletsTotal}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Laptop className="size-4" aria-hidden="true" />
                      Active Devices
                    </span>
                    <span className="font-medium tabular-nums">
                      {m.counts.devicesTotal}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <LifeBuoy className="size-4" aria-hidden="true" />
                      Open Support Cases
                    </span>
                    <span className="font-medium tabular-nums">
                      {m.counts.openSupportCases}
                    </span>
                  </li>
                </ul>
              </section>
            </div>
          </>
        ) : null}
      </div>
    </AppSidebarLayout>
  );
}
