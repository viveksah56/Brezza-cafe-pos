# 06 — Payment & Refund Results

- **Qualification Levels Distinguished:**
  - `CASH` & `MANUAL_RECORDED`: **LOCAL_VERIFIED** (end-to-end POS checkout, change calculation, receipt sheet, refunds, daily cash reconciliation).
  - `FONEPAY`, `ESEWA`, `KHALTI`: **MOCK_VERIFIED / CONTRACT_VERIFIED** (`26/26` payment unit/contract tests + `3/3` phase3 DB tests PASS; live gateways disabled pending merchant UAT contracts & reachable sandbox hosts).
  - `NEPALPAY_QR`: **BOUNDARY_VERIFIED** (fails closed `503 BLOCKED_EXTERNAL` until official NCHL specification is obtained).
- **Financial Safety:** Transactional reservations, AES-256-GCM AAD credential isolation, idempotency keys, refundable balance math (`confirmed - refunded - pending - disputes`), and non-destructive print failure handling all verified.
