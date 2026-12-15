# Reconciliation Runbook (`PAY-011`)

1. Run `POST /api/v1/reconciliation/runs` per `(outletId, provider, environment, businessDate)`.
2. Excess/late external settlements automatically create `unallocated_funds` `ReconciliationItem`s without dropping funds.
3. Expired `pending`/`unknown` intents are flagged as `missing_provider` discrepancies.
4. Authorized accountants/managers resolve items via `POST /api/v1/reconciliation/items/:id/resolve` with audit notes.
