export type SortOrder = "asc" | "desc";

export type DataTableMode = "client" | "server" | "none";

export interface PaginationParams {
  page?: number;
  pageSize?: number;
}

export interface ListQueryParams<TSort extends string = string>
  extends PaginationParams {
  search?: string;
  sortBy?: TSort;
  sortOrder?: SortOrder;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CursorPaginationMeta {
  limit: number;
  nextCursor: string | null;
  hasNextPage: boolean;
}
