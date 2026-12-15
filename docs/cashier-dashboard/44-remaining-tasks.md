# BREZZA-CASHIER-MASTER-001 — Remaining Tasks & External Blockers (`44-remaining-tasks.md`)

## 1. Future Scope (`PARTIAL` / `MISSING`)
- **P2 — Standalone Checkout & Shift Sub-Routes:** Dedicated sub-pages for `/pos/checkout/:orderId/split-bill`, `/cashier/requests/:requestId`, `/lock`, and `/device/setup` (checkout, split/cash/QR, and shift workflows currently operate inside `/pos/terminal` and `/cashier/register`).
- **P3 — Deferred Features:** `loyaltyUdharo` expansion and delivery-order workflows remain deferred.

## 2. External Blockers (`EXTERNAL_BLOCKER`)
- **`EXT-001`:** `flutter` / `dart` CLIs are absent on this host; Flutter mobile cashier verification cannot run here.
- **`EXT-002`:** `docker` runtime, physical ESC/POS printers, cash drawer hardware, and live Khalti/eSewa/Fonepay/NEPALPAY merchant credentials are absent on this host.
