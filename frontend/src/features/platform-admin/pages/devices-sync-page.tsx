import { notify } from "@/lib/notifications/notification";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { RefreshCw, Search, ShieldAlert } from "lucide-react";
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { TableActionButton } from "@/components/shared/data-table/table-action-button";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import {
  type ColumnDef,
  DataTable,
} from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { useListQueryState } from "@/hooks/use-list-query-state";
import { fetchAdminDevicesPage } from "../api/admin-devices.api";
import {
  formatTimestamp,
  getSyncStatusBadgeClass,
} from "../utils/device-formatters";

const DeviceDetailsSheet = lazy(() =>
  import("../components/device-details-sheet").then((m) => ({
    default: m.DeviceDetailsSheet,
  })),
);

const RevokeDeviceDialog = lazy(() =>
  import("../components/revoke-device-dialog").then((m) => ({
    default: m.RevokeDeviceDialog,
  })),
);

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "online", label: "Online" },
  { value: "delayed", label: "Delayed" },
  { value: "error", label: "Error" },
  { value: "offline", label: "Offline" },
  { value: "revoked", label: "Revoked" },
];

export function DevicesSyncPage() {
  const navigate = useNavigate();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const list = useListQueryState<
    "name" | "syncStatus" | "lastSeenAt" | "createdAt",
    { tenantSlug: string; outletSlug: string; status: string }
  >({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "lastSeenAt",
    defaultSortOrder: "desc",
    defaultFilters: { tenantSlug: "all", outletSlug: "all", status: "all" },
    debounceMs: 300,
    syncUrl: true,
  });

  const [selectedDeviceSlug, setSelectedDeviceSlug] = useState<string | null>(
    null,
  );
  const [sheetOpen, setSheetOpen] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState<{
    slug: string;
    name: string;
    tenantName: string;
  } | null>(null);
  const [revokeOpen, setRevokeOpen] = useState(false);

  const devicesQuery = useQuery({
    queryKey: ["admin-devices", list.queryParams],
    queryFn: ({ signal }) =>
      fetchAdminDevicesPage(
        {
          page: list.page,
          pageSize: list.pageSize,
          tenantSlug: list.filters.tenantSlug,
          outletSlug: list.filters.outletSlug,
          status: list.filters.status,
          search: list.debouncedSearch,
          sortBy: list.sortBy,
          sortOrder: list.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });

  const tenantOptions = [
    { value: "all", label: "All cafés" },
    ...(devicesQuery.data?.filters.tenants.map((t) => ({
      value: t.slug,
      label: t.name,
    })) ?? []),
  ];

  const outletOptions = [
    { value: "all", label: "All branches" },
    ...(devicesQuery.data?.filters.outlets.map((o) => ({
      value: o.slug,
      label: o.name,
    })) ?? []),
  ];

  const hasActiveFilters =
    (list.filters.tenantSlug ?? "all") !== "all" ||
    (list.filters.outletSlug ?? "all") !== "all" ||
    (list.filters.status ?? "all") !== "all" ||
    list.search.trim().length > 0;

  const resetFilters = () => list.resetFilters();

  const openDetails = (slug: string) => {
    setSelectedDeviceSlug(slug);
    setSheetOpen(true);
  };

  const devices = devicesQuery.data?.devices ?? [];
  const totalDevices = devicesQuery.data?.pagination.totalItems ?? 0;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Platform Operations"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Platform Operations"
          title="Devices & Sync"
          description="Find any café terminal, inspect pending orders and sync errors, or revoke a lost device."
          actions={
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                notify.promise(devicesQuery.refetch(), {
                  loading: "Refreshing devices...",
                  success: "Devices & sync status updated",
                  error: "Failed to refresh devices",
                });
              }}
              disabled={devicesQuery.isFetching}
              className="gap-2 rounded-full bg-background"
            >
              <span
                className={
                  devicesQuery.isFetching ? "animate-spin" : undefined
                }
                aria-hidden="true"
              >
                <RefreshCw className="size-4" />
              </span>
              <span>Refresh</span>
            </Button>
          }
        />

        {/* Filters */}
        <section
          aria-label="Terminal filters"
          className="grid grid-cols-1 gap-4 rounded-lg border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          <TextField
            label="Search"
            icon={Search}
            value={list.search}
            onChange={(e) => list.setSearch(e.target.value)}
            placeholder="Terminal, café, or branch"
          />

          <SelectField
            label="Café"
            options={tenantOptions}
            value={list.filters.tenantSlug ?? "all"}
            onValueChange={(val) => {
              list.setFilter("tenantSlug", val);
              list.setFilter("outletSlug", "all");
            }}
          />

          <SelectField
            label="Branch"
            options={outletOptions}
            value={list.filters.outletSlug ?? "all"}
            onValueChange={(val) => list.setFilter("outletSlug", val)}
          />

          <SelectField
            label="Sync Status"
            options={STATUS_OPTIONS}
            value={list.filters.status ?? "all"}
            onValueChange={(val) => list.setFilter("status", val)}
          />
        </section>

        {/* Error State */}
        {devicesQuery.isError && (
          <Alert variant="destructive" role="alert">
            <AlertTitle>Unable to load terminals</AlertTitle>
            <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
              <span>
                {(devicesQuery.error as Error)?.message ||
                  "Platform Admin role required to view cross-café terminals."}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => devicesQuery.refetch()}
                className="rounded-full bg-background text-foreground"
              >
                Retry
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Loading State */}
        {devicesQuery.isLoading ? (
          <section
            aria-busy="true"
            aria-label="Loading terminals"
            className="space-y-3 rounded-lg border border-border bg-card p-4"
          >
            <Skeleton className="h-10 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
            <Skeleton className="h-14 w-full rounded-md" />
          </section>
        ) : !devicesQuery.isError && devices.length === 0 ? (
          <section
            aria-live="polite"
            className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card px-6 py-12 text-center"
          >
            <p className="text-title-md text-foreground">
              No terminals match the current filters
            </p>
            <p className="text-body-md text-muted-foreground">
              Try clearing your search or selecting a different café, branch, or
              sync status.
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={resetFilters}
                className="rounded-full"
              >
                Reset Filters
              </Button>
            )}
          </section>
        ) : !devicesQuery.isError ? (
          <>
            {/* Mobile & Tablet Card List (< lg) */}
            <section
              aria-label="Terminal list"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden"
            >
              {devices.map((dev) => (
                <article
                  key={dev.slug}
                  tabIndex={0}
                  onClick={() => openDetails(dev.slug)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openDetails(dev.slug);
                    }
                  }}
                  className="cursor-pointer space-y-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-title-md text-foreground">
                        {dev.name}
                      </h2>
                      <p className="text-body-sm text-muted-foreground">
                        {dev.tenant.name} · {dev.outlet?.name ?? "Unassigned"}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className={`rounded-full px-2.5 py-0.5 text-label-sm capitalize ${getSyncStatusBadgeClass(dev.syncStatus)}`}
                    >
                      {dev.syncStatus}
                    </Badge>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 text-body-sm">
                    <div>
                      <dt className="text-muted-foreground">Pending Orders</dt>
                      <dd className="font-semibold text-foreground tabular-nums">
                        {dev.pendingOrdersCount}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">App Version</dt>
                      <dd className="text-foreground tabular-nums">
                        {dev.appVersion ? `v${dev.appVersion}` : "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Last Seen</dt>
                      <dd className="text-foreground tabular-nums">
                        {formatTimestamp(dev.lastSeenAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Last Sync</dt>
                      <dd className="text-foreground tabular-nums">
                        {formatTimestamp(dev.lastSyncAt)}
                      </dd>
                    </div>
                  </dl>

                  {!dev.revokedAt && (
                    <div
                      className="flex justify-end border-t border-border pt-3"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setRevokeTarget({
                            slug: dev.slug,
                            name: dev.name,
                            tenantName: dev.tenant.name,
                          });
                          setRevokeOpen(true);
                        }}
                        className="gap-1.5 rounded-full text-destructive-soft-foreground"
                      >
                        <ShieldAlert className="size-3.5" aria-hidden="true" />
                        <span>Revoke</span>
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </section>

            {/* Desktop Table (>= lg) */}
            <DevicesDataTable
              devices={devices}
              page={list.page}
              pageSize={list.pageSize}
              totalItems={totalDevices}
              isFetching={devicesQuery.isFetching}
              onPageChange={list.setPage}
              onPageSizeChange={list.setPageSize}
              onOpenDetails={openDetails}
              onRevoke={(dev) => {
                setRevokeTarget({
                  slug: dev.slug,
                  name: dev.name,
                  tenantName: dev.tenant.name,
                });
                setRevokeOpen(true);
              }}
            />
          </>
        ) : null}
      </div>

      {sheetOpen ? (
        <Suspense fallback={null}>
          <DeviceDetailsSheet
            slug={selectedDeviceSlug}
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            onRequestRevoke={(target) => {
              setRevokeTarget(target);
              setRevokeOpen(true);
            }}
          />
        </Suspense>
      ) : null}

      {revokeOpen ? (
        <Suspense fallback={null}>
          <RevokeDeviceDialog
            device={revokeTarget}
            open={revokeOpen}
            onOpenChange={setRevokeOpen}
          />
        </Suspense>
      ) : null}
    </AppSidebarLayout>
  );
}

function DevicesDataTable<
  TDev extends {
    slug: string;
    name: string;
    platform: string;
    appVersion: string | null;
    lastSeenAt: string | null;
    lastSyncAt: string | null;
    pendingOrdersCount: number;
    syncStatus: Parameters<typeof getSyncStatusBadgeClass>[0];
    revokedAt: string | null;
    tenant: { name: string };
    outlet: { name: string } | null;
  },
>({
  devices,
  page,
  pageSize,
  totalItems,
  isFetching,
  onPageChange,
  onPageSizeChange,
  onOpenDetails,
  onRevoke,
}: {
  devices: readonly TDev[];
  page: number;
  pageSize: number;
  totalItems: number;
  isFetching: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onOpenDetails: (slug: string) => void;
  onRevoke: (dev: TDev) => void;
}) {
  const columns = useMemo<ColumnDef<TDev>[]>(
    () => [
      {
        id: "tenant",
        header: "Café",
        accessorFn: (dev) => dev.tenant.name,
        cell: ({ row: { original: dev } }) => (
          <span className="font-medium text-foreground">{dev.tenant.name}</span>
        ),
      },
      {
        id: "outlet",
        header: "Branch",
        accessorFn: (dev) => dev.outlet?.name ?? "Unassigned",
        cell: ({ row: { original: dev } }) => (
          <span className="text-muted-foreground">
            {dev.outlet?.name ?? "Unassigned"}
          </span>
        ),
      },
      {
        id: "name",
        header: "Terminal",
        accessorKey: "name",
        cell: ({ row: { original: dev } }) => (
          <div className="flex flex-col">
            <span className="font-medium text-foreground">{dev.name}</span>
            <span className="text-body-sm text-muted-foreground capitalize">
              {dev.platform}
            </span>
          </div>
        ),
      },
      {
        id: "appVersion",
        header: "Version",
        accessorFn: (dev) => dev.appVersion ?? "",
        cell: ({ row: { original: dev } }) => (
          <span className="text-muted-foreground tabular-nums">
            {dev.appVersion ? `v${dev.appVersion}` : "—"}
          </span>
        ),
      },
      {
        id: "lastSeenAt",
        header: "Last Seen",
        accessorFn: (dev) => dev.lastSeenAt ?? "",
        cell: ({ row: { original: dev } }) => (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {formatTimestamp(dev.lastSeenAt)}
          </span>
        ),
      },
      {
        id: "lastSyncAt",
        header: "Last Sync",
        accessorFn: (dev) => dev.lastSyncAt ?? "",
        cell: ({ row: { original: dev } }) => (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {formatTimestamp(dev.lastSyncAt)}
          </span>
        ),
      },
      {
        id: "pendingOrdersCount",
        header: "Pending",
        accessorKey: "pendingOrdersCount",
        cell: ({ row: { original: dev } }) => (
          <span className="font-medium text-foreground tabular-nums">
            {dev.pendingOrdersCount}
          </span>
        ),
      },
      {
        id: "syncStatus",
        header: "Status",
        accessorKey: "syncStatus",
        cell: ({ row: { original: dev } }) => (
          <Badge
            variant="secondary"
            className={`rounded-full px-2.5 py-0.5 text-label-sm capitalize ${getSyncStatusBadgeClass(dev.syncStatus)}`}
          >
            {dev.syncStatus}
          </Badge>
        ),
      },
      {
        id: "actions",
        header: <span className="block text-right">Actions</span>,
        enableSorting: false,
        cell: ({ row: { original: dev } }) => (
          <div
            className="flex justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            {!dev.revokedAt ? (
              <TableActionButton
                icon={ShieldAlert}
                label={`Revoke ${dev.name}`}
                variant="destructive"
                onClick={() => onRevoke(dev)}
              />
            ) : null}
          </div>
        ),
      },
    ],
    [onRevoke],
  );

  return (
    <div className="hidden lg:block">
      <DataTable
        caption="Registered POS devices and sync status"
        mode="server"
        data={devices}
        columns={columns}
        getRowId={(dev) => dev.slug}
        pagination={{ pageIndex: Math.max(0, page - 1), pageSize }}
        onPaginationChange={(next) => {
          if (next.pageSize !== pageSize) {
            onPageSizeChange(next.pageSize);
          } else {
            onPageChange(next.pageIndex + 1);
          }
        }}
        rowCount={totalItems}
        isFetching={isFetching}
        onRowClick={(dev) => onOpenDetails(dev.slug)}
      />
    </div>
  );
}

export default DevicesSyncPage;
