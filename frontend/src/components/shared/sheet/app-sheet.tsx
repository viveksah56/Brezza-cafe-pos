import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export interface AppSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
  contentClassName?: string;
  side?: "right" | "left" | "top" | "bottom";
}

export function AppSheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  bodyClassName,
  contentClassName,
  side = "right",
}: AppSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={side}
        className={cn(
          "flex h-dvh min-h-0 flex-col gap-0 overflow-hidden bg-background p-0 text-foreground",
          side === "right" || side === "left"
            ? "w-full max-w-none sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw] data-[side=left]:sm:w-[75vw] data-[side=left]:lg:w-[50vw]"
            : "w-full max-w-none sm:max-w-none",
          contentClassName,
        )}
      >
        <SheetHeader className="shrink-0 border-b border-border px-4 py-4 pr-12 sm:px-6 sm:pr-12">
          <SheetTitle className="text-xl font-semibold">{title}</SheetTitle>
          {description ? (
            <SheetDescription>{description}</SheetDescription>
          ) : (
            <SheetDescription className="sr-only">
              Contextual details and actions
            </SheetDescription>
          )}
        </SheetHeader>

        <div
          className={cn(
            "min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6",
            bodyClassName,
          )}
        >
          {children}
        </div>

        {footer ? (
          <footer className="shrink-0 border-t border-border bg-background px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            {footer}
          </footer>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
