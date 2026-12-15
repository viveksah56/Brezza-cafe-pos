# Order State Machine (`POS-001/002`)

**Implementation:** `backend/src/modules/order/domain/order-state-machine.ts`

## 1. Separated Status Dimensions
- **Lifecycle (`lifecycleStatus`):** `draft`, `held`, `confirmed`, `completed`, `cancelled`, `voided`
- **Fulfillment (`fulfillmentStatus`):** `queued`, `preparing`, `ready`, `served` (independent KDS stages)
- **Payment (`paymentStatus`):** `unpaid`, `paid`, `refunded`

## 2. Allowed Lifecycle Transitions
- `draft` → `held`, `confirmed`, `cancelled`
- `held` → `draft`, `confirmed`, `cancelled`
- `confirmed` → `completed` (Phase 3 settlement only), `voided` (unpaid + authorized), `cancelled` (unpaid)
- `completed`, `cancelled`, `voided` → Terminal (no further transitions)

## 3. Edit & Concurrency Rules
- Only `draft` and `held` orders with `paymentStatus = unpaid` can be edited via `PATCH /pos/orders/:id`.
- Every mutation checks `expectedVersion` (`409 VERSION_CONFLICT` on mismatch) and writes an atomic audit record.
