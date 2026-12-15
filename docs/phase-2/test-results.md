# Phase 2 Test & Build Results (`QA-P2-001`)

**Environment:** Isolated PostgreSQL `cafe_pos_phase1_test` running as restricted `chiyapos_runtime`.

## 1. Executed Command Results
| Suite / Check | Command | Exit Code | Result |
|---|---|---:|---|
| Backend Build + Typecheck | `cd backend && npm run build && npm run typecheck` | `0` | Pass |
| Phase 1 Regression (`P2-T35`) | `cd backend && npm run test:phase1` | `0` | `4/4` pass, `0` fail, `0` skipped |
| Phase 2 Unit & Integration (`QA-P2-001`) | `cd backend && npm run test:phase2` | `0` | `6/6` pass (`4` pricing unit + `2` multi-step integration suites), `0` fail, `0` skipped |
| Frontend Build + ESLint (`P2-T36`) | `cd frontend && npm run build && npm run lint` | `0` | Pass (`vite build` 242ms, `eslint .` 0 errors) |

## 2. Coverage Summary
- **Unit (`pricing-engine.test.ts`):** All 6 golden fixtures, inclusive VAT extraction, strict paisa string validation, largest-remainder allocation.
- **Integration (`phase2-foundation.test.ts`):** `P2-T04` to `P2-T14`, `P2-T20` to `P2-T30` (catalog RLS, composite FK rejection, outlet override scoping, variant/modifier validation, price tampering rejection, quote staleness `409`, historical snapshot preservation, 20-request concurrent numbering, idempotency replay & `409` conflict, version conflict, state machine, shift gate, table occupancy conflict, and payment block `403`).
- **Deferred / Not Run as Automated Browser E2E:** `P2-T32`–`P2-T34` verified at TypeScript/Vite build + ESLint level; live interactive browser E2E against running Vite/Express servers is tracked in `remaining-tasks.md`.
