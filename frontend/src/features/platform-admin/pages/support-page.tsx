import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Clock,
  LifeBuoy,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { AppPagination } from "@/components/shared/pagination";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { EmptyState } from "@/components/shared/saas/empty-state";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatCard } from "@/components/shared/saas/stat-card";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/context";
import { useListQueryState } from "@/hooks/use-list-query-state";
import { fetchAdminCafes } from "../api/admin-cafes.api";
import {
  createSupportCase,
  fetchSupportCasesPage,
  startSupportSession,
  type SupportCaseItem,
} from "../api/admin-ops.api";
import {
  createPlatformSupportGrant,
  fetchPlatformSubscriptions,
  fetchPlatformSupportGrants,
  revokePlatformSupportGrant,
} from "../api/platform-saas.api";
import { formatTimestamp } from "../utils/device-formatters";

export function SupportPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated, authChecked, user } = useAuth();

  useEffect(() => {
    if (authChecked && !isAuthenticated) {
      navigate("/");
    }
  }, [authChecked, isAuthenticated, navigate]);

  const list = useListQueryState<
    "createdAt" | "status" | "issue",
    { status: string }
  >({
    defaultPage: 1,
    defaultPageSize: 10,
    defaultSortBy: "createdAt",
    defaultSortOrder: "desc",
    defaultFilters: { status: "all" },
    debounceMs: 300,
    syncUrl: true,
  });

  const casesQuery = useQuery({
    queryKey: ["admin-support-cases", list.queryParams],
    queryFn: ({ signal }) =>
      fetchSupportCasesPage(
        {
          page: list.page,
          pageSize: list.pageSize,
          search: list.debouncedSearch,
          status: list.filters.status,
          sortBy: list.sortBy,
          sortOrder: list.sortOrder,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });

  const grantsQuery = useQuery({
    queryKey: ["platform-support-grants"],
    queryFn: () => fetchPlatformSupportGrants(),
    enabled: isAuthenticated,
  });

  const subscriptionsQuery = useQuery({
    queryKey: ["platform-subscriptions-lookup"],
    queryFn: fetchPlatformSubscriptions,
    enabled: isAuthenticated,
  });

  const cafesQuery = useQuery({
    queryKey: ["admin-cafes-lookup"],
    queryFn: () => fetchAdminCafes(),
    enabled: isAuthenticated,
  });

  const [nowMs] = useState(() => Date.now());
  const [grantOpen, setGrantOpen] = useState(false);
  const [grantTenantId, setGrantTenantId] = useState("");
  const [grantScope, setGrantScope] = useState<"read_only" | "diagnostics">(
    "read_only",
  );
  const [grantReason, setGrantReason] = useState("");
  const [grantTicketRef, setGrantTicketRef] = useState("");
  const [grantMinutes, setGrantMinutes] = useState("30");

  const grantMutation = useMutation({
    mutationFn: () =>
      createPlatformSupportGrant({
        tenantId:
          grantTenantId || subscriptionsQuery.data?.[0]?.tenantId || "",
        scope: grantScope,
        reason: grantReason.trim(),
        ticketRef: grantTicketRef.trim() || undefined,
        durationMinutes: Number(grantMinutes) || 30,
      }),
    onSuccess: () => {
      notify.success("Scoped support access grant issued");
      setGrantOpen(false);
      setGrantReason("");
      setGrantTicketRef("");
      queryClient.invalidateQueries({ queryKey: ["platform-support-grants"] });
    },
    onError: (err) =>
      notify.error(err.message || "Failed to issue support grant"),
  });

  const revokeGrantMutation = useMutation({
    mutationFn: revokePlatformSupportGrant,
    onSuccess: () => {
      notify.success("Support access grant revoked");
      queryClient.invalidateQueries({ queryKey: ["platform-support-grants"] });
    },
    onError: (err) =>
      notify.error(err.message || "Failed to revoke support grant"),
  });

  const [newOpen, setNewOpen] = useState(false);
  const [tenantSlug, setTenantSlug] = useState("");
  const [branchName, setBranchName] = useState("");
  const [issue, setIssue] = useState("");
  const [notes, setNotes] = useState("");

  const [sessionTarget, setSessionTarget] = useState<SupportCaseItem | null>(
    null,
  );
  const [sessionReason, setSessionReason] = useState("");
  const [durationMinutes, setDurationMinutes] = useState("30");

  const cafeOptions = (cafesQuery.data ?? []).map((c) => ({
    value: c.slug,
    label: c.name,
  }));
  const activeTenantSlug = tenantSlug || cafeOptions[0]?.value || "";

  const createMutation = useMutation({
    mutationFn: createSupportCase,
    onSuccess: () => {
      notify.success("Support case recorded");
      setNewOpen(false);
      setBranchName("");
      setIssue("");
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["admin-support-cases"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) => notify.error(err.message || "Failed to create case"),
  });

  const sessionMutation = useMutation({
    mutationFn: (payload: {
      caseSlug: string;
      reason: string;
      durationMinutes: number;
    }) =>
      startSupportSession(payload.caseSlug, {
        reason: payload.reason,
        durationMinutes: payload.durationMinutes,
      }),
    onSuccess: () => {
      notify.success("Time-limited support session started and logged to Audit");
      setSessionTarget(null);
      setSessionReason("");
      queryClient.invalidateQueries({ queryKey: ["admin-support-cases"] });
      queryClient.invalidateQueries({ queryKey: ["admin-activity"] });
    },
    onError: (err) =>
      notify.error(err.message || "Failed to start support session"),
  });

  const cases = useMemo(() => casesQuery.data?.items ?? [], [casesQuery.data]);
  const totalCases = casesQuery.data?.pagination.totalItems ?? 0;
  const summary = casesQuery.data?.summary;
  const grants = useMemo(() => grantsQuery.data ?? [], [grantsQuery.data]);

  const openCount = summary?.openCount ?? cases.filter((c) => c.status === "open" || c.status === "investigating").length;
  const resolvedCount = summary?.resolvedCount ?? cases.filter((c) => c.status === "resolved").length;
  const activeGrantsCount = useMemo(
    () =>
      grants.filter(
        (g) => !g.revokedAt && new Date(g.expiresAt).getTime() > nowMs,
      ).length,
    [grants, nowMs],
  );

  const caseColumns = useMemo<ColumnDef<SupportCaseItem>[]>(
    () => [
      {
        id: "issue",
        header: "Issue & Notes",
        accessorKey: "issue",
        cell: ({ row: { original: c } }) => (
          <div className="min-w-0 max-w-xs space-y-0.5">
            <p className="font-medium text-foreground">{c.issue}</p>
            {c.notes ? (
              <p className="truncate text-body-sm text-muted-foreground">
                {c.notes}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        id: "tenant",
        header: "Café / Branch",
        accessorFn: (c) => c.tenant.name,
        cell: ({ row: { original: c } }) => (
          <div className="min-w-0 space-y-0.5">
            <Link
              to={`/admin/cafes/${c.tenant.slug}`}
              className="font-medium text-foreground hover:text-primary-ink hover:underline"
            >
              {c.tenant.name}
            </Link>
            {c.branchName ? (
              <p className="text-body-sm text-muted-foreground">{c.branchName}</p>
            ) : null}
          </div>
        ),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cell: ({ row: { original: c } }) => <StatusBadge status={c.status} />,
      },
      {
        id: "session",
        header: "Support Session",
        accessorFn: (c) => c.sessionExpiresAt ?? "",
        cell: ({ row: { original: c } }) =>
          c.sessionExpiresAt ? (
            <span className="inline-flex items-center gap-1.5 text-body-sm text-primary-ink tabular-nums">
              <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Until {formatTimestamp(c.sessionExpiresAt)}</span>
            </span>
          ) : (
            <span className="text-body-sm text-muted-foreground">None</span>
          ),
      },
      {
        id: "actions",
        header: <span className="block text-right">Action</span>,
        enableSorting: false,
        cell: ({ row: { original: c } }) => (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSessionTarget(c);
                setSessionReason("");
              }}
              className="min-h-10 rounded-full"
            >
              Start Session
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Platform Operations"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Platform Operations"
          title="Support Access & Cases"
          description="Track café sync and terminal issues, record investigation notes, and start audited, time-limited support sessions."
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setGrantOpen(true)}
                className="min-h-10 gap-1.5 rounded-full"
              >
                <ShieldAlert className="size-4" aria-hidden="true" />
                <span>Grant Scoped Access</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setNewOpen(true)}
                className="min-h-10 gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Record Case</span>
              </Button>
            </div>
          }
        />

        {/* KPI Summary Strip */}
        <section
          aria-label="Support summary"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            label="Total Cases"
            value={summary?.totalCases ?? totalCases}
            icon={LifeBuoy}
          />
          <StatCard
            label="Open & Investigating"
            value={openCount}
            icon={Clock}
          />
          <StatCard
            label="Resolved Cases"
            value={resolvedCount}
            icon={CheckCircle2}
          />
          <StatCard
            label="Active Access Grants"
            value={activeGrantsCount}
            icon={ShieldCheck}
          />
        </section>

        <Tabs defaultValue="cases" className="space-y-4">
          <TabsList className="h-auto max-w-full flex-wrap justify-start">
            <TabsTrigger value="cases">
              Support Cases ({totalCases})
            </TabsTrigger>
            <TabsTrigger value="grants">
              Scoped Access Grants ({grants.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="cases" className="space-y-4">
            <section
              aria-label="Support case filters"
              className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-4 sm:grid-cols-2"
            >
              <TextField
                label="Search Cases"
                icon={Search}
                value={list.search}
                onChange={(e) => list.setSearch(e.target.value)}
                placeholder="Issue, café name, branch, or notes"
              />
              <SelectField
                label="Case Status"
                value={list.filters.status ?? "all"}
                onValueChange={(v) => list.setFilter("status", v)}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "open", label: "Open" },
                  { value: "investigating", label: "Investigating" },
                  { value: "resolved", label: "Resolved" },
                ]}
              />
            </section>

            {casesQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : cases.length === 0 ? (
              <EmptyState
                icon={LifeBuoy}
                title="No matching support cases"
                description="Record a support case when a café reports a billing, sync, or terminal issue, or adjust your filters."
                action={
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setNewOpen(true)}
                    className="min-h-10 gap-1.5 rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    <span>Record Case</span>
                  </Button>
                }
              />
            ) : (
              <>
                {/* Mobile & Tablet Cards (< lg) */}
                <section className="space-y-3 lg:hidden">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {cases.map((c) => (
                        <article
                          key={c.slug}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-start justify-between gap-2">
                              <h2 className="text-title-md text-foreground">
                                {c.issue}
                              </h2>
                              <StatusBadge status={c.status} className="shrink-0" />
                            </div>
                            <p className="text-body-sm text-muted-foreground">
                              {c.tenant.name}
                              {c.branchName ? ` · ${c.branchName}` : ""}
                            </p>
                            {c.notes ? (
                              <p className="line-clamp-2 text-body-sm text-muted-foreground">
                                {c.notes}
                              </p>
                            ) : null}
                          </div>
                          <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                            {c.sessionExpiresAt ? (
                              <span className="text-label-sm text-primary-ink tabular-nums">
                                Active until {formatTimestamp(c.sessionExpiresAt)}
                              </span>
                            ) : (
                              <span className="text-label-sm text-muted-foreground">
                                No active session
                              </span>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSessionTarget(c);
                                setSessionReason("");
                              }}
                              className="min-h-10 shrink-0 rounded-full"
                            >
                              Start Session
                            </Button>
                          </div>
                        </article>
                      ))}
                  </div>
                  <div className="rounded-xl border border-border bg-card">
                    <AppPagination
                      page={list.page}
                      pageSize={list.pageSize}
                      totalItems={totalCases}
                      isFetching={casesQuery.isFetching}
                      onPageChange={list.setPage}
                      onPageSizeChange={list.setPageSize}
                    />
                  </div>
                </section>

                {/* Desktop Paginated DataTable (>= lg) */}
                <div className="hidden overflow-x-auto lg:block">
                  <DataTable
                    caption="Support cases"
                    mode="server"
                    data={cases}
                    columns={caseColumns}
                    getRowId={(c) => c.slug}
                    pagination={{ pageIndex: Math.max(0, list.page - 1), pageSize: list.pageSize }}
                    onPaginationChange={(next) => {
                      if (next.pageSize !== list.pageSize) {
                        list.setPageSize(next.pageSize);
                      } else {
                        list.setPage(next.pageIndex + 1);
                      }
                    }}
                    rowCount={totalCases}
                    isFetching={casesQuery.isFetching}
                  />
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="grants" className="space-y-4">
            {grantsQuery.isLoading ? (
              <Skeleton className="h-32 w-full rounded-xl" />
            ) : (grantsQuery.data ?? []).length === 0 ? (
              <EmptyState
                icon={ShieldAlert}
                title="No scoped access grants"
                description="Issue a time-limited, audited support access grant when investigating a tenant issue."
              />
            ) : (
              <section className="overflow-hidden rounded-xl border border-border bg-card">
                <ul className="divide-y divide-border">
                  {(grantsQuery.data ?? []).map((grant) => {
                    const isRevoked = Boolean(grant.revokedAt);
                    const isExpired =
                      new Date(grant.expiresAt).getTime() <= nowMs;
                    return (
                      <li
                        key={grant.grantId}
                        className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-foreground">
                              {grant.tenantName}
                            </span>
                            <Badge variant="outline" className="capitalize">
                              {grant.scope.replace("_", " ")}
                            </Badge>
                            <StatusBadge
                              status={
                                isRevoked
                                  ? "revoked"
                                  : isExpired
                                    ? "expired"
                                    : "active"
                              }
                            />
                            {grant.ticketRef ? (
                              <span className="font-mono text-xs text-muted-foreground">
                                {grant.ticketRef}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-body-sm text-muted-foreground">
                            {grant.reason}
                          </p>
                          <p className="text-body-xs text-muted-foreground tabular-nums">
                            Expires: {formatTimestamp(grant.expiresAt)}
                            {grant.revokedAt
                              ? ` · Revoked: ${formatTimestamp(grant.revokedAt)}`
                              : ""}
                          </p>
                        </div>
                        {!isRevoked && !isExpired ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              revokeGrantMutation.mutate(grant.grantId)
                            }
                            disabled={revokeGrantMutation.isPending}
                            className="shrink-0 rounded-full"
                          >
                            Revoke Access
                          </Button>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Issue Scoped Support Access</DialogTitle>
            <DialogDescription>
              Grant temporary, audited read-only or diagnostic access to a
              tenant. No silent impersonation is permitted.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              grantMutation.mutate();
            }}
            className="space-y-4"
          >
            <SelectField
              label="Target Café"
              value={
                grantTenantId || subscriptionsQuery.data?.[0]?.tenantId || ""
              }
              onValueChange={setGrantTenantId}
              options={(subscriptionsQuery.data ?? []).map((s) => ({
                value: s.tenantId,
                label: s.tenantName,
              }))}
            />
            <SelectField
              label="Access Scope"
              value={grantScope}
              onValueChange={(v) =>
                setGrantScope(v as "read_only" | "diagnostics")
              }
              options={[
                { value: "read_only", label: "Read-Only" },
                { value: "diagnostics", label: "Diagnostics" },
              ]}
            />
            <TextField
              label="Justification / Reason"
              value={grantReason}
              onChange={(e) => setGrantReason(e.target.value)}
              required
            />
            <TextField
              label="Ticket Reference (optional)"
              value={grantTicketRef}
              onChange={(e) => setGrantTicketRef(e.target.value)}
            />
            <TextField
              label="Duration (Minutes)"
              type="number"
              min="5"
              max="240"
              value={grantMinutes}
              onChange={(e) => setGrantMinutes(e.target.value)}
              required
            />
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGrantOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={grantMutation.isPending}>
                {grantMutation.isPending ? "Issuing..." : "Issue Grant"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Record Support Case</DialogTitle>
            <DialogDescription>
              Log a café or terminal issue reported to Platform Support.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate({
                tenantSlug: activeTenantSlug,
                branchName: branchName.trim() || undefined,
                issue: issue.trim(),
                notes: notes.trim() || undefined,
              });
            }}
            className="space-y-4"
          >
            <SelectField
              label="Café"
              options={cafeOptions}
              value={activeTenantSlug}
              onValueChange={setTenantSlug}
            />
            <TextField
              label="Affected Branch"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Optional (e.g. Jhamsikhel Roastery)"
            />
            <TextField
              label="Reported Issue"
              value={issue}
              onChange={(e) => setIssue(e.target.value)}
              placeholder="e.g. Yesterday's patio orders haven't synced"
              required
            />
            <TextField
              label="Investigation Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Initial findings"
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNewOpen(false)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  !activeTenantSlug ||
                  issue.trim().length < 3 ||
                  createMutation.isPending
                }
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                {createMutation.isPending ? "Saving..." : "Record Case"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(sessionTarget)}
        onOpenChange={(open) => {
          if (!open) setSessionTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Start Time-Limited Support Session</DialogTitle>
            <DialogDescription>
              Scoped to {sessionTarget?.tenant.name}. Reason and expiry are
              logged to Audit.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!sessionTarget) return;
              sessionMutation.mutate({
                caseSlug: sessionTarget.slug,
                reason: sessionReason.trim(),
                durationMinutes: Number(durationMinutes),
              });
            }}
            className="space-y-4"
          >
            <TextField
              label="Access Reason"
              value={sessionReason}
              onChange={(e) => setSessionReason(e.target.value)}
              placeholder="e.g. Inspect offline sync queue for Patio Tablet 02"
              required
            />
            <TextField
              label="Duration (Minutes)"
              type="number"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              required
            />
            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setSessionTarget(null)}
                className="rounded-full"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  sessionReason.trim().length < 3 || sessionMutation.isPending
                }
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active"
              >
                {sessionMutation.isPending ? "Starting..." : "Start Session"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}

export default SupportPage;
