# BREZZA-NOTIFICATION-001 — Centralized Notification & Communication System

**Date:** 2026-12-15  
**Scope:** Backend (`backend/src/modules/notifications/`), React Web (`frontend/src/features/notifications/`), Flutter Mobile (`mobile/lib/features/notifications/`).

## 1. Architecture & Endpoints
Mounted at `/api/v1/notifications` with `requireAuth`, RBAC (`OWNER` / `ADMIN` for delivery diagnostics), and strict `(tenantId, userId)` isolation:
- `GET /api/v1/notifications` — Server-side paginated inbox (`pageSize` default 20 / max 100), category/priority/unread/search filters, and independent authoritative `unreadCount`.
- `GET /api/v1/notifications/unread-count` — Lightweight unread count badge endpoint.
- `PATCH /api/v1/notifications/:id/read` & `PATCH /api/v1/notifications/:id/unread` — Idempotent read-state updates.
- `PATCH /api/v1/notifications/read-all` — Cutoff-based mark-all-read so concurrently arriving notifications remain unread.
- `GET /api/v1/notifications/preferences` & `PATCH /api/v1/notifications/preferences` — Channel toggles, quiet hours (`Asia/Kathmandu`), language (`en`/`ne`), and mandatory `CRITICAL` alert bypass.
- `POST /api/v1/notifications/devices` & `DELETE /api/v1/notifications/devices/:id` — Tenant/user-scoped push token registration & logout disassociation.
- `GET /api/v1/notifications/admin/deliveries` & `POST /api/v1/notifications/admin/deliveries/:id/retry` — Authorized delivery queue diagnostics and manual retry.

## 2. Canonical Enums, Templates & Providers
- **Channels:** `IN_APP`, `PUSH`, `EMAIL`, `SMS` (SMS blocked for ordinary kitchen events; external providers stay safely gated until credentials are configured).
- **Priorities:** `LOW`, `NORMAL`, `HIGH`, `CRITICAL` (`CRITICAL` security & uncertain payment alerts bypass quiet hours).
- **Delivery States:** `QUEUED`, `PROCESSING`, `ACCEPTED`, `DELIVERED`, `FAILED`, `RETRY_SCHEDULED`, `UNKNOWN`, `SUPPRESSED`, `EXPIRED`.
- **Templates:** Versioned EN/NE templates with HTML escaping to prevent template injection.

## 3. Verification
- **Backend:** `npm run build` PASS, `19/19` unit tests across `7` suites PASS (including `notifications.test.ts` + `cross-platform-contract-parity.test.ts`).
- **Frontend:** `npm run lint` (`0` errors/warnings), `npm run build` PASS.
- **Mobile:** `flutter analyze` (`0` errors/warnings), `flutter test` `33/33` PASS.

## 4. External Provider Prerequisites
- Live Firebase Cloud Messaging / APNs push certificates, production SMTP relay, and authorized Nepal Sparrow SMS credentials remain externally gated and disabled until provisioned.
