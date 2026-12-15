import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

export interface AppTabItem<TValue extends string = string> {
  value: TValue;
  label: string;
  icon?: LucideIcon;
  badge?: number | string;
  disabled?: boolean;
  content: ReactNode;
}

export interface AppTabsProps<TValue extends string = string> {
  items: readonly AppTabItem<TValue>[];
  defaultValue?: TValue;
  value?: TValue;
  onValueChange?: (value: TValue) => void;
  variant?: "default" | "line";
  className?: string;
  listClassName?: string;
  contentClassName?: string;
}

/**
 * Generic, accessible icon + label tab container built on shadcn/Base UI Tabs.
 */
export function AppTabs<TValue extends string = string>({
  items,
  defaultValue,
  value,
  onValueChange,
  variant = "default",
  className,
  listClassName,
  contentClassName,
}: AppTabsProps<TValue>) {
  const resolvedDefault = defaultValue ?? items[0]?.value;

  return (
    <Tabs
      defaultValue={resolvedDefault}
      value={value}
      onValueChange={(next) => {
        if (onValueChange && typeof next === "string") {
          onValueChange(next as TValue);
        }
      }}
      className={cn("min-w-0 space-y-4", className)}
    >
      <TabsList
        variant={variant}
        className={cn(
          "h-auto! max-w-full flex-wrap justify-start gap-1 p-1",
          listClassName,
        )}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <TabsTrigger
              key={item.value}
              value={item.value}
              disabled={item.disabled}
              className="min-h-10 flex-none gap-2 px-3 py-1.5"
            >
              {Icon ? <Icon className="size-4 shrink-0" aria-hidden="true" /> : null}
              <span>{item.label}</span>
              {item.badge !== undefined ? (
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
                  {item.badge}
                </span>
              ) : null}
            </TabsTrigger>
          );
        })}
      </TabsList>

      {items.map((item) => (
        <TabsContent
          key={item.value}
          value={item.value}
          className={cn("space-y-4", contentClassName)}
        >
          {item.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
