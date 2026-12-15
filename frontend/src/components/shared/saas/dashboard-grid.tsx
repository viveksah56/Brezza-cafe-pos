import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type GridCols = 2 | 3 | 4;

const COL_CLASSES: Record<GridCols, string> = {
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
};

interface DashboardGridProps {
  children: ReactNode;
  cols?: GridCols;
  className?: string;
}

export function DashboardGrid({
  children,
  cols = 4,
  className,
}: DashboardGridProps) {
  return (
    <div className={cn("grid gap-4", COL_CLASSES[cols], className)}>
      {children}
    </div>
  );
}
