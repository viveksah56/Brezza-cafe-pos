# BREZZA-EDGE-CASE-FINAL-001 — Operational Edge Cases & Business Lifecycle Qualification

**Date:** 2026-12-15  
**Scope:** Complete operational edge-case qualification across Merchant & Staff Lifecycles, Overnight Daily Operations, Resource Dependency Validation, Concurrent Operations, Nepal Date/Timezone/Fiscal Boundaries, Property-Based Financial Invariants, Order/Kitchen/Inventory/Subscription Exceptions, and Failure/Recovery Readiness.

---

## 1. Edge-Case Hardening Implemented

| ID | Area | Implementation | Verification |
|---|---|---|---|
| `EDGE-001` | Overnight Business Date vs. Calendar Date (`Asia/Kathmandu`) | Extended `getKathmanduDayBounds(refDate, cutoffHour)` in `backend/src/modules/localization/nepal-calendar.service.ts` with configurable overnight cutoff (`0..6` hours) and half-open `[startUtc, endUtc)` bounds so past-midnight sales map to the operational business date with zero double-counting or omission. | `operational-edge-cases.test.ts` PASS |
| `EDGE-002` | Last-Active-Owner Protection on Staff Deactivation | Added `409 LAST_OWNER_PROTECTION` guard in `updateStaffStatus()` (`backend/src/modules/tenant/services/tenant.service.ts`) alongside immediate `RefreshToken` revocation and `SELF_DEACTIVATE_FORBIDDEN` check so a café can never lose its final active business owner. | `npm run build` + `business-logic-lifecycle.test.ts` PASS |
| `EDGE-003` | Centralized Resource-Dependency & Safe-Archival Policy | Created `backend/src/modules/platform-admin/lifecycle/resource-dependency.guard.ts` (`evaluateResourceDisposition`) covering all 14 resource types (Categories, Products, Variants, Recipes, Suppliers, Customers, Staff, Tables, Kitchen Stations, Payment Accounts, Registers, Outlets, Plans, Tax Configs) — blocking deactivation when unresolved obligations exist and enforcing archive/deactivate over destructive hard-delete whenever historical references exist. | `operational-edge-cases.test.ts` PASS |
| `EDGE-004` | Property-Based Financial Invariants (200 Cases) | Verified zero-value orders, fixed discounts bounded to subtotal, exclusive/inclusive 13% VAT + 10% Service Charge, non-negative payables, exact integer-paisa accounting conservation, and `allocateLargestRemainder()` split-bill conservation across 200 deterministic fuzz cases. | `operational-edge-cases.test.ts` PASS |

---

## 2. Executed Cross-Stack Regression Results

| Suite | Result |
|---|---|
| Backend Build (`prisma generate` + `tsc` + `tsc-alias`) | **PASS** (0 errors) |
| Backend Domain, Lifecycle, Payment, Pricing, Pilot, Printing & Edge-Case Tests | **PASS** (**68/68 tests, 18 suites, 0 failures**, 505ms) |
| Frontend Lint & Production Build (`eslint .` + `tsc -b && vite build`) | **PASS** (0 errors/warnings) |
| Frontend WCAG Contrast Audit (`check-contrast.mjs --report`) | **PASS** (**138/138** Light & Dark) |
| Flutter Mobile Analyze & Tests (`flutter analyze` + `flutter test`) | **PASS** (0 errors/warnings, **33/33 tests**) |
| PostgreSQL Multi-Tenant Isolation (`chiyapos_runtime`) | **PASS** (**89** `FORCE ROW LEVEL SECURITY` tables) |

---

## 3. Release Decisions by Scope

| Scope | Decision | Remaining External Prerequisites |
|---|---|---|
| **Local / Synthetic Staging Codebase** | **GO** | None (0 P0/P1 defects; all 101 automated backend + mobile tests and 138 contrast checks passing). |
| **Cash-Only Pilot Café Operations** | **CONDITIONAL_GO** | Provision hosted TLS/Nginx/off-host backups, complete physical thermal printer test, sign pilot café agreement. |
| **Live Digital Payments (Fonepay / eSewa / Khalti / NEPALPAY)** | **NO_GO (Externally Blocked)** | Official merchant UAT/prod credentials, NCHL NEPALPAY spec, and live settlement sign-off. |
| **Public Commercial Launch / IRD Fiscal Billing** | **NO_GO (Externally Blocked)** | Hosted HA deployment, external security pen-test, and Nepal IRD electronic billing approval where applicable. |
