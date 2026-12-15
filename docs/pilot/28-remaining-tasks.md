# Remaining Pilot Tasks & Fix Plan (`BREZZA-PILOT-001`)

| Priority | Task / Blocker | Scope | Acceptance Criteria |
|---|---|---|---|
| **P1** | `INFRA-001` | Production Docker Compose, TLS/DNS, SMTP, & backup/restore | Run `docker compose -f compose.production.yml up -d`, verify `/api/v1/health/ready`, TLS, SMTP, and isolated backup restore. |
| **P1** | `EXT-002` | Physical thermal printer & live digital payment gateways | Verify ESC/POS receipt printing and live/sandbox eSewa, Khalti, Fonepay webhook settlement. |
| **P1** | `FLUTTER-API-001` / `EXT-001` | Mobile POS & Purchasing | Wire `purchase_order_page.dart` to `/api/v1/inventory/suppliers` + `/api/v1/inventory/purchase-orders`, run `flutter analyze` & `flutter test`, and verify Android/iOS builds. |
| **P1** | `EXT-PILOT-001` | Real Café Recruitment & UAT | Obtain signed consent from Pilot Cafés A, B, and C; run staff training and 14-day supervised pilot; log owner/staff interviews and scorecard. |
| **P2** | `FE-CONSOLE-001` | Vite dev console `<script>` warning | Trace non-JSX `<script>` warning (`0` `<script` tags in `frontend/src/`). |
| **P3** | `IRD-CBMS-001` | Nepal IRD CBMS integration | Deferred until official IRD CBMS credentials and sandbox are provisioned. |
