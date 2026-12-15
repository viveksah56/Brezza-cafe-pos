# Pilot Entry Requirements Checklist (`BREZZA-PILOT-001`)

| Entry Requirement | Status | Evidence / Blocker |
|---|---|---|
| No unresolved critical (P0) security defects | **PASS** | `phase1` (4/4), `phase7` (8/8): `chiyapos_runtime` non-superuser, `FORCE ROW LEVEL SECURITY`, CORS/Helmet, auth `401`. |
| Financial calculations & integer-paisa BigInt | **PASS** | `pricing-engine.test.ts`, `phase2`, `phase3`, `db:seed:verify` (`17,993` orders = `2,653,562,304` paisa, `reconciled: true`). |
| Tenant isolation verified | **PASS** | `phase1`, `phase7`, `list-optimization.test.ts` (cross-tenant rejection verified). |
| Web Cash POS functionality verified | **PASS** | `phase2` + `phase3` + Playwright E2E (`platform-admin-master.spec.ts` `3/3`, 0 axe violations). |
| Staff authentication & RBAC secure | **PASS** | JWT + refresh rotation, PIN lockout, RBAC guards verified in `phase1` & `phase7`. |
| Subscription & quota enforcement | **PASS** | `subscription-master.test.ts` (`3/3`) + `/admin/billing/invoices/:id` receipt & Excel/PDF exports (`200 OK`). |
| Database backup & isolated restore | **BLOCKED (`EXT-003`)** | Requires production/staging hosting environment. |
| Production Docker/TLS/SMTP infrastructure | **PARTIAL (`INFRA-001`)** | `Dockerfile` aligned; `docker` CLI missing on local host. |
| Physical thermal receipt printing | **BLOCKED (`EXT-002`)** | No physical ESC/POS thermal printer attached on host; browser print & PDF receipts verified. |
| Live digital payment gateways | **BLOCKED (`EXT-002`)** | Live eSewa/Khalti/Fonepay merchant credentials not provisioned. |
| Authorized café owner participation | **NOT_STARTED (`EXT-PILOT-001`)** | No real café participants recruited yet; internal simulation executed instead. |
