# BREZZA-PILOT-001 — Pilot Entry & Exit Qualification Report

- **Date:** 2026-12-14 (Asia/Kathmandu)
- **Actual Enrolled Pilot Cafés:** `0` (Synthetic dry run only — no real merchant data or live customer transactions)
- **Live Operating Days Completed:** `0`
- **Live Customer Transactions:** `0`

---

## 1. Synthetic Dry-Run Verification Evidence
- `backend/tests/unit/pilot/pilot-reconciliation-dry-run.test.ts` (**2/2 PASS**):
  - `PILOT-WF-12`: Exact daily cash reconciliation (`Opening 5,000 + Cash Sales 12,450 − Refunds 450 + Cash-In 1,000 − Cash-Out 1,500 + Udharo Repayments 800 = Expected 17,300`; counted `17,250` → variance `-50.00`).
  - `PILOT-WF-09/10`: 3 Cappuccinos consume exact `54g` coffee, `450ml` milk, `15g` sugar; closing stock `1,436g` reconciles with Opening + GRN − Consumption − Wastage.
- Prior integrated suites verified in same workspace: `26/26` payment unit/contract/fixture tests, `test:phase1`, `test:phase2`, `test:phase3`, `test:phase5`, `test:phase6`, `test:phase7` (`8/8`), `inventory-concurrency` (`2/2`), `7/7` Playwright role E2E suites, `138/138` WCAG AAA contrast.

---

## 2. Independent Pilot Decisions (§18)

| Decision Scope | Status | Rationale |
|---|---|---|
| **Stage 0 — Internal Synthetic Dry Run** | **GO** | All local software, financial reconciliation, concurrency, security, and UI workflows verified. |
| **Stage 1 — Single-Café Live Pilot Entry (7–14 days)** | **NO_GO** | Blocked on external prerequisites: hosted production server + HTTPS/TLS, target-environment restore drill, physical 58mm/80mm thermal printer & hardware test, enrolled café agreement/consent, staff practical training, and applicable Nepal legal/IRD confirmation. |
| **Stage 1 Pilot Exit & Stage 2 Expansion (3–5 Cafés)** | **NOT_VERIFIED** | Cannot be evaluated until Stage 1 runs for 7–14 actual operating days with real merchant reconciliation and feedback. |
