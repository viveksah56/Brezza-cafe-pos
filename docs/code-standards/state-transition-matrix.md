# BREZZA-ENUM-STANDARD-001 — State Transition Matrix

Enums define valid states; domain services enforce legal transitions (verified in integration & unit tests):
- **Orders (`OrderLifecycleStatus`):** `draft` / `held` → `confirmed` → `completed` (or `cancelled` / `voided` with authorization).
- **Kitchen (`KitchenTicketStatus`):** `queued` → `preparing` → `ready` → `served` (rejects serving `queued` tickets — verified in `waiter-master.test.ts`).
- **Payments (`PaymentIntentStatus`):** `created` → `initiating` → `pending` → `succeeded` / `failed` / `expired` / `cancelled` / `unknown` (terminal `succeeded` never overwritten by out-of-order notifications — `PAY-WF-37`).
- **Refunds (`RefundStatus`):** `requested` → `approved` → `processing` → `succeeded` / `failed` / `unknown` (or `rejected` before execution; approval independent of execution).
- **Purchase Orders (`PurchaseOrderStatus`):** `draft` → `approved` → `partially_received` → `received` (or `cancelled`).
- **Stock Transfers (`StockTransferStatus`):** `draft` → `approved` → `dispatched` → `partially_received` → `received` (or `cancelled`).
- **Subscriptions (`SubscriptionLifecycleStatus`):** `trialing` → `active` → `past_due` → `suspended` / `cancelled` / `expired`.
