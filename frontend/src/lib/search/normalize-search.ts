import { SEARCH_CONFIG } from "./search.config";

const NEPALI_DIGIT_OFFSET = 0x0966 - 0x0030;

/**
 * Converts Devanagari digits (०-९) to Latin ASCII digits (0-9)
 * while preserving all Devanagari letters and vowel marks (matras).
 */
export function normalizeDigits(value: string): string {
  return value.replace(/[\u0966-\u096F]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - NEPALI_DIGIT_OFFSET),
  );
}

/**
 * Normalizes human-readable search queries (English & Nepali Devanagari)
 * without stripping meaningful Nepali characters or vowel marks.
 */
export function normalizeSearch(raw: string): string {
  const normalized = normalizeDigits(raw.normalize("NFC"))
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();

  return normalized.slice(0, SEARCH_CONFIG.MAX_QUERY_LENGTH);
}

/**
 * Normalizes exact identifiers (SKUs, barcodes, order numbers, invoice IDs)
 * without fuzzy stripping.
 */
export function normalizeIdentifier(raw: string): string {
  return normalizeDigits(raw.normalize("NFC")).trim().replace(/\s+/g, "");
}

/**
 * Normalizes Nepal phone queries (+977 / 977 / spaces / dashes / Nepali digits).
 */
export function normalizeNepalPhoneSearch(raw: string): string {
  const digits = normalizeDigits(raw).replace(/[^\d+]/g, "");
  if (digits.startsWith("+977")) return digits.slice(4);
  if (digits.startsWith("977") && digits.length > 10) return digits.slice(3);
  return digits;
}
