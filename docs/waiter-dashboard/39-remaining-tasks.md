# BREZZA-WAITER-MASTER-001 — Remaining Tasks & External Blockers (`39-remaining-tasks.md`)

## 1. Future Scope (`PARTIAL` / `MISSING`)
- **P2 — Standalone Waiter Sub-Routes & Partial Quantity Serving:** Dedicated sub-pages for `/waiter/tables`, `/waiter/orders/ready`, `/waiter/bill-requests`, `/waiter/requests/*`, and `/waiter/handover` (currently consolidated into `/waiter`, `/pos/tables`, and `/pos/orders/:orderId`).
- **P3 — Deferred Features:** Table reservations and `loyaltyUdharo` remain deferred.

## 2. External Blockers (`EXTERNAL_BLOCKER`)
- **`EXT-001`:** `flutter` / `dart` CLIs are absent on this host; Flutter mobile waiter verification cannot execute here.
- **`EXT-002`:** `docker` runtime and physical ESC/POS / KDS printer hardware are absent on this host.
