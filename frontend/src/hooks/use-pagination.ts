import { useCallback, useState } from "react";
import type { PaginationState } from "@/components/shared/saas/data-table";

/**
 * Manages TanStack Table pagination state with a stable reset helper for filter changes.
 */
export function usePagination(initialPageSize = 10) {
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: initialPageSize,
  });

  const resetPage = useCallback(() => {
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 },
    );
  }, []);

  return { pagination, setPagination, resetPage };
}
