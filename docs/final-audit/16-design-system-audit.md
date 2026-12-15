# Design System & Component Standardization (`16-design-system-audit.md` & `17-reusable-components-audit.md`)

- **Design System:** Breeze ChiyaPOS v2.0 (`frontend/src/index.css`), OKLCH semantic tokens, Figtree Variable + Noto Sans Devanagari, root `TooltipProvider` (`300ms` delay).
- **Google Stitch & Frontend Skills:** `npx skills list` verified `17` project skills installed (`design-md`, `enhance-prompt`, `react-vite-dashboard`, `shadcn-ui`, `stitch-*`, `taste-design`, `vercel-react-best-practices`, etc.).
- **Shared Components (`frontend/src/components/shared/`):** `ActionButton`, `DataTable`, `TableActionButton`, `TableRowActions`, `PageContainer`, `PageHeader`, `SectionCard`, `StatCard`, `SearchInput`, `FilterBar`, `FormDialog`, `ConfirmDialog`, `StatusBadge`, `LoadingState`, `EmptyState`, `ErrorState`, `PaymentGatewayLogo`, `TextField`, `SelectField`, `PasswordField`, `OtpField`, `SearchSelect`.
- **Table Standardization Audit & Fix:** Independently discovered 3 remaining hand-rolled `<Table>` usages in `platform-admin` (`cafes-subscriptions-page.tsx`, `saas-billing-page.tsx`, `devices-sync-page.tsx`) and migrated all 3 to `DataTable` + `TableActionButton` + `usePagination`. Only `role-permissions-matrix.tsx` remains as a justified 2D capability matrix.
- **Root `components/ui/*` Integrity:** Preserved unmodified per `.agents/rules/shadcn-ui-rule.md`.
