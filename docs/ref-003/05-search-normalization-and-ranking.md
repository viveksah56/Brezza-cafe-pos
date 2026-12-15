# REF-003 — Search Normalization & Ranking

- **Frontend (`frontend/src/lib/search/normalize-search.ts`) & Backend (`backend/src/utils/search.ts`) Parity:**
  - Both perform Unicode `NFC` normalization, convert Nepali Devanagari digits (`०-९`) to ASCII `0-9`, trim/collapse repeated whitespace, and preserve Nepali Devanagari characters and vowel marks (matras).
  - Exact identifiers (`SKU`, `barcode`, `ORD-...`) use `normalizeIdentifier` / `normalizeSearchIdentifier` without fuzzy stripping.
  - Sort fields use `resolveSortField(requested, allowlist, fallback)` to reject arbitrary column names or SQL injection payloads.
- **Unit Test Coverage:** `backend/tests/unit/search.test.ts` (4/4 passing).
