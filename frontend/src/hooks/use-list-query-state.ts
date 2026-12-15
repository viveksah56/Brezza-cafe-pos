import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { PAGINATION, type SortOrder } from "@/lib/pagination";
import { useDebounce } from "./use-debounce";

export interface UseListQueryStateOptions<
  TSort extends string = string,
  TFilters extends Record<string, string | undefined> = Record<
    string,
    string | undefined
  >,
> {
  defaultPage?: number;
  defaultPageSize?: number;
  defaultSortBy?: TSort;
  defaultSortOrder?: SortOrder;
  defaultFilters?: TFilters;
  debounceMs?: number;
  syncUrl?: boolean;
  syncSearchToUrl?: boolean;
}

export function useListQueryState<
  TSort extends string = string,
  TFilters extends Record<string, string | undefined> = Record<
    string,
    string | undefined
  >,
>(options: UseListQueryStateOptions<TSort, TFilters> = {}) {
  const {
    defaultPage = PAGINATION.DEFAULT_PAGE,
    defaultPageSize = PAGINATION.DEFAULT_PAGE_SIZE,
    defaultSortBy,
    defaultSortOrder = "desc",
    defaultFilters = {} as TFilters,
    debounceMs = 300,
    syncUrl = false,
    syncSearchToUrl = false,
  } = options;

  const [searchParams, setSearchParams] = useSearchParams();

  const initialPage = syncUrl
    ? Math.max(1, Number(searchParams.get("page")) || defaultPage)
    : defaultPage;
  const initialPageSize = syncUrl
    ? Math.min(
        PAGINATION.MAX_PAGE_SIZE,
        Math.max(1, Number(searchParams.get("pageSize")) || defaultPageSize),
      )
    : defaultPageSize;
  const initialSortBy = syncUrl
    ? ((searchParams.get("sortBy") as TSort | null) ?? defaultSortBy)
    : defaultSortBy;
  const initialSortOrder = syncUrl
    ? ((searchParams.get("sortOrder") as SortOrder | null) ?? defaultSortOrder)
    : defaultSortOrder;
  const initialSearch =
    syncUrl && syncSearchToUrl ? (searchParams.get("search") ?? "") : "";

  const [page, setPageState] = useState<number>(initialPage);
  const [pageSize, setPageSizeState] = useState<number>(initialPageSize);
  const [search, setSearchState] = useState<string>(initialSearch);
  const [sortBy, setSortByState] = useState<TSort | undefined>(initialSortBy);
  const [sortOrder, setSortOrderState] = useState<SortOrder>(initialSortOrder);
  const [filters, setFiltersState] = useState<TFilters>(defaultFilters);

  const debouncedSearch = useDebounce(search, debounceMs);

  const updateUrl = useCallback(
    (patch: Record<string, string | number | undefined>) => {
      if (!syncUrl) return;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined || v === "") {
              next.delete(k);
            } else {
              next.set(k, String(v));
            }
          }
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams, syncUrl],
  );

  const setPage = useCallback(
    (nextPage: number) => {
      const safe = Math.max(1, Math.floor(nextPage));
      setPageState(safe);
      updateUrl({ page: safe });
    },
    [updateUrl],
  );

  const setPageSize = useCallback(
    (nextSize: number) => {
      const safe = Math.min(PAGINATION.MAX_PAGE_SIZE, Math.max(1, Math.floor(nextSize)));
      setPageSizeState(safe);
      setPageState(1);
      updateUrl({ page: 1, pageSize: safe });
    },
    [updateUrl],
  );

  const setSearch = useCallback(
    (nextSearch: string) => {
      setSearchState(nextSearch);
      setPageState(1);
      if (syncSearchToUrl) {
        updateUrl({ page: 1, search: nextSearch.trim() || undefined });
      } else {
        updateUrl({ page: 1 });
      }
    },
    [syncSearchToUrl, updateUrl],
  );

  const setSort = useCallback(
    (nextSortBy: TSort | undefined, nextOrder?: SortOrder) => {
      const resolvedOrder: SortOrder =
        nextOrder ??
        (sortBy === nextSortBy && sortOrder === "asc" ? "desc" : "asc");
      setSortByState(nextSortBy);
      setSortOrderState(resolvedOrder);
      setPageState(1);
      updateUrl({ page: 1, sortBy: nextSortBy, sortOrder: resolvedOrder });
    },
    [sortBy, sortOrder, updateUrl],
  );

  const setFilter = useCallback(
    <K extends keyof TFilters>(key: K, value: TFilters[K]) => {
      setFiltersState((prev) => ({ ...prev, [key]: value }));
      setPageState(1);
      updateUrl({ page: 1 });
    },
    [updateUrl],
  );

  const resetFilters = useCallback(() => {
    setSearchState("");
    setFiltersState(defaultFilters);
    setPageState(1);
    updateUrl({ page: 1, search: undefined });
  }, [defaultFilters, updateUrl]);

  const queryParams = useMemo(
    () => ({
      page,
      pageSize,
      ...(debouncedSearch.trim() ? { search: debouncedSearch.trim() } : {}),
      ...(sortBy ? { sortBy, sortOrder } : {}),
      ...filters,
    }),
    [page, pageSize, debouncedSearch, sortBy, sortOrder, filters],
  );

  return {
    page,
    pageSize,
    search,
    debouncedSearch,
    sortBy,
    sortOrder,
    filters,
    queryParams,
    setPage,
    setPageSize,
    setSearch,
    setSort,
    setFilter,
    resetFilters,
  };
}
