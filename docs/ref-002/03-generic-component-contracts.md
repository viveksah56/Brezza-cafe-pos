# REF-002 — Generic Component Contracts

## `DataTableProps<TData>` (`frontend/src/components/shared/saas/data-table.tsx`)
- Strongly typed `ColumnDef<TData>` with `accessorKey?: keyof TData & string`, `accessorFn`, `cell: ({ row: { original } }) => ReactNode`, and `enableSorting`.
- Supports both client-side and server-side (`manualPagination`, `manualSorting`) modes.
- Enforces `caption: string` (`<caption className="sr-only">`) and `scope="col"` + `aria-sort` on sortable headers.
- Zero `any` types and zero React Compiler ESLint warnings.

## `StatusBadge<TStatus extends string = string>`
- Preserves backward compatibility with string statuses while supporting strict domain union/enum types.

## `RowActions<TData>` & `PaginatedResponse<TData>`
- `RowActionItem<TData>` models per-row authorization (`hidden`, `disabled`) without coupling table UI to business logic.
- `PaginatedResponse<TData>` (`frontend/src/lib/api/types.ts`) aligns with backend `PaginationMeta` (`page`, `limit`, `total`, `totalPages`).
