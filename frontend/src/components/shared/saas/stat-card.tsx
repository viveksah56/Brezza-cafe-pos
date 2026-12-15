import type { ComponentType } from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { ICON_TONE_STYLES, type IconModuleTone } from "@/components/shared/icons";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
  iconTone?: "primary" | "secondary" | "tertiary" | "warning";
  moduleTone?: IconModuleTone;
  to?: string;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StatCardProps["iconTone"]>, string> = {
  primary: "bg-primary-soft text-primary-ink",
  secondary: "bg-secondary text-secondary-foreground",
  tertiary: "bg-success-background text-success",
  warning: "bg-warning-background text-warning",
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  iconTone = "primary",
  moduleTone,
  to,
  className,
}: StatCardProps) {
  const semanticStyle = moduleTone ? ICON_TONE_STYLES[moduleTone] : undefined;
  const content = (
    <div
      className={cn(
        "group relative flex flex-col justify-between gap-3.5 rounded-2xl border border-border/80 bg-card p-5 shadow-xs transition-[box-shadow,border-color]",
        to && "hover:border-primary/45 hover:shadow-sm",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs font-medium tracking-wide text-muted-foreground">
          {label}
        </span>
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ring-border/50",
            !moduleTone && TONE_CLASSES[iconTone],
          )}
          style={semanticStyle}
        >
          <Icon className="size-5 shrink-0" aria-hidden="true" />
        </span>
      </div>

      <div className="flex items-end justify-between gap-2">
        <div>
          <p className="type-kpi tracking-tight text-foreground tabular-nums">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-body-sm text-muted-foreground tabular-nums">
              {hint}
            </p>
          ) : null}
        </div>
        {to ? (
          <ArrowUpRight
            className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary-ink"
            aria-hidden="true"
          />
        ) : null}
      </div>
    </div>
  );

  return to ? (
    <Link
      to={to}
      className="block rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
    >
      {content}
    </Link>
  ) : (
    content
  );
}
