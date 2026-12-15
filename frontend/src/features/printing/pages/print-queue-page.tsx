import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Printer, RefreshCw, RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { TableActionButton } from "@/components/shared/data-table/table-action-button";
import { SearchInput } from "@/components/shared/form/search-input";
import { SelectField } from "@/components/shared/form/select-field";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { PageHeader } from "@/components/shared/saas/page-header";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context";
import { downloadOrderReceiptPdf } from "@/features/reports/api/reports.api";
import { useListQueryState } from "@/hooks/use-list-query-state";
import { notify } from "@/lib/notifications/notification";
import {
  fetchPrintJobsPage,
  type PrintJobRecord,
  reprintPrintJob,
} from "../api/printing.api";

export function PrintQueuePage() {
  const queryClient = useQueryClient();
  const { isAuthenticated, tenant, user } = useAuth();
  const listState = useListQueryState({
    defaultPage: 1,
    defaultPageSize: 20,
    debounceMs: 300,
    defaultFilters: { status: "all" },
  });

  const statusFilter = listState.filters.status ?? "all";

  const jobsQuery = useQuery({
    queryKey: ["printing-jobs", tenant?.slug, listState.queryParams],
    queryFn: ({ signal }) =>
      fetchPrintJobsPage(
        {
          page: listState.page,
          pageSize: listState.pageSize,
          search: listState.debouncedSearch,
          status: statusFilter,
        },
        signal,
      ),
    placeholderData: keepPreviousData,
    enabled: isAuthenticated,
  });

  const reprintMutation = useMutation({
    mutationFn: (jobId: string) =>
      reprintPrintJob(jobId, "Operator print queue reprint"),
    onSuccess: () => {
      notify.success("Reprint job queued without altering financial totals");
      queryClient.invalidateQueries({ queryKey: ["printing-jobs"] });
    },
    onError: (err) => {
      notify.error(
        err instanceof Error ? err.message : "Failed to queue reprint job",
      );
    },
  });

  const columns = useMemo<ColumnDef<PrintJobRecord>[]>(
    () => [
      {
        id: "receiptNumber",
        header: "Receipt #",
        accessorKey: "receiptNumber",
        cellClassName: "whitespace-nowrap font-mono",
        cell: ({ row: { original: job } }) => job.receiptNumber,
      },
      {
        id: "outletName",
        header: "Outlet",
        accessorKey: "outletName",
        cell: ({ row: { original: job } }) => job.outletName,
      },
      {
        id: "format",
        header: "Format",
        accessorKey: "format",
        cellClassName: "whitespace-nowrap uppercase text-muted-foreground",
        cell: ({ row: { original: job } }) => job.format.replace(/_/g, " "),
      },
      {
        id: "status",
        header: "Status",
        accessorKey: "status",
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: job } }) => (
          <StatusBadge status={job.status} />
        ),
      },
      {
        id: "copy",
        header: "Type",
        cellClassName: "whitespace-nowrap text-muted-foreground",
        cell: ({ row: { original: job } }) =>
          job.isReprint ? "Reprint Copy" : "Original",
      },
      {
        id: "createdAt",
        header: "Created",
        accessorKey: "createdAt",
        cellClassName: "whitespace-nowrap tabular-nums text-muted-foreground",
        cell: ({ row: { original: job } }) =>
          new Date(job.createdAt).toLocaleString(),
      },
      {
        id: "actions",
        header: <span className="block text-right">Actions</span>,
        enableSorting: false,
        cellClassName: "whitespace-nowrap",
        cell: ({ row: { original: job } }) => (
          <div className="flex justify-end gap-1">
            <TableActionButton
              icon={Printer}
              label={`Download 80mm PDF for ${job.receiptNumber}`}
              onClick={async () => {
                try {
                  await downloadOrderReceiptPdf(job.orderId, "80mm");
                  notify.success(`Downloaded ${job.receiptNumber} (80mm PDF)`);
                } catch (err) {
                  notify.error(
                    err instanceof Error
                      ? err.message
                      : "Failed to download receipt PDF",
                  );
                }
              }}
            />
            <TableActionButton
              icon={RotateCcw}
              label={`Reprint ${job.receiptNumber}`}
              onClick={() => reprintMutation.mutate(job.printJobId)}
            />
          </div>
        ),
      },
    ],
    [reprintMutation],
  );

  const jobs = jobsQuery.data?.items ?? [];

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(user?.role)}
      badgeLabel="Printing"
    >
      <div className="space-y-6">
        <PageHeader
          eyebrow="Hardware & Receipts"
          title="Print Queue & History"
          description="Durable receipt and KOT print jobs with authorized reprinting and PDF fallback."
          actions={
            <Button
              type="button"
              variant="outline"
              onClick={() => jobsQuery.refetch()}
              disabled={jobsQuery.isFetching}
              className="min-h-10 gap-2"
            >
              <RefreshCw
                className={jobsQuery.isFetching ? "size-4 animate-spin" : "size-4"}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>
          }
        />

        <div className="flex flex-wrap items-end gap-3">
          <SearchInput
            value={listState.search}
            onChange={listState.setSearch}
            placeholder="Search receipt # or reason..."
            label="Search print jobs"
            isLoading={jobsQuery.isFetching}
            className="w-full max-w-sm"
          />
          <SelectField
            label="Status"
            value={statusFilter}
            onValueChange={(v) => listState.setFilter("status", v)}
            options={[
              { value: "all", label: "All statuses" },
              { value: "generated", label: "Generated" },
              { value: "printed", label: "Printed" },
              { value: "failed", label: "Failed" },
            ]}
          />
        </div>

        <DataTable
          caption="Durable print queue and receipt reprint history"
          mode="server"
          data={jobs}
          columns={columns}
          getRowId={(j) => j.printJobId}
          pagination={{
            pageIndex: Math.max(0, listState.page - 1),
            pageSize: listState.pageSize,
          }}
          onPaginationChange={(next) => {
            if (next.pageSize !== listState.pageSize) {
              listState.setPageSize(next.pageSize);
            } else {
              listState.setPage(next.pageIndex + 1);
            }
          }}
          rowCount={jobsQuery.data?.pagination.totalItems ?? jobs.length}
          isLoading={jobsQuery.isLoading}
          isFetching={jobsQuery.isFetching}
        />
      </div>
    </AppSidebarLayout>
  );
}
