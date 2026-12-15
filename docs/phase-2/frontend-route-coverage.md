# Frontend Route & Feature Coverage

## 1. Money Utilities
- `frontend/src/lib/money/paisa.ts`: `formatPaisaToNpr`, `parsePaisaBigInt`, `parseNprInputToPaisaString` (pure `bigint` formatting/parsing without IEEE-754 `Number` precision loss).

## 2. Menu Management (`frontend/src/features/menu/`)
- Route `/menu` (role-gated to `owner`, `admin`, `manager`, `branch_manager`) in `frontend/src/app/router/route-config.tsx` and sidebar link in `frontend/src/app/config/navigation.ts`.
- Supports category creation, item creation (English + नेपाली labels, SKU, NPR-to-paisa input, `taxable`/`exempt`), availability toggle, and archive.

## 3. POS Terminal & Tables (`frontend/src/features/pos/`)
- `pos-terminal-page.tsx`: Hardcoded `QUICK_MENU` removed; uses `usePosCatalog()`, variant/modifier dialog, debounced `POST /pos/orders/quote` with stale-response discard, idempotent `createPosOrder` (`Idempotency-Key` + `expectedQuoteId`), hold/resume/confirm/cancel actions, and explicit Phase 3 settlement boundary.
- `tables-page.tsx`: Hardcoded `TABLE_ITEMS` removed; uses `usePosCatalog()` and `createPosOrder`.
- `order-history-drawer.tsx` & `kds-page.tsx`: Updated to render Phase 2 `*Paisa` totals and modifier snapshots cleanly.
