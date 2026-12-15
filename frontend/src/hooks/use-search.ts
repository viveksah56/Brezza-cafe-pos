import { useCallback, useState } from "react";
import { normalizeSearch } from "@/lib/search/normalize-search";
import { SEARCH_CONFIG } from "@/lib/search/search.config";
import { useDebounce } from "./use-debounce";

interface UseSearchOptions {
  initialValue?: string;
  debounceMs?: number;
  minLength?: number;
}

export function useSearch(options: UseSearchOptions = {}) {
  const {
    initialValue = "",
    debounceMs = SEARCH_CONFIG.DEBOUNCE_MS,
    minLength = SEARCH_CONFIG.MIN_QUERY_LENGTH,
  } = options;

  const [query, setQuery] = useState(initialValue);
  const normalizedQuery = normalizeSearch(query);
  const debouncedQuery = useDebounce(normalizedQuery, debounceMs);

  const isSettled = normalizedQuery === debouncedQuery;
  const isSearchEnabled =
    isSettled &&
    (normalizedQuery.length === 0 || normalizedQuery.length >= minLength);

  const clear = useCallback(() => setQuery(""), []);

  return {
    query,
    setQuery,
    normalizedQuery,
    debouncedQuery,
    isSettled,
    isSearchEnabled,
    clear,
  };
}
