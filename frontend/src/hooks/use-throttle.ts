import { useEffect, useRef, useState } from "react";

/**
 * Throttles high-frequency non-critical value updates (e.g. scroll or resize telemetry)
 * with proper timer cleanup on unmount.
 */
export function useThrottle<T>(value: T, intervalMs = 150): T {
  const [throttled, setThrottled] = useState<T>(() => value);
  const lastUpdatedRef = useRef<number>(0);

  useEffect(() => {
    const now = Date.now();
    const elapsed = now - lastUpdatedRef.current;

    if (elapsed >= intervalMs) {
      const immediateTimer = window.setTimeout(() => {
        lastUpdatedRef.current = Date.now();
        setThrottled(value);
      }, 0);
      return () => window.clearTimeout(immediateTimer);
    }

    const timer = window.setTimeout(() => {
      lastUpdatedRef.current = Date.now();
      setThrottled(value);
    }, intervalMs - elapsed);

    return () => window.clearTimeout(timer);
  }, [value, intervalMs]);

  return throttled;
}
