# ChiyaPOS (`zza_Cafe_Pos_System`) — Engineering & Skills Governance

<!-- intent-skills:start -->

## Skill Loading

Before editing files for a substantial task:

- Run `cd frontend && npx --yes @tanstack/intent@latest list` (or from workspace root) to see available local package-bundled skills.
- If a listed skill matches the task, run `cd frontend && npx --yes @tanstack/intent@latest load <package>#<skill>` before changing files.
- Use the loaded `SKILL.md` guidance while making the change.
- Monorepos: when working across packages, prefer the local skill for the package being changed (`@tanstack/react-table@9.3.1` / `@tanstack/table-core@9.3.1` in `frontend/`).

<!-- intent-skills:end -->

## Brezza DataTable Engineering Rules

Before modifying tables, pagination, sorting, filtering, row selection, or column configuration:

1. Inspect the installed TanStack Table version (`@tanstack/react-table@9.3.1` / `@tanstack/table-core@9.3.1` — v9 `useTable` + `tableFeatures`, not v8 `useReactTable`).
2. Discover local TanStack Intent skills (`npx --yes @tanstack/intent@latest list`).
3. Load the relevant package-bundled guidance (`@tanstack/react-table#getting-started`, `@tanstack/table-core#table-features`, `@tanstack/table-core#table-state`).
4. Read applicable feature references before editing.
5. Reuse the canonical Brezza `DataTable` (`frontend/src/components/shared/saas/data-table.tsx`) and `useAppTable` (`frontend/src/hooks/use-app-table.ts`).
6. Reuse shared `AppPagination`, `SearchInput`, `useListQueryState`, and `DocumentActions` components.
7. Preserve backend authorization, PostgreSQL RLS, and tenant/outlet scope.
8. Execute affected functional and regression tests.
9. Do not mix incompatible TanStack Table v8 and v9 APIs.

## 1. Project Architecture (Authoritative)
- **Product:** ChiyaPOS — Multi-tenant Café POS SaaS for Nepal.
- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, shadcn/ui, Base UI, Lucide React, Axios, TanStack React Query, React Router, React Hook Form, Zod, Sonner Toaster, Dexie & IndexedDB.
- **Backend:** Node.js, Express 5, TypeScript, Modular Monolithic MVC, Prisma 7, PostgreSQL with `FORCE ROW LEVEL SECURITY` (`chiyapos_runtime`), JWT + Refresh Token rotation, Argon2, Global Audit Logging, Centralized Error Handling.
- **API & Money Contracts:**
  - Standardized `{ data, status, meta }` (or `{ success, data }`) API responses; preserve existing module endpoints and contracts.
  - All monetary values in integer paisa (`BigInt` on backend); basis points for percentages.
- **Workspace Isolation:**
  - `/admin` — Platform Admin (SaaS management, tenant directory, versioned plans, SaaS billing, telemetry, scoped support access). Never bypass tenant RLS.
  - `/owner` — Tenant Café Owner workspace.
  - `/multi-outlet` — Multi-outlet management.
- **Authoritative References:** Preserve existing Product & Technical Documentation, approved ADRs, Breeze ChiyaPOS v2.0 Design System, existing permission registry, `docs/platform-admin/`, `docs/owner-workspace/`, and `docs/ui-audit/`. External skills must **never** override approved architecture or product requirements.

## 2. Mandatory Skill Usage Matrix
Select skills based on the actual task; do not load every skill for every operation:

| Task | Required Skills |
|---|---|
| Creating React components | `vercel-react-best-practices`, `frontend-design` |
| Refactoring components | `vercel-react-best-practices` |
| Creating pages | `frontend-design`, `ui-ux-pro-max` |
| Dashboard implementation | Google Stitch (`stitch::*`), `frontend-design`, `ui-ux-pro-max` |
| Design-system updates | Google Stitch (`design-md`, `stitch::manage-design-system`), `impeccable`, `ui-ux-pro-max` |
| UI redesign | `impeccable`, `frontend-design`, Google Stitch |
| Responsive fixes | `web-design-guidelines`, `webapp-testing` |
| Accessibility | `web-design-guidelines`, `webapp-testing` |
| Performance optimization | `vercel-react-best-practices`, `webapp-testing` |
| Browser verification | `webapp-testing` |
| Error monitoring / observability | `sentry-instrument` |
| Multi-file inspection & edits | `agy-fast` |

## 3. Frontend Engineering Rules
- Use appropriate React 19 APIs (`useActionState`, `useFormStatus`, `useOptimistic`, `use`, `useTransition`, `useDeferredValue`, `useId`, `useSyncExternalStore`, `useReducer`, `useMemo`, `useCallback`) according to actual responsibility.
- Preserve TanStack React Query for server state; keep feature API calls inside `frontend/src/features/<feature>/api/`.
- Use debouncing, throttling, Axios `AbortSignal` cancellation, query deduplication, scoped cache keys, server pagination, and lazy-loaded routes.
- **Safety:** Never debounce critical financial actions; never use optimistic success for unconfirmed payments, refunds, tenant suspensions, permission grants, or financial ledger changes.

## 4. Uniform Breeze Design Rules
- Preserve OKLCH semantic colors, coral brand accent, `Figtree Variable`, `Noto Sans Devanagari`, and qualified light/dark themes.
- Canonical minimum component sizing:
  - Normal button / input / select / search input: `40px` min height; operational POS / touch buttons: `44px` min height; table header `44px` min, table row `56px` min; table actions `40 × 40px` icon-only with accessible tooltips; button icons `16px`; icon-label spacing `8px`.
  - Reuse shared primitives (`DataTable`, `TableActionButton`, `PageHeader`, `StatCard`, `StatusBadge`, `notify` Sonner toast system). Do not modify root `frontend/src/components/ui/*` or create duplicate primitives.

## 5. Observability, Stitch & Security Guardrails
- **Observability (`sentry-instrument`):** Do not install duplicate SDKs or connect production telemetry without explicit environment configuration, PII/credential masking (exclude passwords, PINs, tokens, customer phone numbers, payment credentials), and never expose Sentry auth tokens in frontend bundles.
- **Google Stitch:** Never upload production customer data, credentials, or financial records to external design services.
- **Security:** Never disable PostgreSQL RLS, RBAC, subscription entitlements, payment verification, or tool approval safeguards. Review third-party skill updates before trusting new instructions.

## 6. Enum, Constants & Static Data Governance (`BREZZA-ENUM-STANDARD-001`)
- **Single Source of Truth:** Persisted domain enums are owned by Prisma (`backend/prisma/schema/*.prisma`, `70` enums). Backend modules re-export generated Prisma enums; frontend consumes browser-safe readonly `as const` mirrors in `frontend/src/lib/enums/domain.enum.ts` (never import `@prisma/client` into browser bundles).
- **Automated Sync Gate:** Run `cd backend && npx tsx --test tests/unit/enum-contract-sync.test.ts` whenever adding or modifying any Prisma, frontend (`frontend/src/lib/enums/domain.enum.ts`), or Flutter mobile (`mobile/lib/core/enums/domain_enums.dart`) domain enum (`28/28` Prisma↔Frontend + `19/19` Frontend↔Flutter Mobile verified at exact value parity).
- **UI Labels & Dropdowns:** Never display raw enum keys directly to end users; use localized `Record<Enum, { en, ne }>` maps and `enumToSelectOptions()` from `frontend/src/lib/enums/enum-labels.ts`.
- **Constants vs Dynamic Data:** Use `backend/src/shared/constants/app.constants.ts`, `frontend/src/lib/constants/app.constants.ts`, and `pagination.constants.ts` for fixed system defaults; keep prices, tax rates, menus, suppliers, outlets, and merchant credentials database-driven.

## 7. Environment Configuration Governance (`BREZZA-ENV-STANDARD-001`)
- **Single Root `.env`:** Maintain only one canonical root `.env` file (`brezza-cafe-pos/.env`, excluded from Git and Docker build contexts) for local development, and securely injected runtime variables for CI, staging, and production. Do not add separate `frontend/.env`, `backend/.env`, `mobile/.env`, or `.env.example` files.
- **Loaders & Exposure:** Backend (`backend/src/config/env.ts`) and Prisma (`backend/prisma.config.ts`) load root `.env` with `override: false` and validate via Zod. Frontend (`frontend/vite.config.ts`, `envDir: '..'`, `envPrefix: 'VITE_'`) exposes only approved `VITE_*` variables via `frontend/src/lib/config/env.ts`.
- **Documentation:** Document required variable names without secret values in `docs/code-standards/env-schema.md`.

## 8. Lifecycle, Effective-Access & Operational Governance (`BREZZA-BUSINESS-LOGIC-FINAL-001` / `BREZZA-EDGE-CASE-FINAL-001`)
- **Centralized Lifecycle Engine:** Evaluate tenant, outlet, user, membership, subscription, device, feature, and payment-provider gates via `backend/src/modules/platform-admin/lifecycle/effective-access.service.ts` and `lifecycle.service.ts`. Parent restrictions always win over child activations; billing payments never auto-lift security or legal blocks; never allow deactivating the last active business owner (`409 LAST_OWNER_PROTECTION`).
- **Safe Archival & Overnight Dates:** Enforce `evaluateResourceDisposition()` (`resource-dependency.guard.ts`) to archive rather than hard-delete historically referenced resources, and use `getKathmanduDayBounds(refDate, cutoffHour)` (`nepal-calendar.service.ts`) for `Asia/Kathmandu` overnight operational business-day boundaries.
- **Release Qualification Gate:** Authoritative release decisions and verified baseline metrics live in `docs/ultimate-final/00-executive-summary.md` and `docs/ultimate-final/release-decisions.json`.

## 9. Linear & Notion Continuous Change Tracking (`Bibek_Project` / `Brezza Café POS`)
- **Linear Workspace & Project:** Track all Brezza Café POS engineering updates in Linear workspace `Bibek_Project` (`https://linear.app/bibek-project`), team `BIB`, project **`Brezza Café POS` (`P-BIB-1`)**, document **`Change & Update Log`** (`id: c1202092-b6af-4b04-9687-2409b86f0e70`, slug `69d7a0d26abe`).
- **Notion Workspace & Hub:** Mirror all Brezza Café POS updates in Notion workspace `e4090e27-2491-81bb-b69b-0003a32be1a7` (`Bivek’s Space`), root hub **`Brezza Café POS`** (`page_id: 43790e27-2491-8138-a8d9-d25d46f5acd6`), child page **`6. Change & Update Log`** (`page_id: 43790e27-2491-8139-92a7-ed6679c551c1`).
- **Dual-Sync Every Change:** After every code change, feature update, bug fix, or release commit pushed to `main`, automatically prepend a concise dated entry (commit hash, summary, files/modules changed, and verification results) to **both** Linear's `Change & Update Log` (`save_document(patch)`) and Notion's `6. Change & Update Log` (`notion-update-page(insert_content)`), and update relevant `BIB-*` Linear issues and affected Notion architecture/module pages when applicable.
