# Brezza_Cafe_Pos_System — Product & Technical Specification

> Reference extracted from *Cafe POS SaaS for Nepal: Product and Technical Documentation (Version 2.2, Dec 6, 2026)*.
> Note: Mobile client in this repo uses **Flutter** (`mobile-app/`), web dashboard uses **React + Vite + TypeScript** (`frontend/`), and API server uses **Node.js + Express + TypeScript + Prisma + PostgreSQL** (`backend/`).

---

## 1. Executive Summary & Market Positioning
- **Product**: Cloud-based, offline-capable POS and back-office SaaS for cafes in Nepal, sold as a monthly per-outlet subscription in NPR (`Starter`, `Growth`, `Pro`).
- **Core Differentiators**:
  1. Recipe-level inventory that deducts ingredients automatically per drink.
  2. Nepal-first payments (Fonepay QR, eSewa, Khalti, Bank QR / ConnectIPS, Cash, Card record, Credit / Udharo) with reconciliation.
  3. Offline-first reliability (local DB + idempotent outbox sync).
  4. Plain-language profit insights, bilingual English/Nepali (Devanagari) UI & receipts, and Bikram Sambat (BS) date display.

---

## 2. Nepal-Specific Requirements
- **VAT & Service Charge**: Standard VAT is 13% (`1300` basis points); service charge configurable per outlet (`0` default or `1000` bp).
- **IRD / CBMS Compliance (Phased)**:
  - Never claim "IRD approved" until holding official approval.
  - Sequential, gap-free invoice numbering per outlet & fiscal year (Nepal fiscal year starts in Shrawan, mid-July).
  - Immutable invoice records (`invoices` table, append-only with hash chain `prev_hash` / `hash`, 6-year retention).
  - CBMS transmission with retry queue & failure alerts.
- **Currency**: NPR only at launch, stored as **integer paisa** (`bigint`, never floats). Rates stored as **integer basis points** (`1300 = 13.00%`).
- **Time**: Store all timestamps as `timestamptz` in **UTC**; convert to `Asia/Kathmandu` / Bikram Sambat (BS) only at the UI edge.
- **Privacy**: Nepal's Individual Privacy Act, 2018 applies to customer phone/name (`customers.consent_at`).

---

## 3. Users & Roles
| Role | Capabilities |
| :--- | :--- |
| **Platform Admin** | Manage tenants, plans, billing, support access, feature flags |
| **Owner** | Everything for their business: outlets, menu, staff, reports, subscription |
| **Manager** | Outlet operations, discounts, voids, stock, reports |
| **Cashier** | Take orders, accept payments, print receipts, open/close own shift |
| **Barista / Kitchen** | View and update order queue on KDS / barista display |
| **Waiter (optional)** | Take table orders on phone or tablet |

- **Manager PIN Override**: Required for discounts above limit, voids before payment, refunds after payment (works offline against locally stored hashed PIN).

---

## 4. Plans & Feature Gating
- **Starter** (1 outlet, 3 staff, NPR 1,500–2,500/mo): Order screen, modifiers, receipts (print, PDF, WhatsApp/Viber), cash & manual QR, daily reports, shifts, staff PINs, basic audit log (30-day window).
- **Growth** (1–3 outlets, 15 staff, NPR 4,000–6,000/mo): Everything in Starter + KDS / Barista display, table management, recipe-based inventory & costing, loyalty & Udharo ledger, QR reconciliation, Tally export, standard audit log (12-month window) + exception alerts.
- **Pro** (Unlimited outlets & staff, NPR 8,000+/outlet/mo): Everything in Growth + multi-outlet & central menu, advanced analytics, QR table ordering, webhooks & public API, full audit log (tamper verification, PDF export, price history restore, privacy & support access logs).
- **Plan Enforcement**: Enforce in 3 places: API middleware (`planGuard`), UI (hide or show upgrade prompt), and background jobs.

---

## 5. Multi-Tenancy, Security & Data Model
- **Hierarchy**: `Tenant (business)` → `Outlet` → `Terminal/Device`.
- **PostgreSQL Row-Level Security (RLS)**: Shared database & schema with `tenant_id` on every business table; API sets `SET LOCAL app.tenant_id = ...` inside each request transaction.
- **Auth**:
  - Owner/Manager: Email/phone + password (Argon2id), short-lived JWT access token (15m) + rotating refresh token.
  - Staff: PIN login (`POST /auth/pin-login`) on a registered device (`X-Device-Id`), rate-limited with lockout.
- **Core Tables**:
  - Tenancy/Access: `tenants`, `outlets`, `users`, `devices`
  - Menu: `categories`, `items`, `item_outlet_overrides`, `modifier_groups`, `modifiers` (soft-deleted via `deleted_at`, tracked by per-tenant `version`)
  - Orders/Payments/Shifts: `orders` (idempotent `client_uuid`, `price_mismatch`), `order_items` (immutable snapshot), `payments` (`cash`, `qr`, `card`, `wallet`, `credit`), `shifts`
  - Inventory: `ingredients` (`g`, `ml`, `piece`), `recipes`, `stock_movements` (`purchase`, `sale`, `waste`, `adjust`, `transfer`)
  - Customers/Loyalty: `customers`, `customer_ledger` (`udharo`, `payment`, `points_earned`, `points_redeemed`)
  - Compliance/Sync/Audit: `invoices`, `sync_receipts`, `audit_logs` (append-only, hash-chained), `audit_seals`, `audit_rules`, `audit_alerts`
  - SaaS Billing: `plans`, `plan_features`, `tenant_features`, `subscriptions`, `subscription_invoices`, `support_access`

---

## 6. API & Sync Protocol (`/api/v1`)
- **Conventions**:
  - JSON, UTF-8, `camelCase` fields, money fields end in `Paisa`, timestamps ISO 8601 UTC.
  - Tenant resolved from authenticated token (never URL or body).
  - Cursor-based pagination (`?limit=50&cursor=...`, returns `nextCursor`).
  - Typed error envelope: `{ "error": { "code": "...", "message": "...", "details": {...}, "requestId": "..." } }`.
  - Stable error codes: `AUTH_INVALID`, `TOKEN_EXPIRED`, `FORBIDDEN_ROLE`, `PLAN_FEATURE_LOCKED`, `PLAN_LIMIT_REACHED`, `SHIFT_CLOSED`, `ITEM_UNAVAILABLE`, `PRICE_MISMATCH`, `DEVICE_REVOKED`, `APP_UPDATE_REQUIRED` (HTTP 426).
- **Offline Sync**:
  - `POST /sync/push`: Batch of outbox events (`clientUuid`, `deviceId`, `type`, `createdAt`, `payload`). Each item runs in its own DB transaction; server recomputes totals via shared pricing engine and flags `price_mismatch` instead of dropping paid sales.
  - `GET /sync/pull?since=version&limit=500`: Incremental changes + tombstones (`op: "upsert" | "delete"`).
  - `POST /sync/heartbeat`: Outbox size, clock skew, last sync time.
- **Backend Middleware Order**:
  1. Request ID & structured logging
  2. Helmet & CORS
  3. Rate limiting
  4. Body parsing with size limit
  5. Authentication (token or device key)
  6. Tenant context (`SET LOCAL app.tenant_id`)
  7. Plan guard
  8. Zod validation
  9. Route handler
  10. Central error handler

---

## 7. MVP Backlog & Milestones
- **MVP Epics (`E1`–`E12`)**:
  - `E1` Foundation (auth, tenancy + RLS, device registration)
  - `E2` Menu (categories, items, modifiers, CSV import, Nepali names)
  - `E3` Pricing engine (discounts, service charge, VAT, rounding)
  - `E4` Order screen (order types, cart, modifiers, hold orders, basic tables)
  - `E5` Payments (cash, manual QR w/ ref, split tender, change)
  - `E6` Receipts & printing (ESC/POS, Nepali text, PDF/WhatsApp/Viber share)
  - `E7` Offline sync (local SQLite, outbox, push/pull, retries, heartbeat)
  - `E8` Shifts & reports (open/close shift, cash count, daily/item reports)
  - `E9` Staff & roles (PIN login, manager override, audit log)
  - `E10` Subscription (plans, feature flags, limits, trial, billing status)
  - `E11` Operations (logging, alerts, backups, runbooks, support access)
  - `E12` Release (beta testing, onboarding)
- **Milestones**: `M1` Walking skeleton → `M2` Usable counter → `M3` Pilot ready → `M4` Paid launch.

---

## 8. Project Plan, Sprint Roadmap & What to Do First (Chapter 31, v2.2)

> Supersedes indicative dates in earlier chapters. Paid launch targets **Week 34** (two-week sprints `S1`–`S15`), followed by post-launch releases `1.1`, `1.2`, `2.0`, and `Compliance`.

### 8.1 Phases & Go/No-Go Gates
| Phase | Weeks | Goal | Exit Gate |
| :--- | :--- | :--- | :--- |
| **P0 Discovery & Setup** | 1–4 | 15–20 owner interviews, compliance decision (Option A/B/C), wireframes, company & store accounts, repo + CI | **G0**: Build approved |
| **P1 Foundation** | 5–10 (`S1`–`S3`) | Auth, tenancy + RLS, menu, pricing engine, first order synced end-to-end | **M1 / G1**: Walking skeleton & MVP scope frozen |
| **P2 Counter MVP** | 11–20 (`S4`–`S8`) | Full order & payment flow, receipts, printing, shifts, reports, roles, full-shift offline | **M2**: Usable counter |
| **P3 Pilot** | 21–30 (`S9`–`S13`) | Hardening, owner mode, monitoring, live pilots at 3–5 cafes, subscription & plan gating | **M3 / G2** (Wk 24): Pilot ready |
| **P4 Launch** | 31–34 (`S14`–`S15`) | Support process, legal docs, public store listing, restore drill, security review, load test | **M4 / G3**: Paid launch |

### 8.2 What to Do First (Critical Path & Sprint Order)
1. **Immediate / Week 1–4 (Discovery & Dependencies)**:
   - Register company + obtain PAN/VAT (needed by **Week 4** to avoid delaying store accounts & billing).
   - Consult IRD / tax advisor and choose compliance path (Option C phased recommended, by **Week 4**).
   - Apply for Apple Developer & Google Play accounts as soon as company exists (needed by **Week 10**).
   - Conduct 15–20 cafe owner interviews & lock 3–5 pilot cafes with written agreements.
2. **S1 (Weeks 5–6) — Foundation**:
   - Monorepo, CI, `.env` environments, **Auth**, **Tenants + Row-Level Security (RLS)**, and **Device Registration** (`POST /devices/register`).
3. **S2 (Weeks 7–8) — Menu & Local DB**:
   - Menu API (`categories`, `items`, `modifiers`) + CSV import, mobile app shell, local SQLite/offline schema, and `GET /sync/pull` menu sync.
4. **S3 (Weeks 9–10) — Pricing & Walking Skeleton (M1 / G1)**:
   - Shared pricing engine (discounts, service charge, VAT, rounding) with property tests, first order screen, local outbox write + `POST /sync/push` end-to-end.
5. **S4–S8 (Weeks 11–20) — Counter MVP (M2)**:
   - `S4`: Full order screen (modifiers, order types, held orders, cart).
   - `S5`: Payments (cash, manual QR w/ ref, split tender), shift open/close.
   - `S6`: Bilingual receipts (Nepali Devanagari bitmap rendering), PDF/WhatsApp share, LAN/Bluetooth ESC/POS printing.
   - `S7`: Offline sync hardening (retries, heartbeat, deltas, local migrations).
   - `S8`: Reports, roles & PIN, manager override, basic audit (order timeline, void/refund/discount lists).
6. **S9–S15 (Weeks 21–34) — Pilot & Paid Launch (M3 → M4)**:
   - `S9–S10`: Printer matrix, Nepali text, low-end device perf, offline test suite, owner mode basics, push alerts, `/app/config`, monitoring/backups/runbooks.
   - `S11–S13`: Pilot go-live (2 → 5 cafes via TestFlight/Play), subscription & plan gating, billing collection, admin console, onboarding tools.
   - `S14–S15`: Support, terms/privacy, restore drill, security review, load test, public release (**G3 Paid Launch**).

### 8.3 Post-Launch Releases
- **Release 1.1 Operations** (Launch +1–3m): Barista display, table management, Udharo ledger, Viber/WhatsApp receipts, daily closing report, void/discount alerts, standard audit viewer, Tally export.
- **Release 1.2 Inventory & Growth** (Launch +3–6m): Recipe inventory & costing, stock audit, loyalty, QR payment reconciliation, supplier ordering, customer feedback.
- **Release 2.0 Scale** (Launch +6–12m): Multi-outlet, advanced analytics, QR table ordering, public API & webhooks, web dashboard, full Pro audit features.
- **Compliance Module** (Parallel from Launch +3m): Immutable invoice engine, CBMS integration, IRD certification submission.

### 8.4 Scope Control Rules
1. After **G1 (Week 10)**, MVP scope changes require a written change request; adding an item requires removing one of equal size.
2. Anything touching **money, sync, or printing** requires automated tests before it counts as done.
3. If a milestone slips by more than one sprint, re-plan remaining phases before continuing.
