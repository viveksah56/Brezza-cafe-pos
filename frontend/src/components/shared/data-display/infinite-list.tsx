import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export interface InfiniteListProps {
  children: ReactNode;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  onLoadMore: () => void;
  endLabel?: string;
  loadMoreLabel?: string;
}

export function InfiniteList({
  children,
  hasNextPage,
  isFetchingNextPage,
  onLoadMore,
  endLabel = "End of list",
  loadMoreLabel = "Load more",
}: InfiniteListProps) {
  return (
    <div className="space-y-4">
      {children}
      <div className="flex justify-center pt-1">
        {hasNextPage ? (
          <Button
            type="button"
            variant="outline"
            disabled={isFetchingNextPage}
            onClick={onLoadMore}
            className="min-h-10 gap-2 rounded-full"
          >
            {isFetchingNextPage ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>{isFetchingNextPage ? "Loading more..." : loadMoreLabel}</span>
          </Button>
        ) : (
          <span className="text-body-sm text-muted-foreground">{endLabel}</span>
        )}
      </div>
    </div>
  );
}
