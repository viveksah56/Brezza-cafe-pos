import { notify } from "@/lib/notifications/notification";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Building2,
  ExternalLink,
  LayoutGrid,
  LayoutList,
  Plus,
  RefreshCw,
  Search,
  Settings2,
} from "lucide-react";
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Link, useNavigate } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { AppPagination } from "@/components/shared/pagination";
import { TableActionButton } from "@/components/shared/data-table/table-action-button";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import {
  type ColumnDef,
  DataTable,
} from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context";
import { useListQueryState } from "@/hooks/use-list-query-state";
import {
  fetchAdminCafesPage,
  type AdminCafeSummary,
} from "../api/admin-cafes.api";
import { formatTimestamp } from "../utils/device-formatters";

const OnboardCafeDialog = lazy(() =>
  import("../components/onboard-cafe-dialog").then((m) => ({
    default: m.OnboardCafeDialog,
  })),
);

const SubscriptionSheet = lazy(() =>
  import("../components/subscription-sheet").then((m) => ({
    default: m.SubscriptionSheet,
  })),
);

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  { value: "trial", label: "Trial" },
  { value: "active", label: "Active" },
  { value: "past_due", label: "Past Due" },
  { value: "suspended", label: "Suspended" },
  { value: "cancelled", label: "Cancelled" },
];

const PLAN_OPTIONS = [
  { value: "all", label: "All plans" },
  { value: "starter", label: "Starter" },
  { value: "pro", label: "Pro" },
  { value: "enterprise", label: "Enterprise" },
];

export function CafesSubscriptionsPage() {
  const navigate = useNavigate();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const list = useListQueryState<
    "name" | "planId" | "status" | "createdAt",
    { status: string; planId: string }
  >({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
    defaultFilters: { status: "all", planId: "all" },
    debounceMs: 300,
    syncUrl: true,
  });
  const [viewMode, setViewMode] = useState<"list" | "cards">("list");

  const [onboardOpen, setOnboardOpen] = useState(false);
  const [selectedCafe, setSelectedCafe] = useState<AdminCafeSummary | null>(
    null,
  );
  const [sheetOpen, setSheetOpen] = useState(false);

  const cafesQuery = useQuery({
    queryKey: ["admin-cafes", list.queryParams],
    queryFn: ({ signal }) =>
      fetchAdminCafesPage(
        {
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch,
          status: list.filters.status,
          planId: list.filters.planId,
          sortBy: list.sortBy,
          sortOrder: list.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });

  const cafes = cafesQuery.data?.items ?? [];
  const totalItems = cafesQuery.data?.pagination.totalItems ?? 0;

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Platform Operations"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Platform Operations"
          title="Cafés & Subscriptions"
          description="Onboard new cafés, assign subscription plans, track trials and renewals, and record subscription payments."
          actions={
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  notify.promise(cafesQuery.refetch(), {
                    loading: "Refreshing cafés...",
                    success: "Cafés list updated",
                    error: "Failed to refresh cafés",
                  });
                }}
                disabled={cafesQuery.isFetching}
                className="gap-2 rounded-full bg-background"
              >
                <span
                  className={cafesQuery.isFetching ? "animate-spin" : undefined}
                  aria-hidden="true"
                >
                  <RefreshCw className="size-4" />
                </span>
                <span>Refresh</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setOnboardOpen(true)}
                className="gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Onboard Café</span>
              </Button>
            </>
          }
        />

        {/* Filters + View Switcher */}
        <section
          aria-label="Café filters"
          className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 lg:flex-row lg:items-end"
        >
          <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TextField
              label="Search"
              icon={Search}
              value={list.search}
              onChange={(e) => list.setSearch(e.target.value)}
              placeholder="Café name, owner, or PAN/VAT"
            />
            <SelectField
              label="Account Status"
              options={STATUS_OPTIONS}
              value={list.filters.status ?? "all"}
              onValueChange={(v) => list.setFilter("status", v)}
            />
            <SelectField
              label="Plan"
              options={PLAN_OPTIONS}
              value={list.filters.planId ?? "all"}
              onValueChange={(v) => list.setFilter("planId", v)}
            />
          </div>
          <div
            role="group"
            aria-label="View mode"
            className="inline-flex shrink-0 items-center self-start rounded-full border border-border bg-muted/50 p-1 lg:self-end"
          >
            <Button
              type="button"
              size="sm"
              variant={viewMode === "list" ? "default" : "ghost"}
              aria-pressed={viewMode === "list"}
              onClick={() => setViewMode("list")}
              className="min-h-10 gap-1.5 rounded-full px-3.5"
            >
              <LayoutList className="size-4" aria-hidden="true" />
              <span>List</span>
            </Button>
            <Button
              type="button"
              size="sm"
              variant={viewMode === "cards" ? "default" : "ghost"}
              aria-pressed={viewMode === "cards"}
              onClick={() => setViewMode("cards")}
              className="min-h-10 gap-1.5 rounded-full px-3.5"
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
              <span>Cards</span>
            </Button>
          </div>
        </section>

        {cafesQuery.isError ? (
          <Alert variant="destructive" role="alert">
            <AlertTitle>Unable to load cafés</AlertTitle>
            <AlertDescription>
              {(cafesQuery.error as Error)?.message ||
                "Platform Admin role required."}
            </AlertDescription>
          </Alert>
        ) : null}

        {cafesQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </div>
        ) : cafes.length === 0 ? (
          <section className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card p-8 text-center">
            <Building2
              className="size-8 text-muted-foreground"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="text-title-md text-foreground">No cafés found</p>
              <p className="text-body-sm text-muted-foreground">
                Onboard your first café or adjust your filters.
              </p>
            </div>
          </section>
        ) : (
          <>
            {viewMode === "cards" ? (
              <section
                aria-label="Cafés card view"
                className="space-y-4"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {cafes.map((cafe) => (
                    <article
                      key={cafe.slug}
                      onClick={() => navigate(`/admin/cafes/${cafe.slug}`)}
                      className="group cursor-pointer space-y-3 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/50 hover:bg-muted/20"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <Link
                            to={`/admin/cafes/${cafe.slug}`}
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex max-w-full items-center gap-1.5 truncate text-title-md text-foreground group-hover:text-primary-ink group-hover:underline"
                          >
                            <span className="truncate">{cafe.name}</span>
                            <ExternalLink className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />
                          </Link>
                          <p className="truncate text-body-sm text-muted-foreground">
                            {cafe.owner?.name ?? "No owner"} ·{" "}
                            {cafe.counts.outlets} branches · {cafe.counts.devices}{" "}
                            devices
                          </p>
                        </div>
                        <StatusBadge status={cafe.status} className="shrink-0" />
                      </div>

                      <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                        <span className="text-label-md text-foreground capitalize">
                          {cafe.planId} plan
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCafe(cafe);
                              setSheetOpen(true);
                            }}
                            className="min-h-10 rounded-full"
                          >
                            Manage
                          </Button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="rounded-xl border border-border bg-card">
                  <AppPagination
                    page={list.page}
                    pageSize={list.pageSize}
                    totalItems={totalItems}
                    isFetching={cafesQuery.isFetching}
                    onPageChange={list.setPage}
                    onPageSizeChange={list.setPageSize}
                  />
                </div>
              </section>
            ) : (
              <CafesDataTable
                cafes={cafes}
                page={list.page}
                pageSize={list.pageSize}
                totalItems={totalItems}
                isFetching={cafesQuery.isFetching}
                onPageChange={list.setPage}
                onPageSizeChange={list.setPageSize}
                onManage={(cafe) => {
                  setSelectedCafe(cafe);
                  setSheetOpen(true);
                }}
              />
            )}
          </>
        )}
      </div>

      {onboardOpen ? (
        <Suspense fallback={null}>
          <OnboardCafeDialog open={onboardOpen} onOpenChange={setOnboardOpen} />
        </Suspense>
      ) : null}

      {sheetOpen ? (
        <Suspense fallback={null}>
          <SubscriptionSheet
            cafe={selectedCafe}
            open={sheetOpen}
            onOpenChange={setSheetOpen}
          />
        </Suspense>
      ) : null}
    </AppSidebarLayout>
  );
}

function CafesDataTable({
  cafes,
  page,
  pageSize,
  totalItems,
  isFetching,
  onPageChange,
  onPageSizeChange,
  onManage,
}: {
  cafes: readonly AdminCafeSummary[];
  page: number;
  pageSize: number;
  totalItems: number;
  isFetching: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onManage: (cafe: AdminCafeSummary) => void;
}) {
  const columns = useMemo<ColumnDef<AdminCafeSummary>[]>(
    () => [
      {
        id: "name",
        header: "Café",
        accessorKey: "name",
        cell: ({ row: { original: cafe } }) => (
          <div className="flex flex-col">
            <Link
              to={`/admin/cafes/${cafe.slug}`}
              className="font-medium text-foreground hover:text-primary-ink hover:underline"
            >
              {cafe.name}
            </Link>
            {cafe.panVatNo ? (
              <span className="text-body-sm text-muted-foreground tabular-nums">
                PAN/VAT: {cafe.panVatNo}
              </span>
            ) : null}
          </div>
        ),
      },
      {
        id: "owner",
        header: "Owner",
        accessorFn: (cafe) => cafe.owner?.name ?? "",
        cell: ({ row: { original: cafe } }) => (
          <div className="flex flex-col">
            <span className="text-foreground">{cafe.owner?.name ?? "—"}</span>
            <span className="text-body-sm text-muted-foreground">
              {cafe.owner?.email ?? ""}
            </span>
          </div>
        ),
      },
      {
        id: "planId",
        header: "Plan",
        accessorKey: "planId",
        cell: ({ row: { original: cafe } }) => (
          <span className="whitespace-nowrap capitalize text-foreground">
            {cafe.planId}
          </span>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cell: ({ row: { original: cafe } }) => (
          <StatusBadge status={cafe.status} />
        ),
      },
      {
        id: "usage",
        header: "Branches / Devices",
        accessorFn: (cafe) => cafe.counts.outlets + cafe.counts.devices,
        cell: ({ row: { original: cafe } }) => (
          <span className="text-muted-foreground tabular-nums">
            {cafe.counts.outlets} branches · {cafe.counts.devices} devices
          </span>
        ),
      },
      {
        id: "renewal",
        header: "Trial / Renewal",
        accessorFn: (cafe) => cafe.subscriptionEndsAt ?? cafe.trialEndsAt ?? "",
        cell: ({ row: { original: cafe } }) => (
          <span className="text-body-sm text-muted-foreground tabular-nums">
            {cafe.subscriptionEndsAt
              ? `Renews ${formatTimestamp(cafe.subscriptionEndsAt)}`
              : cafe.trialEndsAt
                ? `Trial ends ${formatTimestamp(cafe.trialEndsAt)}`
                : "—"}
          </span>
        ),
      },
      {
        id: "actions",
        header: <span className="block text-right">Actions</span>,
        enableSorting: false,
        cell: ({ row: { original: cafe } }) => (
          <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
            <TableActionButton
              icon={Settings2}
              label={`Manage ${cafe.name}`}
              onClick={() => onManage(cafe)}
            />
          </div>
        ),
      },
    ],
    [onManage],
  );

  const navigate = useNavigate();

  return (
    <div className="overflow-x-auto">
      <DataTable
        caption="Cafés and subscriptions"
        mode="server"
        data={cafes}
        columns={columns}
        getRowId={(cafe) => cafe.slug}
        onRowClick={(cafe) => navigate(`/admin/cafes/${cafe.slug}`)}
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
      />
    </div>
  );
}

export default CafesSubscriptionsPage;
