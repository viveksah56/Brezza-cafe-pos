import { Loader2, Search, X } from "lucide-react";
import { type KeyboardEvent, useId, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: (value: string) => void;
  onClear?: () => void;
  placeholder?: string;
  label?: string;
  description?: string;
  isLoading?: boolean;
  disabled?: boolean;
  maxLength?: number;
  shortcutHint?: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = "Search…",
  label = "Search",
  description,
  isLoading = false,
  disabled = false,
  maxLength = 100,
  shortcutHint,
  className,
}: SearchInputProps) {
  const inputId = useId();
  const descriptionId = useId();
  const composingRef = useRef(false);

  const handleClear = () => {
    onChange("");
    onClear?.();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (
      composingRef.current ||
      event.nativeEvent.isComposing ||
      event.keyCode === 229
    ) {
      return;
    }
    if (event.key === "Escape" && value) {
      event.preventDefault();
      handleClear();
    } else if (event.key === "Enter" && onSubmit) {
      event.preventDefault();
      onSubmit(value);
    }
  };

  return (
    <div className={cn("min-w-0 space-y-1", className)}>
      <div className="relative flex items-center">
        <Search
          className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={inputId}
          type="search"
          value={value}
          disabled={disabled}
          maxLength={maxLength}
          onChange={(e) => onChange(e.target.value)}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={(e) => {
            composingRef.current = false;
            onChange(e.currentTarget.value);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={label}
          aria-describedby={description ? descriptionId : undefined}
          className="min-h-10 pr-16 pl-9"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {isLoading ? (
            <Loader2
              className="size-4 animate-spin text-muted-foreground"
              aria-label="Searching"
            />
          ) : null}
          {value ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleClear}
              disabled={disabled}
              aria-label="Clear search"
              className="size-7 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          ) : shortcutHint ? (
            <kbd className="hidden rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground sm:inline-block">
              {shortcutHint}
            </kbd>
          ) : null}
        </div>
      </div>

      {description ? (
        <p id={descriptionId} className="text-body-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}
