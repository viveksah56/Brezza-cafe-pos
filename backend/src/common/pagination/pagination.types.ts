export type SortOrder = "asc" | "desc";

export interface OffsetPaginationQuery {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
}

export interface StandardPaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  // Backward-compatible aliases for existing consumers
  limit: number;
  total: number;
}

export interface CursorPaginationMeta {
  limit: number;
  nextCursor: string | null;
  hasNextPage: boolean;
}
