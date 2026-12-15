# Gateway Integration & Qualification Matrix

| Provider | Adapter | Mode | Qualification Status | Notes |
|---|---|---|---|---|
| `cash` | `cash.adapter.ts` | Built-in | **VERIFIED** | Open shift required, exact change calculation, `CashMovement` ledger |
| `manual_card` | `manual-card.adapter.ts` | External Terminal | **VERIFIED** | Requires activation + unique approval ref (`MANUAL_RECORDED`) |
| `khalti` | `khalti.adapter.ts` | Hosted ePayment v2 | **PARTIAL** | Initiate + lookup implemented; requires merchant sandbox/live key |
| `esewa` | `esewa.adapter.ts` | Signed ePay v2 | **PARTIAL** | HMAC-SHA256 & exact rupee formatting unit-verified; requires live/sandbox test |
| `fonepay` | `fonepay.adapter.ts` | Dynamic QR | **BLOCKED_EXTERNAL** | Official Fonepay/acquirer enrollment & credentials required |
| `nepalpay` | `nepalpay.adapter.ts` | Dynamic QR | **BLOCKED_EXTERNAL** | Official NCHL/acquirer sandbox enrollment required |
