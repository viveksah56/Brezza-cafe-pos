import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export function useDebounce<T>(value: T, delay = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(() => value);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedValue(() => value);
    }, delay);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [value, delay]);

  return debouncedValue;
}

export interface DebouncedCallback<TArgs extends unknown[]> {
  call: (...args: TArgs) => void;
  cancel: () => void;
  flush: () => void;
}

/**
 * Debounces a callback while keeping the latest callback reference and supporting cancel/flush.
 */
export function useDebouncedCallback<TArgs extends unknown[]>(
  callback: (...args: TArgs) => void,
  delay = 300,
): DebouncedCallback<TArgs> {
  const callbackRef = useRef(callback);
  const timerRef = useRef<number | null>(null);
  const lastArgsRef = useRef<TArgs | null>(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    lastArgsRef.current = null;
  }, []);

  const flush = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (lastArgsRef.current !== null) {
      const args = lastArgsRef.current;
      lastArgsRef.current = null;
      callbackRef.current(...args);
    }
  }, []);

  useEffect(() => cancel, [cancel]);

  const run = useCallback(
    (...args: TArgs) => {
      lastArgsRef.current = args;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        const pendingArgs = lastArgsRef.current;
        lastArgsRef.current = null;
        if (pendingArgs) {
          callbackRef.current(...pendingArgs);
        }
      }, delay);
    },
    [delay],
  );

  return useMemo(
    () => ({
      call: run,
      cancel,
      flush,
    }),
    [run, cancel, flush],
  );
}
