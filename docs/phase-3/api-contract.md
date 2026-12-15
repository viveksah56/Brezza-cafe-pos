# Phase 3 API Contract (`/api/v1`)

- `GET/POST /payment-configs`, `POST /payment-configs/:id/test`, `POST /payment-configs/:id/activate`
- `POST /orders/:id/bills/split`, `GET /orders/:id/bills`
- `POST /bills/:id/payment-intents`, `POST /payment-intents/:id/verify`, `POST /payment-intents/:id/cancel`
- `GET /orders/:id/payments`
- `POST /payment-notifications/:provider/:correlation` (public correlation-token callback)
- `POST /payments/:id/refunds`, `POST /refunds/:id/approve`, `GET /refunds/:id`
- `GET/POST /reconciliation/runs`, `POST /reconciliation/items/:id/resolve`
- `POST /shifts/open`, `POST /shifts/:id/cash-movements`, `GET /shifts/:id/summary`, `POST /shifts/:id/close`
- `POST /kitchen/orders/:id/tickets`, `GET /kitchen/tickets`, `PATCH /kitchen/tickets/:id/status`
- `POST /tables/:id/transfer`, `POST /tables/:id/merge`
- `GET /orders/:id/receipt`, `POST /receipts/:id/reprint`
- `GET /reports/sales`, `GET /reports/payments`, `GET /reports/shifts`
