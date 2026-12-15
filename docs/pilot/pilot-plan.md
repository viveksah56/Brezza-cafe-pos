# BREZZA-PILOT-001 — Controlled Café Pilot Plan, Staff Guide & Emergency Procedure

- **Date:** 2026-12-14 (Asia/Kathmandu)
- **Prerequisite Evidence Verified:** `docs/final-qualification/00-executive-summary.md`, `docs/production-readiness/30-final-production-report.md`, `docs/payment-integration/final-qualification/executive-summary.md`.

---

## 1. Staged Pilot Rollout Scope
1. **Stage 0 — Internal Synthetic Dry Run (Completed Locally):** Full POS, KDS, Waiter, Manager, Inventory, CRM/Udharo, Finance, and Cash/Refund reconciliation verified on synthetic data.
2. **Stage 1 — Single-Café Controlled Pilot (7–14 Operating Days, Cash-Only Web POS):** Blocked pending Entry Gates below. Unqualified digital gateways (Fonepay, eSewa, Khalti, NEPALPAY QR), native apps, and unapproved fiscal integrations remain **disabled**.
3. **Stage 2 — Expansion (3–5 Cafés):** Only after Stage 1 exit criteria and `BREZZA-PILOT-FIX-001` pass.

---

## 2. Pilot Entry Gates (§3)

| Entry Gate | Status | Evidence / Blocker |
|---|---|---|
| Tenant isolation, RBAC & RLS (`89` `FORCE RLS` tables) | **PASS** | `test:phase1`, `test:phase7` |
| Financial integrity & integer-paisa calculations | **PASS** | `pricing-engine` (`4/4`), `phase7-financial-fixtures` (`4/4`), `test:phase3` (`3/3`) |
| Cash POS & offline cash recovery | **PASS** (local) | `cash-fonepay` (`4/4`), `test:phase6` |
| Zero backend/frontend prod dependency CVEs | **PASS** | `npm audit --omit=dev` → `0` vulns (FE + BE) |
| Encrypted backup & local restore drill (`100%` parity) | **PASS** (local) | `docs/production-qualification/03-database-backup-restore-drill.md` |
| Production hosting, HTTPS/TLS & target-env restore drill | **BLOCKED** | External cloud hosting + DNS/TLS not provisioned |
| Physical hardware qualification (58mm/80mm printer, POS tablet, cash drawer) | **BLOCKED** | Physical café hardware not yet tested |
| Merchant agreement, owner consent & applicable Nepal legal/IRD confirmation | **BLOCKED** | External commercial/legal sign-off pending |
| Real staff practical training & support coverage | **BLOCKED** | Requires enrolled pilot café staff |

---

## 3. Daily Café Workflow & Quick Staff Guide (English / नेपाली)

### Opening / पसल खोल्दा
- Confirm internet, POS screen, and 58mm/80mm receipt printer are online (`इन्टरनेट, POS र प्रिन्टर अनलाइन छ भनी जाँच गर्नुहोस्`).
- Open Cashier Shift and count exact **Opening Float** (`शिफ्ट खोल्नुहोस् र सुरुको नगद गन्ती गरी प्रविष्ट गर्नुहोस्`).
- Verify menu item availability (86'd items) and low-stock alerts (`मेनु र स्टक अवस्था जाँच गर्नुहोस्`).

### During Operations / सेवा सञ्चालन गर्दा
- **Cash Checkout:** Enter tendered cash; verify change; issue receipt (`नगद प्राप्त रकम राख्नुहोस्, फिर्ता रकम जाँच गरी बिल दिनुहोस्`).
- **Pending / Uncertain Payments (`अनिश्चित भुक्तानी`):** **NEVER** ask the customer to pay again while a payment shows *"Payment status uncertain. Do not pay again."* Call the branch manager to verify (`भुक्तानी स्थिति अनिश्चित देखिएमा ग्राहकलाई फेरि तिर्न नलगाउनुहोस्; म्यानेजरलाई जानकारी दिनुहोस्`).

### Closing / पसल बन्द गर्दा
- Complete or carry forward open orders (`बाँकी अर्डरहरू पूरा गर्नुहोस्`).
- Count physical drawer cash and reconcile against **Expected Closing Cash**: `Opening Float + Cash Sales − Cash Refunds + Cash-In − Cash-Out + Cash Udharo Repayments`.
- Log any cash variance with reason and manager review — never edit historical orders to force a match.

---

## 4. Incident Severity & Emergency Operating Procedure (§11–§12)
- **P0 (Immediate Stop & Escalate):** Lost committed order, duplicate collection, cross-tenant exposure.
- **P1 (Urgent Workaround):** Checkout unavailable, persistent printer failure.
- **P2 / P3:** Tracked in incident register (`OPEN → TRIAGED → INVESTIGATING → FIXED → REGRESSION_VERIFIED → CLOSED`).
- **Emergency Steps:** (1) Stop affected method → (2) Preserve evidence/references (never reset DB) → (3) Notify owner & support → (4) Switch only to approved safe cash/manual workflow → (5) Reconcile & run regression tests before resuming.
