# ChiyaPOS k6 Load & Concurrency Suite (`OWNER-032`)

## Scenarios
- `smoke-normal-peak.js`: Supports `SCENARIO=smoke` (5 VUs), `SCENARIO=normal` (50 VUs), and `SCENARIO=peak` (100 VUs), asserting `< 1%` HTTP failure rate, `p95 <= 200ms` for reads, and `p95 <= 500ms` for dashboard summary.
- `settlement-idempotency.js`: Fires 10 concurrent settlement requests sharing a single `idempotencyKey` against an order to verify zero duplicate payments.

## Execution (Requires `k6` and running/containerized API)
```bash
k6 run -e SCENARIO=smoke tests/load/smoke-normal-peak.js
k6 run -e SCENARIO=normal tests/load/smoke-normal-peak.js
k6 run -e SCENARIO=peak tests/load/smoke-normal-peak.js
```
