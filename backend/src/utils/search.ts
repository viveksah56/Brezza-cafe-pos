export const SEARCH_LIMITS = {
  MIN_QUERY_LENGTH: 2,
  MAX_QUERY_LENGTH: 100,
  DEFAULT_PAGE_SIZE: 25,
  MAX_PAGE_SIZE: 100,
} as const;

const NEPALI_DIGIT_OFFSET = 0x0966 - 0x0030;

export function normalizeNepaliDigits(value: string): string {
  return value.replace(/[\u0966-\u096F]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - NEPALI_DIGIT_OFFSET),
  );
}

/**
 * Normalizes human-readable search queries (English + Nepali Devanagari NFC)
 * while preserving Devanagari letters and vowel marks.
 */
export function normalizeSearchQuery(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return normalizeNepaliDigits(raw.normalize("NFC"))
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, SEARCH_LIMITS.MAX_QUERY_LENGTH);
}

/**
 * Normalizes exact identifiers (SKU, barcode, order number, invoice ref).
 */
export function normalizeSearchIdentifier(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return normalizeNepaliDigits(raw.normalize("NFC"))
    .trim()
    .replace(/\s+/g, "")
    .slice(0, SEARCH_LIMITS.MAX_QUERY_LENGTH);
}

/**
 * Resolves a sort field against a strict module-owned allowlist.
 * Never allows arbitrary user-supplied column names.
 */
export function resolveSortField<TAllowed extends string>(
  requested: unknown,
  allowlist: readonly TAllowed[],
  fallback: TAllowed,
): TAllowed {
  if (typeof requested !== "string") return fallback;
  return (allowlist as readonly string[]).includes(requested)
    ? (requested as TAllowed)
    : fallback;
}

export function resolveSortDirection(requested: unknown): "asc" | "desc" {
  return requested === "asc" ? "asc" : "desc";
}
