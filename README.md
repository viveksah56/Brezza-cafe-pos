# Brezza Café POS (ChiyaPOS)

**Multi-Tenant Café, Bakery & Restaurant POS SaaS Platform for Nepal** — built as a unified monorepo spanning **Node.js / Express 5 / Prisma / PostgreSQL Backend**, **React 19 / Vite / Tailwind CSS v4 Web Application**, and **Flutter Android & iOS Mobile POS Application**.

---

## Core Architecture & Engineering Highlights

- **Strict Multi-Tenant Isolation:** PostgreSQL `FORCE ROW LEVEL SECURITY` (`89` RLS-enforced tables) running under the restricted `chiyapos_runtime` database role — zero cross-tenant data leakage.
- **Authoritative Integer-Paisa Financial Engine:** Every monetary amount is stored and computed in integer paisa (`BigInt` on backend & Flutter mobile; `100 paisa = 1 NPR`) with basis points for percentages — zero floating-point rounding drift.
- **Cookie-First Security & RBAC:** Server-managed `HttpOnly` access/refresh cookies with refresh-token rotation, reuse detection, CSRF double-submit protection (`X-CSRF-Token`), Argon2id password/PIN hashing, and global audit logging.
- **Single Source of Truth Contracts:**
  - Prisma-owned domain enums synchronized with frontend `domain.enum.ts` and verified by automated parity tests (`BREZZA-ENUM-STANDARD-001`).
  - Single root `.env` configuration validated via Zod (`BREZZA-ENV-STANDARD-001`).
- **Unified Design System:** Canonical Brezza brand identity (Primary Teal `#007A87`, Café Amber `#E06A3B`, Warm Cream `#FDFBF7`), Light & Dark modes, `138/138` WCAG contrast checks passing, and 21st.dev-inspired SaaS primitives across web and mobile.

---

## Complete Feature Matrix

### 1. Front-of-House & Daily Operations
- **POS Cashier Terminal:** Fast touch-friendly catalog, search, variants/modifiers, live cart & split-bill checkout, discounts with manager approval, prepaid & post-service workflows, keyboard shortcuts (`F8` Cash, `F9` Verify Pending), and thermal ESC/POS receipt printing (`58mm` / `80mm`).
- **Kitchen & Barista Display System (KDS):** Real-time kitchen order tickets (KOT), station queues, status progression (`Pending → Preparing → Ready → Served`), and one-tap bump actions.
- **Floor & Table Management:** Responsive table grid, live table availability (`Available`, `Occupied`, `Reserved`), guest seating, order attachment, and table clearing.
- **Waiter Workspace:** Mobile-first service flow — view ready-to-serve kitchen tickets, mark items served, manage tables, and jump straight into taking orders.
- **Shift & Cash Drawer Management:** Opening float tracking, expected drawer cash calculation (`Float + Cash Sales − Cash Refunds`), physical cash count reconciliation, and shift closure.
- **Offline-First Cash POS:** Local IndexedDB/Dexie (Web) and SQLite Drift outbox (Flutter Mobile) for uninterrupted cash orders with safe online replay.

### 2. Multi-Tenant Payment Orchestration (Nepal)
- **Supported Methods:** Cash, **Fonepay Dynamic QR**, **eSewa ePay v2**, **Khalti KPG-2**, **NEPALPAY QR**, Static QR, Bank Transfer, and Manual Card Terminal.
- **Write-Only Encrypted Merchant Credentials:** AES-256-GCM encrypted credential storage with versioned key rotation; secrets are never returned after save.
- **Outlet Override → Tenant Default Hierarchy:** Per-outlet merchant credentials with explicit outlet disablement (never silently falls back to tenant default).
- **Duplicate Prevention & Recovery:** Payment intent reservations, idempotency keys, circuit-breaker health monitoring, uncertain-payment safeguards (*"Payment status uncertain. Do not pay again."*), automated recovery sweeps, full/partial/split refunds, dispute handling, and settlement reconciliation.

### 3. Menu, Inventory & Purchasing
- **Menu & Availability (86):** Categories, multilingual items (English & Nepali), base & outlet pricing, variants/modifiers, and instant 86'd out-of-stock toggles pushed across POS & Waiter terminals.
- **Inventory & Stock Control:** Ingredients, units & conversions, stock movement ledger, low-stock alerts, physical stock counts, wastage logging, and inter-outlet stock transfers.
- **Recipe BOM & Costing:** Bill-of-materials recipe mapping and automated ingredient cost/margin tracking.
- **Suppliers & Purchase Orders:** Supplier directory and multi-line purchase order creation & receiving.

### 4. Customers, Loyalty & Udharo (Credit)
- **CRM & Loyalty:** Customer directory, purchase history, segmentation, feedback, loyalty point accrual & reward catalog.
- **Udharo Credit Ledger:** Approved customer credit limits, outstanding & overdue balance tracking, and idempotent Udharo repayment collection.

### 5. Finance, Accounting & Nepal Tax Compliance
- **Unified Financial Workspace:** Sales & revenue, operating expenses, COGS, Profit & Loss (P&L), cash flow, cash/bank accounts, receivables, payables, financial periods, and transaction ledger.
- **Reports & Nepal IRD VAT (13%):** Authoritative 10% Service Charge + 13% VAT reporting, revenue composition charts, and PDF/XLSX exports.

### 6. Multi-Outlet, Tenant Branding, Staff, Security & Platform Administration
- **Tenant Café Branding & Cloudinary Media (`/settings/branding`):** Café owners upload their own logo via **Cloudinary** (signed SHA-1 uploads to tenant-scoped folders, PNG/JPEG/WebP up to 5 MB) and customize business name, PAN/VAT number, address, phone, email, tagline, and receipt headers/footers — while the **immutable platform copyright** (`© 2026 Bibek Sah · Brezza Café POS. All rights reserved.`) remains locked across web, mobile, and thermal receipts.
- **Multi-Outlet Management:** Centralized branch directory, outlet performance comparison, branch switcher, and cross-outlet inventory transfers (strictly scoped to one café tenant).
- **Branch Manager Workspace:** Operational control center for shifts, cash registers, and pending discount/void/refund approval requests.
- **Staff, Roles & PIN Unlock:** Role-based access control (Owner, Manager, Cashier, Waiter, Kitchen, Accountant) and fast 4-digit Staff PIN terminal unlock.
- **Platform Admin (`/admin`):** SaaS tenant directory, versioned subscription plans & feature entitlements, SaaS billing/invoices, platform payment settings, support tickets, and telemetry.
- **Audit & Security Log:** Immutable severity-tagged audit trail (`Info`, `Warning`, `Critical`) with search and device/session management.
- **Public SaaS Website:** Marketing landing pages, feature showcases, pricing plans, and self-service café onboarding.

---

## Tech Stack & Monorepo Structure

```text
brezza-cafe-pos/
├── backend/          # Node.js, Express 5, TypeScript, Prisma 7, PostgreSQL (FORCE RLS), Redis
│   ├── prisma/       # 98 Prisma models across domain schemas & 9 migrations
│   ├── src/          # 28 modular MVC backend modules, 269 REST endpoints, payment adapters
│   └── tests/        # Unit, enum-contract-sync, security, and integration test suites
├── frontend/         # React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, TanStack Table v9 & Query
│   ├── src/          # 186 routes, canonical shared SaaS primitives, Dexie offline queue, i18n (EN/NE)
│   └── tests/        # Playwright E2E, visual QA, contrast, and cross-browser auth specs
├── mobile/           # Flutter (Android & iOS), Riverpod, GoRouter, Dio, Drift SQLite, fl_chart
│   ├── lib/          # 30+ mobile screens, unified design system, ESC/POS thermal receipt builder
│   └── test/         # Design system, money precision, model, and widget test suites
├── infra/            # Nginx, Docker production/staging configs, encrypted backup & restore scripts
├── packages/         # Shared OpenAPI contracts and design tokens
├── docs/             # Architecture ADRs, env schema, code standards, and qualification reports
└── docker-compose.yml
```

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20` & **npm**
- **PostgreSQL** `>= 16` (with `chiyapos_runtime` role & RLS migrations)
- **Flutter SDK** `>= 3.24` (for mobile development)

### 1. Environment Configuration
Brezza uses a **single canonical root `.env` file** (`brezza-cafe-pos/.env`, gitignored). See [docs/code-standards/env-schema.md](docs/code-standards/env-schema.md) for all required variables (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MERCHANT_SECRET_KEY`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_FOLDER`, `VITE_API_BASE_URL`, etc.).

### 2. Backend Setup & Run
```bash
cd backend
npm install
npm run db:generate
npx prisma migrate deploy
npm run dev
```

### 3. Frontend Web App Setup & Run
```bash
cd frontend
npm install
npm run dev
```

### 4. Flutter Mobile App Setup & Run
```bash
cd mobile
flutter pub get
flutter run
```

---

## Verification & Quality Gates

| Stack | Command | Verification Scope |
| :--- | :--- | :--- |
| **Backend Build & Enums** | `cd backend && npm run build && npx tsx --test tests/unit/*.test.ts` | Prisma Client generation, TypeScript compilation, Enum parity, Pagination, Search & PIN Slug tests |
| **Frontend Lint, Build & Contrast** | `cd frontend && npm run lint && npm run build && node scripts/check-contrast.mjs --report` | ESLint (`0` errors), Vite production bundle, `138/138` Light/Dark WCAG contrast checks |
| **Mobile Analyze & Tests** | `cd mobile && flutter analyze && flutter test` | Zero Dart/Flutter errors or warnings, full unit, design-system & widget test suite |

---

## Security & Governance Guardrails
- Never commit `.env`, private keys, or database backups (enforced via `.gitignore`).
- Never disable PostgreSQL `FORCE ROW LEVEL SECURITY`, RBAC, or payment idempotency checks.
- Live payment gateway activation (Fonepay, eSewa, Khalti, NEPALPAY) and production deployment require explicit merchant authorization and UAT qualification.
