/**
 * Canonical backend application constants (non-secret, non-dynamic system invariants).
 * Operationally configurable values live in `backend/src/config/env.ts`.
 */

export const APP_CONSTANTS = {
  PAISA_PER_NPR: 100n,
  BASIS_POINTS_100_PCT: 10_000,
  DEFAULT_TIMEZONE: "Asia/Kathmandu",
  SUPPORTED_LOCALES: ["en", "ne"] as const,
  RECEIPT_WIDTHS_MM: [58, 80] as const,
  MAX_JSON_BODY_BYTES: 256 * 1024,
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
  DB_READINESS_TIMEOUT_MS: 2_000,
  PAYMENT_VERIFY_MAX_RETRIES: 5,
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
