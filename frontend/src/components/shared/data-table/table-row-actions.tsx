import { Ellipsis } from "lucide-react";
import type { ComponentType, SVGProps } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { TableActionButton } from "./table-action-button";

export interface RowAction<TData> {
  id: string;
  label: string;
  accessibleLabel?: (row: TData) => string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  variant?: "default" | "destructive";
  onClick: (row: TData) => void;
  isVisible?: (row: TData) => boolean;
  isDisabled?: (row: TData) => boolean;
  disabledReason?: (row: TData) => string | undefined;
}

interface TableRowActionsProps<TData> {
  row: TData;
  actions: readonly RowAction<TData>[];
  maxInline?: number;
  className?: string;
}

/**
 * Renders up to `maxInline` (default 3) icon-only TableActionButtons with Tooltips
 * and moves additional actions into an accessible Base UI DropdownMenu.
 */
export function TableRowActions<TData>({
  row,
  actions,
  maxInline = 3,
  className,
}: TableRowActionsProps<TData>) {
  const visible = actions.filter((action) => action.isVisible?.(row) ?? true);
  if (visible.length === 0) return null;

  const inlineActions = visible.slice(0, maxInline);
  const overflowActions = visible.slice(maxInline);

  return (
    <div className={cn("flex items-center justify-end gap-1", className)}>
      {inlineActions.map((action) => (
        <TableActionButton
          key={action.id}
          icon={action.icon}
          label={action.label}
          accessibleLabel={action.accessibleLabel?.(row)}
          variant={action.variant}
          disabled={action.isDisabled?.(row)}
          disabledReason={action.disabledReason?.(row)}
          onClick={() => action.onClick(row)}
        />
      ))}

      {overflowActions.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="More actions"
                className="size-[var(--table-action-size)] min-h-[var(--table-action-size)] min-w-[var(--table-action-size)] rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <Ellipsis className="size-4" aria-hidden="true" />
              </Button>
            }
          />
          <DropdownMenuContent align="end">
            {overflowActions.map((action) => {
              const Icon = action.icon;
              const disabled = action.isDisabled?.(row) ?? false;
              return (
                <DropdownMenuItem
                  key={action.id}
                  disabled={disabled}
                  onClick={() => action.onClick(row)}
                  className={cn(
                    "gap-2",
                    action.variant === "destructive"
                      ? "text-destructive-ink focus:text-destructive-ink"
                      : undefined,
                  )}
                >
                  <Icon className="size-4" aria-hidden="true" />
                  <span>{action.label}</span>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
