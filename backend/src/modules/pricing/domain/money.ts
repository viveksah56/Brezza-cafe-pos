import { AppError } from "@/error/app-error.js";

export const PG_BIGINT_MAX = 9_223_372_036_854_775_807n;
export const PG_BIGINT_MIN = -9_223_372_036_854_775_808n;

const NON_NEG_PAISA_RE = /^(0|[1-9][0-9]{0,18})$/;
const SIGNED_PAISA_RE = /^(0|-?[1-9][0-9]{0,18})$/;
const NPR_INPUT_RE = /^(0|[1-9][0-9]{0,12})(?:\.([0-9]{1,2}))?$/;

export function parsePaisaString(
  value: unknown,
  options?: { allowNegative?: boolean; maxPaisa?: bigint },
): bigint {
  if (typeof value !== "string") {
    throw new AppError(
      "Monetary paisa value must be a decimal string",
      422,
      "INVALID_MONEY_FORMAT",
    );
  }

  const allowNegative = options?.allowNegative ?? false;
  const regex = allowNegative ? SIGNED_PAISA_RE : NON_NEG_PAISA_RE;
  if (!regex.test(value)) {
    throw new AppError(
      "Invalid monetary paisa string format",
      422,
      "INVALID_MONEY_FORMAT",
    );
  }

  const parsed = BigInt(value);
  if (!allowNegative && parsed < 0n) {
    throw new AppError(
      "Monetary amount cannot be negative",
      422,
      "INVALID_MONEY_FORMAT",
    );
  }
  if (parsed < PG_BIGINT_MIN || parsed > PG_BIGINT_MAX) {
    throw new AppError(
      "Monetary amount exceeds BIGINT bounds",
      422,
      "INVALID_MONEY_FORMAT",
    );
  }
  if (options?.maxPaisa !== undefined && parsed > options.maxPaisa) {
    throw new AppError(
      "Monetary amount exceeds maximum allowed bound",
      422,
      "INVALID_MONEY_FORMAT",
    );
  }
  return parsed;
}

export function formatPaisaString(amount: bigint): string {
  return amount.toString(10);
}

export function parseNprInputToPaisa(nprInput: string): bigint {
  const trimmed = nprInput.trim();
  const match = NPR_INPUT_RE.exec(trimmed);
  if (!match) {
    throw new AppError(
      "Invalid NPR amount (max 2 decimal places)",
      422,
      "INVALID_MONEY_FORMAT",
    );
  }
  const rupees = BigInt(match[1]!);
  const fracRaw = match[2] ?? "";
  const fracPaisa = BigInt(fracRaw.padEnd(2, "0"));
  const total = rupees * 100n + fracPaisa;
  if (total > PG_BIGINT_MAX) {
    throw new AppError("NPR amount exceeds BIGINT bounds", 422, "INVALID_MONEY_FORMAT");
  }
  return total;
}

export function applyBasisPoints(amount: bigint, bp: number): bigint {
  if (amount < 0n || !Number.isInteger(bp) || bp < 0 || bp > 10_000) {
    throw new RangeError("Invalid pricing input");
  }
  return (amount * BigInt(bp) + 5_000n) / 10_000n;
}

export function extractInclusiveVat(inclusiveAmount: bigint, vatBp: number): bigint {
  if (inclusiveAmount < 0n || !Number.isInteger(vatBp) || vatBp < 0 || vatBp > 10_000) {
    throw new RangeError("Invalid inclusive VAT input");
  }
  if (vatBp === 0 || inclusiveAmount === 0n) return 0n;
  const denom = BigInt(10_000 + vatBp);
  return (inclusiveAmount * BigInt(vatBp) + denom / 2n) / denom;
}

/**
 * Deterministic largest-remainder allocation with stable earlier-index tie-break.
 * Guarantees sum(result) === total for nonnegative total and nonnegative weights.
 */
export function allocateLargestRemainder(
  total: bigint,
  weights: readonly bigint[],
): bigint[] {
  if (total < 0n) {
    throw new RangeError("Allocation total must be non-negative");
  }
  if (weights.length === 0) return [];

  let weightSum = 0n;
  for (const w of weights) {
    if (w < 0n) throw new RangeError("Allocation weight must be non-negative");
    weightSum += w;
  }

  if (total === 0n || weightSum === 0n) {
    return weights.map(() => 0n);
  }

  const shares = weights.map((w, index) => {
    const numerator = total * w;
    return {
      index,
      quotient: numerator / weightSum,
      remainder: numerator % weightSum,
    };
  });

  let allocated = 0n;
  for (const s of shares) {
    allocated += s.quotient;
  }

  const leftover = Number(total - allocated);
  const byRemainderDesc = [...shares].sort((a, b) => {
    if (a.remainder === b.remainder) return a.index - b.index;
    return a.remainder > b.remainder ? -1 : 1;
  });

  const result = shares.map((s) => s.quotient);
  for (let i = 0; i < leftover; i += 1) {
    const target = byRemainderDesc[i];
    if (target) {
      result[target.index] = result[target.index]! + 1n;
    }
  }
  return result;
}
