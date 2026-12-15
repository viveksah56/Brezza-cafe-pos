# Transaction, Numbering & Idempotency Audit

## 1. Atomic Transaction Boundaries (`pos-order-v2.service.ts`)
- Every order create/update/transition runs inside `withTenantTx(auth, ...)` with parameterized `set_config(..., true)` and bounded transient conflict retries (`40001`, `40P01`, `P2034`).
- Order header, `order_items`, `order_item_modifiers`, `cafe_tables` occupancy update, `price_quotes.consumed_at`, `idempotency_records`, and `audit_logs` commit or roll back atomically in one PostgreSQL transaction.

## 2. Operational Order Numbering (`order-number.ts`)
- Uses `INSERT INTO public.order_sequences ... ON CONFLICT (tenant_id, outlet_id, business_date) DO UPDATE SET last_value = last_value + 1 RETURNING last_value`.
- `business_date` uses `Asia/Kathmandu` (`YYYY-MM-DD`).
- Format: `ORD-YYYYMMDD-0001`. Operational only (not fiscal); numbers are never recycled on cancellation.
- Verified with 20 concurrent `POST /pos/orders` requests producing 20 distinct sequential order numbers.

## 3. Idempotency (`idempotency.ts`)
- Scoped by `(tenant_id, outlet_id, actor_id, operation, idempotency_key)` with unique DB constraint and 24-hour TTL.
- Same key + identical canonical request hash replays the original `201` response with no duplicate order or sequence increment.
- Same key + changed payload returns `409 IDEMPOTENCY_CONFLICT`.
