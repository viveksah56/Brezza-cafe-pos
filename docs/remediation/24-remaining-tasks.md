# BREZZA-REMEDIATION-001 — Remaining Tasks & External Blockers

| Task ID | Priority | Status | Blocker / Gap | Required Next Action |
|---|---|---|---|---|
| `FLUTTER-API-001` | P1 | `IMPLEMENTED` (Static/Test Blocked) | `EXT-001`: `flutter` and `dart` SDKs are not installed on this host; `purchase_order_page.dart` still uses local state. | Wire `purchase_order_page.dart` to `/api/v1/inventory/suppliers` + `/api/v1/inventory/purchase-orders`, then run `flutter analyze` and `flutter test` on a machine with Flutter SDK + Android/iOS toolchains. |
| `INFRA-001` | P1 | `PARTIAL` | `docker` CLI is not installed on this host (`backend/Dockerfile` `HEALTHCHECK` updated to `127.0.0.1:${PORT:-8000}/api/v1/health`). | Run `docker compose -f compose.production.yml config` and smoke-test full stack containers in CI or Docker-enabled environment. |
| `FE-CONSOLE-001` | P2 | `PENDING` | `react-dom_client.js` logs a dev-mode `<script>` warning (`batch_search` confirmed **0** `<script` tags in `frontend/src/` JSX). | Identify whether warning originates from `index.html` or Vite dev/extension injection and clean if project-owned. |
| `IRD-CBMS-001` | P3 | `DEFERRED` | `EXT-002`: Official Nepal IRD CBMS API credentials and sandbox endpoint unavailable. | Enable once IRD CBMS credentials and test environment are provisioned. |
| `EXT-002` / `EXT-003` | P1 (Commercial) | `EXTERNAL_BLOCKED` | Live payment gateways (eSewa/Khalti/Fonepay), production TLS domain, SMTP, and SMS/OTP providers. | Configure production secrets and verify sandbox/live webhooks prior to commercial launch. |
