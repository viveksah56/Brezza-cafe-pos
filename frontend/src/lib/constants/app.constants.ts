/**
 * Canonical frontend application constants (non-secret, non-dynamic defaults).
 * Dynamic commercial prices, tax rates, and merchant credentials always come from backend APIs.
 */

export const APP_CONSTANTS = {
  SEARCH_DEBOUNCE_MS: 300,
  REQUEST_TIMEOUT_MS: 15_000,
  RETRY_MAX_ATTEMPTS: 2,
  PAISA_PER_NPR: 100,
  BASIS_POINTS_100_PCT: 10_000,
  RECEIPT_WIDTHS_MM: [58, 80] as const,
  SUPPORTED_LOCALES: ["en", "ne"] as const,
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
} as const;

export const API_ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  ROUTE_NOT_FOUND: "ROUTE_NOT_FOUND",
  CORS_FORBIDDEN: "CORS_FORBIDDEN",
  RATE_LIMITED: "RATE_LIMITED",
  BLOCKED_EXTERNAL: "BLOCKED_EXTERNAL",
  CONFLICT: "CONFLICT",
} as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];
