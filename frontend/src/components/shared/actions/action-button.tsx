import { Loader2 } from "lucide-react";
import type { ComponentProps, ComponentType, ReactNode, SVGProps } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ActionButtonProps
  extends Omit<ComponentProps<typeof Button>, "children"> {
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  trailingIcon?: ComponentType<SVGProps<SVGSVGElement>>;
  children: ReactNode;
  touch?: boolean;
  isPending?: boolean;
  pendingLabel?: ReactNode;
}

/**
 * Standardized application action button with canonical 40px (or 44px touch) min-height,
 * 16px Lucide icon sizing, 8px gap, and accessible pending state.
 */
export function ActionButton({
  icon: Icon,
  trailingIcon: TrailingIcon,
  children,
  touch = false,
  isPending = false,
  pendingLabel,
  disabled,
  className,
  ...props
}: ActionButtonProps) {
  return (
    <Button
      {...props}
      disabled={disabled || isPending}
      aria-busy={isPending || undefined}
      className={cn(
        "gap-2 px-4 text-sm font-medium",
        touch
          ? "min-h-[var(--control-height-touch)]"
          : "min-h-[var(--control-height)]",
        className,
      )}
    >
      {isPending ? (
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="size-4 shrink-0" aria-hidden="true" />
      ) : null}
      <span>{isPending && pendingLabel ? pendingLabel : children}</span>
      {!isPending && TrailingIcon ? (
        <TrailingIcon className="size-4 shrink-0" aria-hidden="true" />
      ) : null}
    </Button>
  );
}
