const PAISA_RE = /^-?(0|[1-9][0-9]*)$/;
const NPR_INPUT_RE = /^(0|[1-9][0-9]{0,12})(?:\.([0-9]{1,2}))?$/;

export function parsePaisaBigInt(value: string | bigint | number | null | undefined): bigint {
  if (typeof value === "bigint") return value;
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) return 0n;
    return BigInt(value);
  }
  if (typeof value === "string" && PAISA_RE.test(value.trim())) {
    return BigInt(value.trim());
  }
  return 0n;
}

/**
 * Formats an integer paisa amount as exact NPR currency without converting
 * large balances to IEEE-754 floating-point Numbers.
 */
export function formatPaisaToNpr(
  value: string | bigint | number | null | undefined,
  options?: { trimZeroDecimals?: boolean },
): string {
  const paisa = parsePaisaBigInt(value);
  const negative = paisa < 0n;
  const abs = negative ? -paisa : paisa;
  const rupees = abs / 100n;
  const rem = abs % 100n;
  const rupeesFormatted = rupees.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const sign = negative ? "-" : "";
  if (options?.trimZeroDecimals && rem === 0n) {
    return `${sign}NPR ${rupeesFormatted}`;
  }
  return `${sign}NPR ${rupeesFormatted}.${rem.toString().padStart(2, "0")}`;
}

/**
 * Parses an NPR decimal string (max 2 fractional digits) into an exact decimal
 * paisa string, throwing if invalid.
 */
export function parseNprInputToPaisaString(input: string): string {
  const trimmed = input.trim();
  const match = NPR_INPUT_RE.exec(trimmed);
  if (!match) {
    throw new Error("Enter a valid NPR amount with at most 2 decimal places");
  }
  const rupees = BigInt(match[1]!);
  const frac = BigInt((match[2] ?? "").padEnd(2, "0"));
  return (rupees * 100n + frac).toString(10);
}
