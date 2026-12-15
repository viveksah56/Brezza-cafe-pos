import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageContainerSize = "narrow" | "default" | "wide" | "full";

const SIZE_CLASSES: Record<PageContainerSize, string> = {
  narrow: "max-w-4xl",
  default: "max-w-7xl",
  wide: "max-w-[1440px]",
  full: "max-w-none",
};

interface PageContainerProps {
  children: ReactNode;
  size?: PageContainerSize;
  className?: string;
}

export function PageContainer({
  children,
  size = "default",
  className,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full min-w-0 space-y-6 px-4 py-5 sm:px-6 lg:px-8",
        SIZE_CLASSES[size],
        className,
      )}
    >
      {children}
    </div>
  );
}
