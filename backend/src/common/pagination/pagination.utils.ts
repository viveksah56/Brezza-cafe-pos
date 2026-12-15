import { AppError } from "@/error/app-error.js";
import { PAGINATION_DEFAULTS } from "./pagination.constants.js";
import type {
  OffsetPaginationQuery,
  SortOrder,
  StandardPaginationMeta,
} from "./pagination.types.js";

export interface ParseOffsetInput {
  page?: number | string | undefined;
  pageSize?: number | string | undefined;
  limit?: number | string | undefined;
}

/**
 * Parses and bounds page/pageSize (or legacy limit) into safe Prisma skip/take values.
 */
export function parseOffsetPagination(
  input: ParseOffsetInput = {},
  defaults: { page?: number; pageSize?: number; maxPageSize?: number } = {},
): OffsetPaginationQuery {
  const defaultPageSize = defaults.pageSize ?? PAGINATION_DEFAULTS.DEFAULT_PAGE_SIZE;
  const maxPageSize = defaults.maxPageSize ?? PAGINATION_DEFAULTS.MAX_PAGE_SIZE;

  const rawPage = Number(input.page ?? defaults.page ?? PAGINATION_DEFAULTS.DEFAULT_PAGE);
  const rawSize = Number(input.pageSize ?? input.limit ?? defaultPageSize);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const pageSize =
    Number.isFinite(rawSize) && rawSize >= 1
      ? Math.min(Math.floor(rawSize), maxPageSize)
      : defaultPageSize;

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
  };
}

/**
 * Builds standardized pagination metadata (with legacy `limit`/`total` aliases).
 */
export function buildStandardPaginationMeta(
  totalItems: number,
  page: number,
  pageSize: number,
): StandardPaginationMeta {
  const safeSize = Math.max(1, pageSize);
  const totalPages = totalItems <= 0 ? 0 : Math.ceil(totalItems / safeSize);
  return {
    page,
    pageSize: safeSize,
    totalItems,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1 && totalPages > 0,
    limit: safeSize,
    total: totalItems,
  };
}

/**
 * Normalizes Nepali/Devanagari digits (०-९) to ASCII (0-9) and trims whitespace for search.
 */
export function normalizeSearchText(raw?: string | null): string {
  if (!raw) return "";
  const nepaliDigits = "०१२३४५६७८९";
  let normalized = raw.trim().replace(/\s+/g, " ");
  normalized = normalized.replace(/[०-९]/g, (ch) => {
    const idx = nepaliDigits.indexOf(ch);
    return idx >= 0 ? String(idx) : ch;
  });
  return normalized;
}

/**
 * Validates a client-requested sort field against an explicit module allowlist.
 */
export function resolveAllowedSort<TField extends string>(
  sortBy: string | undefined,
  sortOrder: SortOrder | undefined,
  allowedMap: Record<string, TField>,
  defaultField: TField,
  defaultOrder: SortOrder = "desc",
): { field: TField; order: SortOrder } {
  const order: SortOrder = sortOrder === "asc" || sortOrder === "desc" ? sortOrder : defaultOrder;
  if (!sortBy) {
    return { field: defaultField, order };
  }
  const mapped = allowedMap[sortBy];
  if (!mapped) {
    throw new AppError(`Invalid sort field: ${sortBy}`, 422, "INVALID_SORT_FIELD");
  }
  return { field: mapped, order };
}
