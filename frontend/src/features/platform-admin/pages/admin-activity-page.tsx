import { notify } from "@/lib/notifications/notification";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronDown,
  ChevronRight,
  History,
  RefreshCw,
  Search,
} from "lucide-react";
import { Fragment, useDeferredValue, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { EmptyState } from "@/components/shared/saas/empty-state";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context";
import { usePagination } from "@/hooks/use-pagination";
import {
  AUDIT_ACTION_OPTIONS,
  normalizeAuditAction,
} from "@/lib/audit-actions";
import { fetchAdminActivity } from "../api/admin-cafes.api";
import { formatTimestamp } from "../utils/device-formatters";

const SEVERITY_OPTIONS = [
  { value: "all", label: "All severities" },
  { value: "info", label: "Info" },
  { value: "notice", label: "Notice" },
  { value: "warning", label: "Warning" },
  { value: "critical", label: "Critical" },
];

export function AdminActivityPage() {
  const navigate = useNavigate();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const [severity, setSeverity] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const { pagination, setPagination } = usePagination(15);

  const activityQuery = useQuery({
    queryKey: ["admin-activity", severity, deferredSearch],
    queryFn: () =>
      fetchAdminActivity({
        severity,
        search: deferredSearch,
        limit: 80,
      }),
    enabled: isAuthenticated,
  });

  const logs = useMemo(
    () =>
      (activityQuery.data ?? []).filter((event) => {
        if (actionFilter === "all") return true;
        return normalizeAuditAction(event.action) === actionFilter;
      }),
    [activityQuery.data, actionFilter],
  );

  const pageCount = Math.max(1, Math.ceil(logs.length / pagination.pageSize));
  const safePageIndex = Math.min(pagination.pageIndex, pageCount - 1);
  const pageLogs = useMemo(() => {
    const start = safePageIndex * pagination.pageSize;
    return logs.slice(start, start + pagination.pageSize);
  }, [logs, safePageIndex, pagination.pageSize]);

  const allPageSelected =
    pageLogs.length > 0 && pageLogs.every((e) => selectedIds.has(e.slug));
  const somePageSelected =
    !allPageSelected && pageLogs.some((e) => selectedIds.has(e.slug));

  const toggleAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        for (const e of pageLogs) next.delete(e.slug);
      } else {
        for (const e of pageLogs) next.add(e.slug);
      }
      return next;
    });
  };

  const toggleRowSelection = (slug: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const toggleRowExpanded = (slug: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Governance & System"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Governance & System"
          title="Audit Log"
          description="Track who onboarded a café, changed a subscription plan, suspended an account, recorded a payment, started support access, or revoked a terminal."
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                notify.promise(activityQuery.refetch(), {
                  loading: "Refreshing audit log...",
                  success: "Audit log updated",
                  error: "Failed to refresh audit log",
                });
              }}
              disabled={activityQuery.isFetching}
              className="min-h-10 gap-2 rounded-full bg-card"
            >
              <span
                className={
                  activityQuery.isFetching ? "animate-spin" : undefined
                }
                aria-hidden="true"
              >
                <RefreshCw className="size-4" />
              </span>
              <span>Refresh</span>
            </Button>
          }
        />

        <section
          aria-label="Activity filters"
          className="grid grid-cols-1 gap-4 rounded-xl bg-card p-4 shadow-xs sm:grid-cols-3"
        >
          <TextField
            label="Search"
            icon={Search}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPagination({ ...pagination, pageIndex: 0 });
            }}
            placeholder="Action, actor name, entity, or reason"
          />
          <SelectField
            label="Action"
            options={AUDIT_ACTION_OPTIONS}
            value={actionFilter}
            onValueChange={(val) => {
              setActionFilter(val);
              setPagination({ ...pagination, pageIndex: 0 });
            }}
          />
          <SelectField
            label="Severity"
            options={SEVERITY_OPTIONS}
            value={severity}
            onValueChange={(val) => {
              setSeverity(val);
              setPagination({ ...pagination, pageIndex: 0 });
            }}
          />
        </section>

        {selectedIds.size > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary-soft px-4 py-3 text-body-sm text-primary-ink">
            <span>
              <strong>{selectedIds.size}</strong> audit event
              {selectedIds.size === 1 ? "" : "s"} selected
            </span>
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedIds(new Set())}
              className="min-h-10 rounded-full bg-card"
            >
              Clear Selection
            </Button>
          </div>
        ) : null}

        {activityQuery.isError ? (
          <Alert variant="destructive" role="alert">
            <AlertTitle>Unable to load audit log</AlertTitle>
            <AlertDescription>
              {(activityQuery.error as Error)?.message ||
                "Platform Admin role required."}
            </AlertDescription>
          </Alert>
        ) : null}

        {activityQuery.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-16 w-full rounded-xl" />
            <Skeleton className="h-16 w-full rounded-xl" />
          </div>
        ) : logs.length === 0 ? (
          <EmptyState
            icon={History}
            title="No matching audit events"
            description="Try clearing the search query or severity filter."
          />
        ) : (
          <section className="overflow-hidden rounded-xl bg-card shadow-xs">
            <div className="table-scroll">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        aria-label="Select all audit events on page"
                        checked={allPageSelected}
                        ref={(el) => {
                          if (el) el.indeterminate = somePageSelected;
                        }}
                        onChange={toggleAllOnPage}
                        className="size-4 cursor-pointer rounded accent-primary"
                      />
                    </TableHead>
                    <TableHead className="w-12">
                      <span className="sr-only">Expand</span>
                    </TableHead>
                    <TableHead>Action</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Café / Scope</TableHead>
                    <TableHead>Actor</TableHead>
                    <TableHead className="text-right">Timestamp</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pageLogs.map((event) => {
                    const isSelected = selectedIds.has(event.slug);
                    const isExpanded = expandedIds.has(event.slug);
                    return (
                      <Fragment key={event.slug}>
                        <TableRow
                          data-state={isSelected ? "selected" : undefined}
                        >
                          <TableCell>
                            <input
                              type="checkbox"
                              aria-label={`Select audit event ${event.slug}`}
                              checked={isSelected}
                              onChange={() => toggleRowSelection(event.slug)}
                              className="size-4 cursor-pointer rounded accent-primary"
                            />
                          </TableCell>
                          <TableCell>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={
                                isExpanded
                                  ? "Collapse event details"
                                  : "Expand event details"
                              }
                              aria-expanded={isExpanded}
                              onClick={() => toggleRowExpanded(event.slug)}
                              className="size-10 rounded-full"
                            >
                              {isExpanded ? (
                                <ChevronDown
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ChevronRight
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              )}
                            </Button>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-0.5">
                              <span className="font-mono text-label-md text-foreground">
                                {normalizeAuditAction(event.action)}
                              </span>
                              {event.reason ? (
                                <p className="max-w-xs truncate text-body-sm text-muted-foreground">
                                  {event.reason}
                                </p>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={event.severity} />
                          </TableCell>
                          <TableCell>
                            <span className="text-body-sm text-foreground">
                              {event.tenant?.name ?? "Platform"}
                            </span>
                          </TableCell>
                          <TableCell>
                            {event.actor ? (
                              <div className="text-body-sm">
                                <p className="font-medium text-foreground">
                                  {event.actor.name}
                                </p>
                                <p className="capitalize text-muted-foreground">
                                  {event.actor.role.replaceAll("_", " ")}
                                </p>
                              </div>
                            ) : (
                              <span className="text-body-sm text-muted-foreground">
                                System
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="text-right text-body-sm text-muted-foreground tabular-nums">
                            {formatTimestamp(event.createdAt)}
                          </TableCell>
                        </TableRow>
                        {isExpanded ? (
                          <TableRow className="bg-muted/40 hover:bg-muted/40">
                            <TableCell colSpan={7} className="p-4">
                              <div className="grid grid-cols-1 gap-3 text-body-sm sm:grid-cols-3">
                                <div>
                                  <span className="text-label-md text-muted-foreground">
                                    Entity
                                  </span>
                                  <p className="mt-0.5 font-mono text-foreground">
                                    {event.entity}
                                    {event.entitySlug
                                      ? ` (${event.entitySlug})`
                                      : ""}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-label-md text-muted-foreground">
                                    Event ID
                                  </span>
                                  <p className="mt-0.5 font-mono text-foreground">
                                    {event.slug}
                                  </p>
                                </div>
                                <div>
                                  <span className="text-label-md text-muted-foreground">
                                    Reason / Detail
                                  </span>
                                  <p className="mt-0.5 text-foreground">
                                    {event.reason ?? "—"}
                                  </p>
                                </div>
                                {event.before || event.after ? (
                                  <div className="grid grid-cols-1 gap-3 sm:col-span-3 sm:grid-cols-2">
                                    {event.before ? (
                                      <div className="rounded-lg bg-card p-3">
                                        <Badge
                                          variant="outline"
                                          className="mb-1.5"
                                        >
                                          Before
                                        </Badge>
                                        <pre className="overflow-x-auto font-mono text-xs text-muted-foreground">
                                          {JSON.stringify(
                                            event.before,
                                            null,
                                            2,
                                          )}
                                        </pre>
                                      </div>
                                    ) : null}
                                    {event.after ? (
                                      <div className="rounded-lg bg-card p-3">
                                        <Badge
                                          variant="outline"
                                          className="mb-1.5"
                                        >
                                          After
                                        </Badge>
                                        <pre className="overflow-x-auto font-mono text-xs text-foreground">
                                          {JSON.stringify(event.after, null, 2)}
                                        </pre>
                                      </div>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                            </TableCell>
                          </TableRow>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {pageCount > 1 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-body-sm text-muted-foreground">
                <span>
                  Page{" "}
                  <strong className="text-foreground">
                    {safePageIndex + 1}
                  </strong>{" "}
                  of <strong className="text-foreground">{pageCount}</strong> (
                  {logs.length} events)
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={safePageIndex <= 0}
                    onClick={() =>
                      setPagination({
                        ...pagination,
                        pageIndex: Math.max(0, safePageIndex - 1),
                      })
                    }
                    className="min-h-10 gap-2 rounded-full"
                  >
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={safePageIndex >= pageCount - 1}
                    onClick={() =>
                      setPagination({
                        ...pagination,
                        pageIndex: Math.min(pageCount - 1, safePageIndex + 1),
                      })
                    }
                    className="min-h-10 gap-2 rounded-full"
                  >
                    Next
                  </Button>
                </div>
              </div>
            ) : null}
          </section>
        )}
      </div>
    </AppSidebarLayout>
  );
}

export default AdminActivityPage;
