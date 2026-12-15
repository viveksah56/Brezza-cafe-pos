/* eslint-disable react-refresh/only-export-components */
import { LayoutGrid, List, Table2 } from "lucide-react";
import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

export type ViewMode = "table" | "cards" | "list";

const VIEW_OPTIONS: ReadonlyArray<{
  value: ViewMode;
  label: string;
  icon: typeof Table2;
}> = [
  { value: "table", label: "Table", icon: Table2 },
  { value: "cards", label: "Cards", icon: LayoutGrid },
  { value: "list", label: "List", icon: List },
];

export interface ViewToggleProps {
  value: ViewMode;
  onChange: (next: ViewMode) => void;
  modes?: readonly ViewMode[];
  ariaLabel?: string;
  className?: string;
}

/**
 * Reusable h-9 segmented toggle for switching between Table, Cards, and Compact List views.
 * Keeps keyboard focus visible and announces active state via aria-pressed.
 */
export function ViewToggle({
  value,
  onChange,
  modes = ["table", "cards", "list"],
  ariaLabel = "Switch data view",
  className,
}: ViewToggleProps) {
  const options = VIEW_OPTIONS.filter((opt) => modes.includes(opt.value));

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "inline-flex h-9 items-center rounded-lg border border-border bg-muted/40 p-0.5",
        className,
      )}
    >
      {options.map(({ value: mode, label, icon: Icon }) => {
        const active = value === mode;
        return (
          <button
            key={mode}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(mode)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Persists a ViewMode preference in localStorage safely (falls back to defaultMode).
 */
export function useViewMode(
  storageKey: string,
  defaultMode: ViewMode = "table",
): [ViewMode, (next: ViewMode) => void] {
  const [mode, setModeState] = useState<ViewMode>(() => {
    if (typeof window === "undefined") return defaultMode;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved === "table" || saved === "cards" || saved === "list") {
        return saved;
      }
    } catch {
      // Ignore storage access errors in private browsing
    }
    return defaultMode;
  });

  const setMode = useCallback(
    (next: ViewMode) => {
      setModeState(next);
      try {
        window.localStorage.setItem(storageKey, next);
      } catch {
        // Ignore storage write errors
      }
    },
    [storageKey],
  );

  return [mode, setMode];
}
