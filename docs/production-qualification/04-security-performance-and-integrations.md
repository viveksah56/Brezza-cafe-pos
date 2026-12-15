# PROD-QUALIFICATION-001 — Security, Performance, Integrations & Remaining Blockers

## 1. Security Verification (`PROD-015`, `PROD-033`)
- **Startup Config Validation:** Verified `backend/dist/src/config/env.js` exits non-zero (`ENV_REJECTION_EXIT=1`) with 6 Zod validation errors when given short/duplicate JWT secrets, wildcard CORS, missing `MERCHANT_SECRET_KEY`, or default DB password in `NODE_ENV=production`.
- **HTTP Headers & Probes:** Verified via [verify-health.sh](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/scripts/health-check/verify-health.sh):
  - `/api/v1/health/live`, `/api/v1/health/startup`, `/api/v1/health/ready`, `/health/live`, `/health/startup`, `/health/ready` all return `200 OK`.
  - `X-Request-Id`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, and Helmet CSP verified.
  - Production `/ready` errors sanitized (`"Database unavailable"` instead of raw pg error).
- **Secret Scan:** `NO_SECRETS_FOUND` across `frontend/src`, `backend/src`, `infra`, `scripts`.
- **Dependency Audit (`npm audit --omit=dev --audit-level=high`):**
  - **Frontend:** `0 vulnerabilities`.
  - **Backend:** **`8 vulnerabilities (6 moderate, 2 high)`** — all transitive under `exceljs@4.4.0` (`unzipper <=0.12.4` high Zip Slip GHSA-2756-j7rr-9464; `glob <=14.0.5` & `uuid <11.1.1` moderate). **Action required before production:** replace or patch `exceljs` export dependency (or migrate XLSX generation to a clean library without `unzipper`).

## 2. Performance & Load Testing (`PROD-032`)
- `k6` CLI is not installed on this macOS host (`tests/load/smoke-normal-peak.js` and `tests/load/settlement-idempotency.js` remain ready for staging CI/k6 execution).
- Executed local Node.js benchmark ([run-local-benchmark.mjs](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/scripts/load-test/run-local-benchmark.mjs), `200` requests @ `20` concurrency against compiled `dist/src/server.js`):
  - `GET /api/v1/health/live`: `0%` errors, `4,137.7 RPS`, `p50=2.18ms`, `p95=12.60ms`, `p99=13.74ms`.
  - `GET /api/v1/health/ready` (live PG `SELECT 1`): `0%` errors, `6,913.9 RPS`, `p50=1.17ms`, `p95=16.47ms`, `p99=25.05ms`.
- Full 200-outlet / 50,000 orders/day endurance testing requires an authorized staging environment with `k6`.

## 3. Payment, SaaS Billing, Email, Printer & Legal Qualification
| Integration / Gate | Status | Evidence / Remaining Requirement |
|---|---|---|
| Cash POS & Manual Card | **QUALIFIED (Local)** | `test:phase3` PASS (shifts, splits, cash/card settlement, refunds, KOT, receipts). |
| Khalti / eSewa / Fonepay / NEPALPAY | **BLOCKED_EXTERNAL** | Adapters exist in `backend/src/modules/payment/providers/`; unverified settlement blocked `403`. Requires sandbox & live merchant credentials + public HTTPS callbacks. |
| Platform SaaS Billing | **CONDITIONAL_GO** | Invoice/plan/entitlement flows verified locally; requires separate platform merchant account for live collections. |
| Production Email (`PROD-030`) | **NOT_IMPLEMENTED** | `backend/src/mail/` is not yet implemented; requires dynamic provider adapter + SMTP credentials + SPF/DKIM/DMARC. |
| Sentry Monitoring (`PROD-021`) | **DEFERRED_EXTERNAL** | `sentry-instrument` skill reviewed; `SENTRY_DSN`/`SENTRY_ENVIRONMENT`/`SENTRY_RELEASE` env vars wired; SDK intentionally not connected without approved DSN & PII scrubbing config per `AGENTS.md` §5. |
| Physical Printers (`PROD-034`) | **BLOCKED_EXTERNAL** | Browser receipt/reprint verified; physical 58mm/80mm ESC/POS Nepali/English hardware testing pending. |
| Legal / IRD / CBMS (`PROD-037`) | **BLOCKED_EXTERNAL** | IRD/CBMS properly deferred; requires legal counsel confirmation (company, PAN/VAT, ToS, Privacy, NRB, IRD) before paid customers or live pilot. |
| Native Mobile (Android/iOS) | **DEFERRED** | Web-first release scope preserved; native mobile builds remain deferred. |

## 4. Installed Skills Used
- `sentry-instrument` (`SKILL.md` read; verified no unauthorized Sentry DSN/SDK installation without approved config).
- `agy-fast` rules respected (direct `read_file`, parallel tool execution; note `agy-fast_fast` MCP tools were not enabled in this session).
