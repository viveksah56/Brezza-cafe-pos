# BREZZA-ENUM-STANDARD-001 — Constants Registry

- **Backend Constants:**
  - `backend/src/shared/constants/app.constants.ts` (`PAISA_PER_NPR: 100n`, `BASIS_POINTS_100_PCT: 10_000`, `DEFAULT_TIMEZONE: "Asia/Kathmandu"`, `SUPPORTED_LOCALES`, `RECEIPT_WIDTHS_MM: [58, 80]`, `MAX_JSON_BODY_BYTES`, `MAX_UPLOAD_BYTES`, `DB_READINESS_TIMEOUT_MS`, `PAYMENT_VERIFY_MAX_RETRIES`, `API_ERROR_CODES`).
  - `backend/src/common/pagination/pagination.constants.ts` (`DEFAULT_PAGE: 1`, `DEFAULT_PAGE_SIZE: 20`, `MAX_PAGE_SIZE: 100`, `MAX_SEARCH_LENGTH: 100`).
- **Frontend Constants:**
  - `frontend/src/lib/constants/app.constants.ts` (`SEARCH_DEBOUNCE_MS: 300`, `REQUEST_TIMEOUT_MS: 15_000`, `RETRY_MAX_ATTEMPTS: 2`, `PAISA_PER_NPR: 100`, `BASIS_POINTS_100_PCT: 10_000`, `RECEIPT_WIDTHS_MM: [58, 80]`, `SUPPORTED_LOCALES`, `MAX_UPLOAD_BYTES`, `API_ERROR_CODES`).
  - `frontend/src/lib/pagination/pagination.constants.ts` (`DEFAULT_PAGE: 1`, `DEFAULT_PAGE_SIZE: 20`, `PAGE_SIZE_OPTIONS: [10, 20, 50, 100]`, `MAX_PAGE_SIZE: 100`).
  - `frontend/src/lib/notifications/notification.constants.ts`.
- **Secrets & Commercial Prices:** Never hardcoded in constants; strictly environment/database driven.
