import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Loader2 } from "lucide-react";
import { useState } from "react";
import { SearchInput } from "@/components/shared/form/search-input";
import { buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useDebounce } from "@/hooks/use-debounce";
import { cn } from "@/lib/utils";

export interface AsyncComboOption {
  value: string;
  label: string;
  description?: string;
}

export interface AsyncSearchComboboxProps {
  value: string;
  onValueChange: (value: string) => void;
  queryKeyPrefix: readonly unknown[];
  fetcher: (
    search: string,
    signal?: AbortSignal,
  ) => Promise<AsyncComboOption[]>;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  selectedLabel?: string;
  disabled?: boolean;
  className?: string;
}

export function AsyncSearchCombobox({
  value,
  onValueChange,
  queryKeyPrefix,
  fetcher,
  placeholder = "Select option...",
  searchPlaceholder = "Search...",
  emptyText = "No matching records",
  selectedLabel,
  disabled = false,
  className,
}: AsyncSearchComboboxProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 250);

  const optionsQuery = useQuery({
    queryKey: [...queryKeyPrefix, debouncedSearch],
    queryFn: ({ signal }) => fetcher(debouncedSearch, signal),
    enabled: open,
    staleTime: 30_000,
  });

  const options = optionsQuery.data ?? [];
  const activeOption = options.find((o) => o.value === value);
  const displayLabel = activeOption?.label ?? selectedLabel ?? placeholder;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        role="combobox"
        aria-expanded={open}
        disabled={disabled}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "min-h-10 w-full justify-between font-normal",
          !value && "text-muted-foreground",
          className,
        )}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-60" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent className="w-80 p-2" align="start">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={searchPlaceholder}
          isLoading={optionsQuery.isFetching}
        />
        <div className="mt-2 max-h-60 overflow-y-auto">
          {optionsQuery.isLoading ? (
            <div className="flex items-center justify-center py-6 text-body-sm text-muted-foreground">
              <Loader2 className="mr-2 size-4 animate-spin" aria-hidden="true" />
              Loading...
            </div>
          ) : options.length === 0 ? (
            <p className="py-6 text-center text-body-sm text-muted-foreground">
              {emptyText}
            </p>
          ) : (
            <ul className="space-y-1">
              {options.map((opt) => (
                <li key={opt.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onValueChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex min-h-10 w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-body-sm transition-colors hover:bg-muted",
                      value === opt.value && "bg-primary/10 font-medium text-primary",
                    )}
                  >
                    <div className="min-w-0">
                      <p className="truncate">{opt.label}</p>
                      {opt.description ? (
                        <p className="truncate text-xs text-muted-foreground">
                          {opt.description}
                        </p>
                      ) : null}
                    </div>
                    {value === opt.value ? (
                      <Check className="ml-2 size-4 shrink-0" aria-hidden="true" />
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
