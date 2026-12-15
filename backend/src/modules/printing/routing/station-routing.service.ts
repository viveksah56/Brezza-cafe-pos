import type {
  PrintStationRule,
  RoutableOrderItem,
  StationRouteResult,
} from "../printing.types.js";

/**
 * Deterministic KOT station routing precedence:
 * 1. Explicit product routing
 * 2. Category routing
 * 3. Approved outlet fallback station
 * 4. Unassigned routing exception (never silently discarded)
 */
export function resolveKitchenStationRouting(
  items: readonly RoutableOrderItem[],
  rules: readonly PrintStationRule[],
): StationRouteResult[] {
  const buckets = new Map<string, StationRouteResult>();
  const fallbackRule = rules.find((r) => r.isOutletFallback);

  for (const item of items) {
    const matched =
      rules.find((r) => r.productIds?.includes(item.productId)) ??
      rules.find((r) => r.categoryIds?.includes(item.categoryId)) ??
      fallbackRule;

    const key = matched ? matched.stationId : "__UNASSIGNED__";
    const existing = buckets.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      buckets.set(key, {
        stationId: matched ? matched.stationId : null,
        stationName: matched ? matched.stationName : "Unassigned Station",
        printerId: matched ? matched.printerId : null,
        isUnassignedException: !matched || !matched.printerId,
        items: [item],
      });
    }
  }

  return Array.from(buckets.values());
}
