export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<TData> {
  items: readonly TData[];
  meta: PaginationMeta;
}
