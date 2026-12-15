# UI-STANDARD-001 — Project-Wide Audit & Consolidated Registry

- **Inspected Documentation Directories (`docs/`):** `phase-1`..`phase-7`, `optimization`, `ref-001`, `ref-002`, `ref-003`, `ref-004`, `ui-audit`, `design-system`, plus top-level specs (`chiyapos-design-system-v2.md`, `chiyapos-phase-5-implementation-prompt.md`, `product-and-technical-spec.md`).
- **Rule Enforced:** Root `frontend/src/components/ui/*` shadcn components remain untouched (`.agents/rules/shadcn-ui-rule.md`).

| Area | Status | Notes |
| :--- | :--- | :--- |
| Phases 1–6 & 7 Backend Security, RLS, Pricing, Sync, CRM, Ops | `COMPLETE_VERIFIED` | Phases 1–7 suites pass (`exit 0`), `0` npm audit vulnerabilities |
| REF-001..004 Enums, Generic Table/Layout, Search & React 19 | `COMPLETE_VERIFIED` | `ActionButton`, `TableActionButton`, `TableRowActions`, `DataTable`, `SearchInput`, `useActionState`, `useSyncExternalStore` |
| UI-AUDIT-001 Cross-Browser (Chromium + Firefox + WebKit) | `COMPLETE_VERIFIED` | **233 / 233** checks passed (`0` overflows, `0` axe violations) |
| External Ops Blockers (DNS/TLS, Live Gateways, 58/80mm Printer, Staging Restore Drill, Pilot Sign-Off) | `EXTERNAL_BLOCKER` | Tracked in `docs/phase-7/pilot-and-release-checklist.md` |
| Incremental Migration of Remaining 8 Legacy Feature Tables & Role-Alias Dedicated Logins (`ROL-01..09`) | `PARTIAL` / `DEFERRED` | Tracked in `02-remaining-tasks.md` |
