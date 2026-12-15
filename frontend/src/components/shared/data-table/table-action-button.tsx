import { Loader2 } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

export interface TableActionButtonProps {
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  accessibleLabel?: string;
  onClick: () => void;
  disabled?: boolean;
  disabledReason?: string;
  isPending?: boolean;
  variant?: "default" | "destructive";
  className?: string;
}

/**
 * Standardized 40x40px icon-only table row action button with Base UI Tooltip
 * on hover/keyboard focus, accessible aria-label, and Escape dismissal.
 */
export function TableActionButton({
  icon: Icon,
  label,
  accessibleLabel,
  onClick,
  disabled = false,
  disabledReason,
  isPending = false,
  variant = "default",
  className,
}: TableActionButtonProps) {
  const isDisabled = disabled || isPending;
  const tooltipText = isDisabled && disabledReason ? disabledReason : label;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            type="button"
            variant={variant === "destructive" ? "ghost" : "ghost"}
            size="icon"
            disabled={isDisabled}
            aria-label={accessibleLabel ?? label}
            aria-busy={isPending || undefined}
            onClick={onClick}
            className={cn(
              "size-[var(--table-action-size)] min-h-[var(--table-action-size)] min-w-[var(--table-action-size)] rounded-lg",
              variant === "destructive"
                ? "text-destructive-ink hover:bg-destructive-soft hover:text-destructive-soft-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
              className,
            )}
          >
            {isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Icon className="size-4" aria-hidden="true" />
            )}
          </Button>
        }
      />
      <TooltipContent>{tooltipText}</TooltipContent>
    </Tooltip>
  );
}
