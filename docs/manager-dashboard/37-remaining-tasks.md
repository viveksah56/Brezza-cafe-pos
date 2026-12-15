# BREZZA-MANAGER-MASTER-001 — Remaining Tasks & External Blockers (`37-remaining-tasks.md`)

## 1. Future Product Scope (`MISSING` / `PARTIAL`)
- **P2 — Persisted Opening Checklist & Manager Handover Sign-Off:** `/manager/operations` provides live closing readiness checks, while persisted opening/handover acknowledgement records remain future scope.
- **P2 — Dedicated Granular Sub-Routes:** Standalone sub-pages for `/orders/active`, `/shifts/:shiftId`, `/purchases/orders/new`, `/notifications`, `/support/tickets`, and `/profile/security` (currently consolidated into `/pos/terminal`, `/reports`, `/inventory`, `/expenses`, and `/audit`).
- **P3 — Deferred Features:** `loyaltyUdharo` production expansion, staff scheduling/attendance module, and table reservations remain deferred.

## 2. External Blockers (`EXTERNAL_BLOCKER`)
- **`EXT-001`:** `flutter` / `dart` CLIs are absent on this host; mobile POS/KDS/Waiter verification is blocked.
- **`EXT-002`:** `docker` runtime, physical ESC/POS printers, cash drawer hardware, and live Khalti/eSewa/Fonepay/NEPALPAY merchant credentials are absent on this host.
