import { PAGINATION } from "./pagination.constants";

export function computeTotalPages(totalItems: number, pageSize: number): number {
  if (totalItems <= 0 || pageSize <= 0) return 0;
  return Math.ceil(totalItems / pageSize);
}

export function clampPage(page: number, totalPages: number): number {
  if (totalPages <= 0) return 1;
  return Math.max(1, Math.min(page, totalPages));
}

export function computeVisibleRange(
  page: number,
  pageSize: number,
  totalItems: number,
): { start: number; end: number } {
  if (totalItems <= 0) return { start: 0, end: 0 };
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);
  return { start: Math.min(start, totalItems), end };
}

export type PageToken = number | "ellipsis-left" | "ellipsis-right";

export function getVisiblePageNumbers(
  currentPage: number,
  totalPages: number,
  maxVisible = PAGINATION.MAX_VISIBLE_PAGES,
): PageToken[] {
  if (totalPages <= 0) return [];
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const tokens: PageToken[] = [1];
  const half = Math.floor((maxVisible - 2) / 2);
  let start = Math.max(2, currentPage - half);
  let end = Math.min(totalPages - 1, currentPage + half);

  if (currentPage <= half + 2) {
    end = Math.min(totalPages - 1, maxVisible - 1);
  } else if (currentPage >= totalPages - (half + 1)) {
    start = Math.max(2, totalPages - (maxVisible - 2));
  }

  if (start > 2) tokens.push("ellipsis-left");
  for (let p = start; p <= end; p++) tokens.push(p);
  if (end < totalPages - 1) tokens.push("ellipsis-right");
  tokens.push(totalPages);

  return tokens;
}
