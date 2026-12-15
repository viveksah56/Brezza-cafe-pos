# BREZZA-FRONTEND-FUNCTIONAL-001 — Route Coverage

- **Source Fingerprint (SHA-256):** `a884bfc0c259f8c34482bad18f039f3bd1b7e7b7a6f1371aa2912bb4d82d332a`
- **Canonical Router:** `frontend/src/app/router/route-config.tsx`
- **Verified Frontend Routes:** **186** unique `<Route path="...">` declarations
- **Shared Components:** **49** `.tsx` primitives under `frontend/src/components/shared/`
- **Prisma Data Models:** **98** models across **26** schema files (`backend/prisma/`)
- **Playwright Specifications:** **14** E2E specs in `frontend/tests/e2e/` + responsive/role specs in `frontend/tests/responsive/` & `frontend/tests/roles/` (**33** total Playwright tests)

All 186 routes are mapped in `docs/design-audit/route-coverage.json` and `docs/master-qualification/route-coverage.json`. Public routes, Platform Admin routes, Owner/Manager/Multi-Outlet routes, POS/Cashier/Waiter/KDS routes, Inventory/Finance/CRM/Payment routes, and Auth recovery routes are wired to live Express 5 backend modules.
