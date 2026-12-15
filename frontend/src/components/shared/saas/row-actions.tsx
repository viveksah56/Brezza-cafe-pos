import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface RowActionItem<TData> {
  id: string;
  label: string;
  icon?: LucideIcon;
  onSelect: (row: TData) => void;
  disabled?: (row: TData) => boolean;
  hidden?: (row: TData) => boolean;
  variant?: "default" | "destructive";
}

interface RowActionsProps<TData> {
  row: TData;
  actions: readonly RowActionItem<TData>[];
  className?: string;
}

export function RowActions<TData>({
  row,
  actions,
  className,
}: RowActionsProps<TData>) {
  const visible = actions.filter((a) => !a.hidden?.(row));
  if (visible.length === 0) return null;

  return (
    <div className={cn("flex items-center justify-end gap-1.5", className)}>
      {visible.map((action) => {
        const Icon = action.icon;
        const isDisabled = action.disabled?.(row) ?? false;
        const isDestructive = action.variant === "destructive";
        return (
          <Button
            key={action.id}
            type="button"
            size="sm"
            variant={isDestructive ? "destructive" : "outline"}
            disabled={isDisabled}
            onClick={() => action.onSelect(row)}
            className="min-h-10 gap-2"
          >
            {Icon ? <Icon className="size-4" aria-hidden="true" /> : null}
            <span>{action.label}</span>
          </Button>
        );
      })}
    </div>
  );
}
