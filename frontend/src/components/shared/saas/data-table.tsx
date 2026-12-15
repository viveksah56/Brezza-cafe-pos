import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, Inbox } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { AppPagination } from "@/components/shared/pagination";
import { Checkbox } from "@/components/ui/checkbox";
import type { DataTableMode } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { EmptyState } from "./empty-state";
import { ErrorState } from "./error-state";
import { LoadingState } from "./loading-state";

export interface PaginationState {
  pageIndex: number;
  pageSize: number;
}

export interface SortingItem {
  id: string;
  desc: boolean;
}

export type SortingState = SortingItem[];

export interface ColumnDef<TData> {
  id?: string;
  accessorKey?: keyof TData & string;
  accessorFn?: (row: TData) => string | number | boolean | null | undefined;
  header: ReactNode;
  enableSorting?: boolean;
  headerClassName?: string;
  cellClassName?: string;
  cell: (ctx: { row: { original: TData } }) => ReactNode;
}

export interface DataTableProps<TData> {
  data: readonly TData[];
  columns: readonly ColumnDef<TData>[];
  getRowId: (row: TData) => string;

  pagination: PaginationState;
  onPaginationChange: (value: PaginationState) => void;

  sorting?: SortingState;
  onSortingChange?: (value: SortingState) => void;

  rowCount: number;
  mode?: DataTableMode;
  manualPagination?: boolean;
  manualSorting?: boolean;
  isLoading?: boolean;
  isFetching?: boolean;
  pageSizeOptions?: readonly number[];
  emptyMessage?: string;
  emptyDescription?: string;
  error?: Error | null;
  onRetry?: () => void;
  caption: string;
  onRowClick?: (row: TData) => void;
  getRowClassName?: (row: TData) => string;
  selectable?: boolean;
  selectedIds?: readonly string[];
  onSelectedIdsChange?: (nextIds: string[]) => void;
  enableColumnVisibility?: boolean;
  className?: string;
}

function getColumnId<TData>(col: ColumnDef<TData>, index: number): string {
  return col.id ?? col.accessorKey ?? `col-${index}`;
}

function getSortValue<TData>(
  row: TData,
  col: ColumnDef<TData>,
): string | number | boolean | null | undefined {
  if (col.accessorFn) return col.accessorFn(row);
  if (col.accessorKey) {
    const val: unknown = row[col.accessorKey];
    if (
      typeof val === "string" ||
      typeof val === "number" ||
      typeof val === "boolean" ||
      val === null ||
      val === undefined
    ) {
      return val;
    }
    return String(val);
  }
  return undefined;
}

export function DataTable<TData>({
  data,
  columns,
  getRowId,
  pagination,
  onPaginationChange,
  sorting = [],
  onSortingChange,
  rowCount,
  mode,
  manualPagination = false,
  manualSorting = false,
  isLoading = false,
  isFetching = false,
  pageSizeOptions,
  emptyMessage = "No records found",
  emptyDescription,
  error = null,
  onRetry,
  caption,
  onRowClick,
  getRowClassName,
  selectable = false,
  selectedIds = [],
  onSelectedIdsChange,
  enableColumnVisibility = false,
  className,
}: DataTableProps<TData>) {
  const resolvedMode = mode ?? (manualPagination ? "server" : "client");
  const resolvedManualPagination = manualPagination || resolvedMode === "server";
  const resolvedManualSorting = manualSorting || resolvedMode === "server";

  const sortedData = useMemo(() => {
    if (resolvedManualSorting || sorting.length === 0) return data;
    const activeSort = sorting[0];
    if (!activeSort) return data;
    const colIndex = columns.findIndex(
      (c, idx) => getColumnId(c, idx) === activeSort.id,
    );
    const col = colIndex >= 0 ? columns[colIndex] : undefined;
    if (!col) return data;

    return [...data].sort((a, b) => {
      const av = getSortValue(a, col);
      const bv = getSortValue(b, col);
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      const cmp =
        typeof av === "number" && typeof bv === "number"
          ? av - bv
          : String(av).localeCompare(String(bv));
      return activeSort.desc ? -cmp : cmp;
    });
  }, [data, columns, sorting, resolvedManualSorting]);

  const pageSize = Math.max(1, pagination.pageSize);
  const pageCount = Math.max(1, Math.ceil(rowCount / pageSize));
  const safePageIndex = Math.min(Math.max(0, pagination.pageIndex), pageCount - 1);

  const visibleRows = useMemo(() => {
    if (resolvedManualPagination || resolvedMode === "none") return sortedData;
    const start = safePageIndex * pageSize;
    return sortedData.slice(start, start + pageSize);
  }, [sortedData, resolvedManualPagination, resolvedMode, safePageIndex, pageSize]);

  const [hiddenColumnIds, setHiddenColumnIds] = useState<string[]>([]);
  const hiddenSet = useMemo(() => new Set(hiddenColumnIds), [hiddenColumnIds]);
  const visibleColumns = useMemo(
    () =>
      enableColumnVisibility
        ? columns.filter((c, idx) => !hiddenSet.has(getColumnId(c, idx)))
        : columns,
    [columns, enableColumnVisibility, hiddenSet],
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const visibleIds = useMemo(
    () => visibleRows.map((row) => getRowId(row)),
    [visibleRows, getRowId],
  );
  const selectedVisibleCount = visibleIds.filter((id) =>
    selectedSet.has(id),
  ).length;
  const allVisibleSelected =
    visibleIds.length > 0 && selectedVisibleCount === visibleIds.length;
  const someVisibleSelected =
    selectedVisibleCount > 0 && selectedVisibleCount < visibleIds.length;

  if (isLoading) {
    return <LoadingState label={`Loading ${caption}…`} rows={5} />;
  }

  if (error) {
    return (
      <ErrorState
        title={`Failed to load ${caption}`}
        error={error}
        onRetry={onRetry}
      />
    );
  }

  if (data.length === 0) {
    return (
      <EmptyState
        icon={Inbox}
        title={emptyMessage}
        description={emptyDescription}
      />
    );
  }

  const toggleSort = (colId: string) => {
    const existing = sorting.find((s) => s.id === colId);
    const next: SortingState = !existing
      ? [{ id: colId, desc: false }]
      : !existing.desc
        ? [{ id: colId, desc: true }]
        : [];
    onSortingChange?.(next);
  };

  const handleToggleAllVisible = (checked: boolean) => {
    if (!onSelectedIdsChange) return;
    const next = new Set(selectedSet);
    if (checked) {
      for (const id of visibleIds) next.add(id);
    } else {
      for (const id of visibleIds) next.delete(id);
    }
    onSelectedIdsChange(Array.from(next));
  };

  const handleToggleRow = (rowId: string, checked: boolean) => {
    if (!onSelectedIdsChange) return;
    const next = new Set(selectedSet);
    if (checked) {
      next.add(rowId);
    } else {
      next.delete(rowId);
    }
    onSelectedIdsChange(Array.from(next));
  };

  return (
    <div
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs",
        className,
      )}
    >
      {enableColumnVisibility ? (
        <div className="flex flex-wrap items-center justify-end gap-2 border-b border-border/80 bg-muted/25 px-4 py-2.5">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Columns3 className="size-3.5" aria-hidden="true" />
            <span>Columns:</span>
          </span>
          {columns.map((col, idx) => {
            const colId = getColumnId(col, idx);
            const isHidden = hiddenSet.has(colId);
            return (
              <button
                key={colId}
                type="button"
                aria-pressed={!isHidden}
                onClick={() =>
                  setHiddenColumnIds((prev) =>
                    prev.includes(colId)
                      ? prev.filter((id) => id !== colId)
                      : [...prev, colId],
                  )
                }
                className={cn(
                  "min-h-8 rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                  isHidden
                    ? "border-border bg-background text-muted-foreground opacity-60"
                    : "border-primary/40 bg-primary/10 text-foreground",
                )}
              >
                {typeof col.header === "string" ? col.header : colId}
              </button>
            );
          })}
        </div>
      ) : null}
      <div className="w-full overflow-x-auto">
        <table className="w-full border-collapse text-left text-body-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="border-b border-border/80 bg-muted/35 text-label-sm font-semibold text-muted-foreground">
            <tr>
              {selectable ? (
                <th
                  scope="col"
                  className="h-[var(--table-header-min-height)] w-12 px-2 py-1 text-center"
                >
                  <div className="inline-flex size-11 items-center justify-center">
                    <Checkbox
                      checked={allVisibleSelected}
                      indeterminate={someVisibleSelected}
                      onCheckedChange={(checked) =>
                        handleToggleAllVisible(Boolean(checked))
                      }
                      aria-label="Select all rows on this page"
                    />
                  </div>
                </th>
              ) : null}
              {visibleColumns.map((col, idx) => {
                const colId = getColumnId(col, idx);
                const canSort =
                  col.enableSorting !== false &&
                  Boolean(col.accessorKey || col.accessorFn) &&
                  Boolean(onSortingChange);
                const activeSort = sorting.find((s) => s.id === colId);
                const ariaSort = activeSort
                  ? activeSort.desc
                    ? "descending"
                    : "ascending"
                  : canSort
                    ? "none"
                    : undefined;

                return (
                  <th
                    key={colId}
                    scope="col"
                    aria-sort={ariaSort}
                    className={cn(
                      "h-[var(--table-header-min-height)] px-[var(--table-cell-padding-x)] py-[var(--table-cell-padding-y)] font-medium whitespace-nowrap",
                      col.headerClassName,
                    )}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(colId)}
                        className={cn(
                          "inline-flex min-h-8 items-center gap-1.5 rounded-lg px-1.5 py-0.5 text-left text-label-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          activeSort
                            ? "bg-primary-soft/70 text-primary-ink"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        {col.header}
                        {activeSort ? (
                          activeSort.desc ? (
                            <ArrowDown className="size-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowUp className="size-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown
                            className="size-3.5 opacity-50"
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {visibleRows.map((row) => {
              const rowId = getRowId(row);
              const isSelected = selectable && selectedSet.has(rowId);
              return (
                <tr
                  key={rowId}
                  data-selected={isSelected ? "true" : undefined}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "min-h-[var(--table-row-min-height)] transition-colors hover:bg-muted/40",
                    isSelected ? "bg-primary-soft/35" : undefined,
                    onRowClick ? "cursor-pointer" : undefined,
                    getRowClassName?.(row),
                  )}
                >
                  {selectable ? (
                    <td
                      className="w-12 px-2 py-1 text-center align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex size-11 items-center justify-center">
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={(checked) =>
                            handleToggleRow(rowId, Boolean(checked))
                          }
                          aria-label={`Select row ${rowId}`}
                        />
                      </div>
                    </td>
                  ) : null}
                  {visibleColumns.map((col, idx) => (
                    <td
                      key={getColumnId(col, idx)}
                      className={cn(
                        "px-[var(--table-cell-padding-x)] py-[var(--table-cell-padding-y)] align-middle text-foreground",
                        col.cellClassName,
                      )}
                    >
                      {col.cell({ row: { original: row } })}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {resolvedMode !== "none" ? (
        <AppPagination
          page={safePageIndex + 1}
          pageSize={pagination.pageSize}
          totalItems={rowCount}
          pageSizeOptions={pageSizeOptions}
          isFetching={isFetching}
          onPageChange={(nextPage) =>
            onPaginationChange({
              ...pagination,
              pageIndex: Math.max(0, nextPage - 1),
            })
          }
          onPageSizeChange={(nextSize) =>
            onPaginationChange({
              pageIndex: 0,
              pageSize: nextSize,
            })
          }
        />
      ) : null}
    </div>
  );
}
