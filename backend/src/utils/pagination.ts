import {
  buildStandardPaginationMeta,
  parseOffsetPagination,
} from "@/common/pagination/index.js";

export interface PaginationInput {
  page?: number | string | undefined;
  limit?: number | string | undefined;
}

export interface ParsedPagination {
  page: number;
  limit: number;
  skip: number;
  take: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  pageSize: number;
  totalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export function parsePagination(
  input: PaginationInput = {},
  defaults: { page?: number; limit?: number; maxLimit?: number } = {},
): ParsedPagination {
  const parsed = parseOffsetPagination(
    { page: input.page, limit: input.limit },
    {
      ...(defaults.page !== undefined ? { page: defaults.page } : {}),
      ...(defaults.limit !== undefined ? { pageSize: defaults.limit } : {}),
      ...(defaults.maxLimit !== undefined ? { maxPageSize: defaults.maxLimit } : {}),
    },
  );
  return {
    page: parsed.page,
    limit: parsed.pageSize,
    skip: parsed.skip,
    take: parsed.take,
  };
}

export function buildPaginationMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMeta {
  return buildStandardPaginationMeta(total, page, limit);
}
