/**
 * Pure integer BigInt inventory costing and unit math.
 * Quantities are stored in milli-units (1 g = 1000 milli-g, 1 ml = 1000 milli-ml, 1 piece = 1000 milli-piece).
 * Money is stored in integer paisa (1 NPR = 100 paisa).
 */

export const MILLI_SCALE = 1000n;

export function parseMilliString(value: string): bigint {
  if (!/^\d+$/.test(value)) {
    throw new RangeError(`Invalid milli-unit string: ${value}`);
  }
  return BigInt(value);
}

export interface WeightedAverageIssueResult {
  issueValuePaisa: bigint;
  remainingMilli: bigint;
  remainingValuePaisa: bigint;
  unitCostPaisaPerBaseUnit: bigint;
}

/**
 * Computes moving weighted-average issue value in integer paisa with half-up rounding.
 * Final depletion clears any rounding residual cleanly.
 */
export function computeWeightedAverageIssue(params: {
  onHandMilli: bigint;
  stockValuePaisa: bigint;
  issueMilli: bigint;
}): WeightedAverageIssueResult {
  const { onHandMilli, stockValuePaisa, issueMilli } = params;
  if (issueMilli <= 0n) {
    throw new RangeError("Issue quantity must be positive");
  }

  if (onHandMilli <= 0n || stockValuePaisa <= 0n) {
    return {
      issueValuePaisa: 0n,
      remainingMilli: onHandMilli - issueMilli,
      remainingValuePaisa: 0n,
      unitCostPaisaPerBaseUnit: 0n,
    };
  }

  if (issueMilli >= onHandMilli) {
    // Final depletion clears exact remaining value so residual is zero
    const unitCost = (stockValuePaisa * MILLI_SCALE + onHandMilli / 2n) / onHandMilli;
    return {
      issueValuePaisa: stockValuePaisa,
      remainingMilli: onHandMilli - issueMilli,
      remainingValuePaisa: 0n,
      unitCostPaisaPerBaseUnit: unitCost,
    };
  }

  const issueValuePaisa = (issueMilli * stockValuePaisa + onHandMilli / 2n) / onHandMilli;
  const remainingMilli = onHandMilli - issueMilli;
  const remainingValuePaisa = stockValuePaisa - issueValuePaisa;
  const unitCostPaisaPerBaseUnit =
    (stockValuePaisa * MILLI_SCALE + onHandMilli / 2n) / onHandMilli;

  return {
    issueValuePaisa,
    remainingMilli,
    remainingValuePaisa,
    unitCostPaisaPerBaseUnit,
  };
}

/**
 * Allocates an integer paisa amount across weighted lines using largest remainder.
 */
export function allocatePaisaByWeights(totalPaisa: bigint, weights: bigint[]): bigint[] {
  if (weights.length === 0) return [];
  const totalWeight = weights.reduce((acc, w) => acc + (w > 0n ? w : 0n), 0n);
  if (totalWeight <= 0n || totalPaisa === 0n) {
    return weights.map(() => 0n);
  }

  const shares = weights.map((w, idx) => {
    const safeW = w > 0n ? w : 0n;
    const exactNumerator = totalPaisa * safeW;
    const base = exactNumerator / totalWeight;
    const remainder = exactNumerator % totalWeight;
    return { idx, base, remainder };
  });

  const allocatedSum = shares.reduce((acc, s) => acc + s.base, 0n);
  let residual = totalPaisa - allocatedSum;

  const sorted = [...shares].sort((a, b) => {
    if (b.remainder > a.remainder) return 1;
    if (b.remainder < a.remainder) return -1;
    return a.idx - b.idx;
  });

  const result = shares.map((s) => s.base);
  for (let i = 0; i < sorted.length && residual > 0n; i++) {
    result[sorted[i]!.idx] = result[sorted[i]!.idx]! + 1n;
    residual -= 1n;
  }
  return result;
}

/**
 * Spreadsheet-injection-safe CSV cell escaping.
 */
export function escapeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}
