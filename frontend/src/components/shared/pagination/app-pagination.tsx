import {
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  clampPage,
  computeTotalPages,
  computeVisibleRange,
  getVisiblePageNumbers,
  PAGINATION,
} from "@/lib/pagination";
import { cn } from "@/lib/utils";

export interface AppPaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  pageSizeOptions?: readonly number[];
  isFetching?: boolean;
  disabled?: boolean;
  showSummary?: boolean;
  showPageSize?: boolean;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  className?: string;
}

export function AppPagination({
  page,
  pageSize,
  totalItems,
  pageSizeOptions = PAGINATION.PAGE_SIZE_OPTIONS,
  isFetching = false,
  disabled = false,
  showSummary = true,
  showPageSize = true,
  onPageChange,
  onPageSizeChange,
  className,
}: AppPaginationProps) {
  const totalPages = computeTotalPages(totalItems, pageSize);
  const safePage = clampPage(page, totalPages);
  const { start, end } = computeVisibleRange(safePage, pageSize, totalItems);
  const pageTokens = getVisiblePageNumbers(safePage, totalPages);
  const isEmpty = totalItems <= 0;
  const isPrevDisabled = disabled || isEmpty || safePage <= 1;
  const isNextDisabled = disabled || isEmpty || safePage >= totalPages;

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-border bg-muted/20 px-4 py-3 text-body-sm text-muted-foreground lg:flex-row lg:flex-wrap lg:items-center lg:justify-between",
        className,
      )}
    >
      {/* Left: Summary + Rows per page */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 lg:justify-start">
        {showSummary ? (
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap tabular-nums">
            {isEmpty ? (
              <span>Showing 0 records</span>
            ) : (
              <span>
                Showing{" "}
                <strong className="font-semibold text-foreground">
                  {start}–{end}
                </strong>{" "}
                of{" "}
                <strong className="font-semibold text-foreground">
                  {totalItems}
                </strong>{" "}
                records
              </span>
            )}
            {isFetching ? (
              <Loader2
                className="size-4 shrink-0 animate-spin text-primary"
                aria-label="Loading page"
              />
            ) : null}
          </div>
        ) : null}

        {showPageSize ? (
          <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-body-sm">
            <span id="pagination-rows-per-page-label">Rows per page</span>
            <Select
              disabled={disabled}
              value={String(pageSize)}
              onValueChange={(value) => {
                const nextSize = Number(value);
                if (Number.isFinite(nextSize) && nextSize > 0) {
                  onPageSizeChange(nextSize);
                }
              }}
            >
              <SelectTrigger
                aria-label="Rows per page"
                aria-labelledby="pagination-rows-per-page-label"
                className="h-9 min-h-9 min-w-18 rounded-lg border border-border bg-background px-3 py-0 text-sm font-medium text-foreground tabular-nums hover:bg-muted/40"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start">
                {pageSizeOptions.map((opt) => (
                  <SelectItem key={opt} value={String(opt)}>
                    {opt}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      {/* Desktop Pagination (>= md) using shadcn ui/pagination primitives */}
      <Pagination className="mx-0 hidden w-auto justify-end md:flex">
        <PaginationContent className="flex-nowrap gap-1">
          <PaginationItem>
            <PaginationPrevious
              href={`#page-${Math.max(1, safePage - 1)}`}
              aria-disabled={isPrevDisabled || undefined}
              tabIndex={isPrevDisabled ? -1 : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (!isPrevDisabled) onPageChange(Math.max(1, safePage - 1));
              }}
              className={cn(
                "h-9 min-h-9 px-3",
                isPrevDisabled ? "pointer-events-none opacity-40" : undefined,
              )}
            />
          </PaginationItem>

          {pageTokens.map((token) =>
            typeof token === "number" ? (
              <PaginationItem key={token}>
                <PaginationLink
                  href={`#page-${token}`}
                  isActive={token === safePage}
                  aria-label={`Page ${token}`}
                  aria-disabled={disabled || isEmpty || undefined}
                  tabIndex={disabled || isEmpty ? -1 : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    if (!disabled && !isEmpty) onPageChange(token);
                  }}
                  className={cn(
                    "size-9 min-h-9 min-w-9 w-auto whitespace-nowrap px-3 tabular-nums",
                    token === safePage
                      ? "!border-primary !bg-primary !text-primary-foreground hover:!bg-primary hover:!text-primary-foreground"
                      : undefined,
                    disabled || isEmpty
                      ? "pointer-events-none opacity-40"
                      : undefined,
                  )}
                >
                  {token}
                </PaginationLink>
              </PaginationItem>
            ) : (
              <PaginationItem key={token}>
                <PaginationEllipsis className="size-9" />
              </PaginationItem>
            ),
          )}

          <PaginationItem>
            <PaginationNext
              href={`#page-${Math.min(totalPages, safePage + 1)}`}
              aria-disabled={isNextDisabled || undefined}
              tabIndex={isNextDisabled ? -1 : undefined}
              onClick={(e) => {
                e.preventDefault();
                if (!isNextDisabled) {
                  onPageChange(Math.min(totalPages, safePage + 1));
                }
              }}
              className={cn(
                "h-9 min-h-9 px-3",
                isNextDisabled ? "pointer-events-none opacity-40" : undefined,
              )}
            />
          </PaginationItem>
        </PaginationContent>
      </Pagination>

      {/* Mobile Compact Controls (< md) */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isPrevDisabled}
          onClick={() => onPageChange(Math.max(1, safePage - 1))}
          className="min-h-11 gap-1.5 px-3.5"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span>Previous</span>
        </Button>

        <span className="text-body-sm tabular-nums">
          {isEmpty ? (
            "0 pages"
          ) : (
            <>
              Page <strong className="text-foreground">{safePage}</strong> of{" "}
              <strong className="text-foreground">{totalPages}</strong>
            </>
          )}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isNextDisabled}
          onClick={() => onPageChange(Math.min(totalPages, safePage + 1))}
          className="min-h-11 gap-1.5 px-3.5"
        >
          <span>Next</span>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
