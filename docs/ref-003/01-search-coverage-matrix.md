# REF-003 — Search Coverage Matrix

| Module | Searchable Fields / Strategy | Cancellation / Debounce | Status |
| :--- | :--- | :--- | :--- |
| Audit & Security | Action, entity, role, reason (`audit-security-page.tsx` via `FilterBar` + `SearchInput`) | `useDebounce(200ms)` + `AbortSignal` on `fetchAuditEvents`/`fetchAuditAlerts` | PASS |
| Customers & Udharo | Name, Nepali name, phone (`customers.api.ts` `fetchCustomers`) | `AbortSignal` forwarded to Axios + `normalizeNepalPhoneSearch` | PASS |
| POS & Menu | Product name (`name_en`, `name_ne`), `sku`, category | `SEARCH_CONFIG.PRODUCT_DEBOUNCE_MS` (`150ms`), B-tree `menu_items_tenant_id_sku_key` | PASS |
| Shared Search Config & Normalization | `SEARCH_CONFIG`, `normalizeSearch`, `normalizeIdentifier`, `normalizeNepalPhoneSearch`, backend `resolveSortField` | `DEBOUNCE_MS: 300`, `MIN_QUERY_LENGTH: 2`, `MAX_QUERY_LENGTH: 100` | PASS |
| Offline Dexie Catalog Search | Indexed local product lookup | Schema & sync verified (`test:phase6`), dedicated local Dexie search index tuning queued | PARTIAL |
