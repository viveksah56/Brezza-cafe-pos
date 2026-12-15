import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Download,
  History,
  Laptop,
  ShieldCheck,
} from "lucide-react";
import { useDeferredValue, useMemo, useState, useTransition } from "react";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import {
  type ColumnDef,
  DataTable,
  type SortingState,
} from "@/components/shared/saas/data-table";
import { EmptyState } from "@/components/shared/saas/empty-state";
import { FilterBar } from "@/components/shared/saas/filter-bar";
import { LoadingState } from "@/components/shared/saas/loading-state";
import { PageContainer } from "@/components/shared/saas/page-container";
import { PageHeader } from "@/components/shared/saas/page-header";
import { SectionCard } from "@/components/shared/saas/section-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import { LoginDeviceAccessLog } from "@/features/staff/components/login-device-access-log";
import { useDebounce } from "@/hooks/use-debounce";
import { usePagination } from "@/hooks/use-pagination";
import { ApiError } from "@/lib/api/api-error";
import { queryKeys } from "@/lib/api/query-keys";
import {
  type AuditEventItem,
  exportAuditCsv,
  fetchAuditAlerts,
  fetchAuditEvents,
  updateAuditAlertStatus,
} from "../api/audit.api";
import { TamperSupportPanel } from "../components/tamper-support-panel";

type AuditTab = "tamper" | "events" | "alerts" | "devices";

export default function AuditSecurityPage() {
  const queryClient = useQueryClient();
  const { user, tenant } = useAuth();
  const capabilities = tenant?.capabilities;
  const [activeTab, setActiveTab] = useState<AuditTab>("tamper");
  const [isTabPending, startTabTransition] = useTransition();
  const [eventSearch, setEventSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const debouncedSearch = useDebounce(eventSearch, 250);
  const deferredSearch = useDeferredValue(debouncedSearch);
  const { pagination, setPagination, resetPage } = usePagination(15);

  const eventsQuery = useQuery({
    queryKey: queryKeys.audit.logs(
      { tenantId: tenant?.slug },
      { tab: "events", q: deferredSearch },
    ),
    queryFn: ({ signal }) =>
      fetchAuditEvents(
        { limit: 50, ...(deferredSearch ? { q: deferredSearch } : {}) },
        signal,
      ),
    enabled: activeTab === "events",
    placeholderData: (prev) => prev,
  });

  const filteredEvents = useMemo(
    () => eventsQuery.data ?? [],
    [eventsQuery.data],
  );

  const eventColumns = useMemo<ColumnDef<AuditEventItem>[]>(
    () => [
      {
        accessorKey: "auditId",
        header: "ID",
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            #{row.original.auditId}
          </span>
        ),
      },
      {
        accessorKey: "action",
        header: "Action",
        cell: ({ row }) => (
          <div>
            <p className="font-medium text-foreground">{row.original.action}</p>
            {row.original.reason ? (
              <p className="text-xs text-muted-foreground">
                {row.original.reason}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        accessorKey: "entity",
        header: "Entity",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.entity}
          </span>
        ),
      },
      {
        accessorKey: "role",
        header: "Role",
        cell: ({ row }) => (
          <span className="text-xs text-foreground">
            {row.original.role ?? "system"}
          </span>
        ),
      },
      {
        accessorKey: "severity",
        header: "Severity",
        cell: ({ row }) => (
          <StatusBadge
            status={row.original.severity}
            label={row.original.severity}
          />
        ),
      },
      {
        accessorKey: "hash",
        header: "Hash",
        enableSorting: false,
        cell: ({ row }) => (
          <span className="font-mono text-xs text-muted-foreground">
            {row.original.hash.slice(0, 10)}...
          </span>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Timestamp",
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {new Date(row.original.createdAt).toLocaleString()}
          </span>
        ),
      },
    ],
    [],
  );

  const alertsQuery = useQuery({
    queryKey: ["audit", "alerts", tenant?.slug],
    queryFn: () => fetchAuditAlerts(),
    enabled: activeTab === "alerts",
  });

  const alertMutation = useMutation({
    mutationFn: ({
      slug,
      status,
    }: {
      slug: string;
      status: "acknowledged" | "dismissed";
    }) => updateAuditAlertStatus(slug, status),
    onSuccess: () => {
      notify.success("Exception alert updated.");
      void queryClient.invalidateQueries({ queryKey: ["audit", "alerts"] });
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError ? err.message : "Unable to update alert.";
      notify.error(msg);
    },
  });

  const exportMutation = useMutation({
    mutationFn: () => exportAuditCsv({}),
    onSuccess: (blob) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `audit-export-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      notify.success("Audit CSV exported.");
    },
    onError: (err) => {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Audit CSV export requires plan entitlement.";
      notify.error(msg);
    },
  });

  const openAlertsCount = (alertsQuery.data ?? []).filter(
    (a) => a.status === "open",
  ).length;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role, capabilities)}
      badgeLabel="Security & Audit"
      headerTitle="Audit & Security"
    >
      <PageContainer>
        <PageHeader
          eyebrow="Audit & Loss Prevention"
          title="Audit Log & Loss Prevention"
          description="Immutable SHA-256 hash-chain verification, exception alerts & time-boxed support access"
          actions={
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px]"
              onClick={() => exportMutation.mutate()}
              disabled={exportMutation.isPending}
            >
              <Download className="mr-2 size-4" aria-hidden="true" />
              {exportMutation.isPending ? "Exporting..." : "Export Audit (CSV)"}
            </Button>
          }
        />

        <Tabs
          value={activeTab}
          onValueChange={(value) =>
            startTabTransition(() => setActiveTab(value as AuditTab))
          }
          aria-busy={isTabPending}
          className="space-y-6"
        >
          <TabsList className="!h-auto w-full flex-wrap justify-start gap-1 bg-muted/60 p-1 sm:w-fit">
            <TabsTrigger value="tamper" className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3">
              <ShieldCheck className="size-4" aria-hidden="true" />
              Tamper &amp; Support
            </TabsTrigger>
            <TabsTrigger value="events" className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3">
              <History className="size-4" aria-hidden="true" />
              Audit Events
            </TabsTrigger>
            <TabsTrigger value="alerts" className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3">
              <AlertTriangle className="size-4" aria-hidden="true" />
              Exception Alerts
              {openAlertsCount > 0 ? (
                <Badge className="ml-1 bg-warning-soft text-warning-soft-foreground">
                  {openAlertsCount}
                </Badge>
              ) : null}
            </TabsTrigger>
            <TabsTrigger value="devices" className="min-h-[40px] shrink-0 gap-2 whitespace-nowrap px-3">
              <Laptop className="size-4" aria-hidden="true" />
              Devices &amp; Sessions
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tamper" className="mt-0">
            <TamperSupportPanel />
          </TabsContent>

          <TabsContent value="events" className="mt-0 space-y-4">
            <SectionCard
              title="Immutable Audit Event Stream"
              description="Latest 50 SHA-256 chained events recorded for this café."
            >
              <div className="space-y-4">
                <FilterBar
                  searchValue={eventSearch}
                  onSearchChange={(val) => {
                    setEventSearch(val);
                    resetPage();
                  }}
                  searchPlaceholder="Filter by action, entity, role, or reason…"
                  searchLabel="Filter audit events"
                  hasActiveFilters={Boolean(eventSearch)}
                  onResetFilters={() => {
                    setEventSearch("");
                    resetPage();
                  }}
                />
                <DataTable
                  data={filteredEvents}
                  columns={eventColumns}
                  getRowId={(ev) => ev.slug}
                  pagination={pagination}
                  onPaginationChange={setPagination}
                  sorting={sorting}
                  onSortingChange={setSorting}
                  rowCount={filteredEvents.length}
                  isLoading={eventsQuery.isLoading}
                  error={eventsQuery.error instanceof Error ? eventsQuery.error : null}
                  onRetry={() => void eventsQuery.refetch()}
                  emptyMessage="No audit events recorded yet."
                  caption="Immutable Audit Event Stream"
                />
              </div>
            </SectionCard>
          </TabsContent>

          <TabsContent value="alerts" className="mt-0">
            <SectionCard
              title="Loss Prevention & Exception Alerts"
              description="Automated alerts for void spikes, cash variances, and PIN lockouts."
            >
              {alertsQuery.isLoading ? (
                <LoadingState label="Loading exception alerts…" rows={3} />
              ) : (alertsQuery.data?.length ?? 0) === 0 ? (
                <EmptyState
                  icon={AlertTriangle}
                  title="No exception alerts detected."
                  description="Automated loss prevention monitors are active."
                />
              ) : (
                <div className="space-y-2.5">
                  {alertsQuery.data?.map((alert) => (
                    <div
                      key={alert.slug}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background p-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {alert.title}
                          </span>
                          <StatusBadge
                            status={alert.status}
                            label={alert.status}
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {alert.summary}
                        </p>
                      </div>
                      {alert.status === "open" ? (
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              alertMutation.mutate({
                                slug: alert.slug,
                                status: "acknowledged",
                              })
                            }
                            disabled={alertMutation.isPending}
                          >
                            Acknowledge
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              alertMutation.mutate({
                                slug: alert.slug,
                                status: "dismissed",
                              })
                            }
                            disabled={alertMutation.isPending}
                          >
                            Dismiss
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </TabsContent>

          <TabsContent value="devices" className="mt-0">
            <LoginDeviceAccessLog />
          </TabsContent>
        </Tabs>
      </PageContainer>
    </AppSidebarLayout>
  );
}
