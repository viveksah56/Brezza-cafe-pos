# REF-002 — Baseline Inventory

- **Workspace:** `/Users/bibeksah/Documents/bibek-project/cafe-pos`
- **Stack:** React 19.3.1, Vite 8.4.0, TypeScript ~6.0.3, Tailwind CSS v4.3.5, shadcn/Base UI 1.9.0, Axios 1.22.0, TanStack React Query 5.108.6, React Hook Form 7.93.0, Zod 4.6.7, Dexie 4.4.7, Node.js, Express 5.3.0, Prisma 7.10.1, PostgreSQL 17.
- **Pre-Refactor Shared Surface:**
  - `frontend/src/components/shared/`: `brand-logo.tsx`, `confirm-dialog.tsx`, `role-route-guard.tsx`, `theme-toogle.tsx`, `form/` (5 field primitives), `saas/` (4 primitives: `empty-state.tsx`, `page-header.tsx`, `stat-card.tsx`, `status-badge.tsx`).
  - `frontend/src/hooks/`: `use-highlighted-code.ts`, `use-mobile.ts`.
  - `frontend/src/lib/api/`: `api-error.ts`, `error-codes.ts`, `http-client.ts`.
  - `backend/src/utils/`: `format-currency.ts`, `format-date.ts`, `password.ts`, `payment-reference.ts`, `slug.ts`.
