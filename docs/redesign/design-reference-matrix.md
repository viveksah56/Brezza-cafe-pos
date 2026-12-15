# BREZZA-REDESIGN-MASTER-001 — Design Reference & Skill Matrix

## 1. Installed Skills Applied
| Skill | Scope Applied | Verification |
|---|---|---|
| `frontend-design` | Intentional visual hierarchy, warm neutral surfaces, Brand Teal (`#007A87`) & Café Amber (`#E06A3B`) alignment | Applied across `/settings/payments`, `/pos/terminal`, `/pos/tables`, `/menu`, `/admin/*` |
| `impeccable` | Visual polish, consistent control heights (`h-9` desktop / `min-h-touch` 44px POS touch), clean card density | Verified via live browser inspection |
| `ui-ux-pro-max` | SaaS dashboard & POS density, tabular numerals, clear primary vs outline action hierarchy | Verified on `/settings/payments` & `/pos/terminal` |
| `vercel-react-best-practices` | Memoized column definitions, scoped `localStorage` view persistence (`useViewMode`), zero prop-drilling regressions | Verified via `eslint` (0 errors) & `tsc -b && vite build` |
| `web-design-guidelines` | WCAG 2.2 AA/AAA contrast, `aria-pressed` segmented toggles, keyboard-accessible cards/rows (`Enter`/`Space`), `e.stopPropagation()` on inline row actions | Verified via `node scripts/check-contrast.mjs` (`138/138 PASS`) |
| `webapp-testing` | Automated Playwright E2E regression (`cashier-master.spec.ts`, `manager-master.spec.ts`) + live Chromium verification | `2/2 PASS` in 8.1s |

## 2. External Reference Pattern Mapping
| Module / Component Family | Reference Pattern | Adaptation for Brezza |
|---|---|---|
| Global Controls (`Button`, `Input`, `SelectTrigger`, `AppPagination`) | Kombai SaaS Dashboard / shadcn v4 | Unified `h-9` (36px) desktop control height across inputs, selects, buttons, search bars, and desktop pagination; `min-h-touch` (44px) preserved for POS/KDS/Waiter touch targets and mobile pagination |
| Slide-over Sheets (`AppSheet`, `/menu` Item Editor & 7 sibling sheets) | Kombai Inspector Drawer / Square POS Item Sheet | Responsive right-side drawer: `100vw` mobile, `75vw` tablet (`sm:w-[75vw]`), `50vw` desktop (`lg:w-[50vw]`), full `h-dvh` height with sticky header and footer |
| Data Tables & Row Navigation (`/admin/cafes`, `/admin/billing`, `/pos/terminal`) | Kombai Linear-style Data Tables / 21st.dev | Clickable full table rows (`onRowClick`) open detail pages; redundant View/Eye icon buttons removed from `Actions` columns; remaining action buttons wrapped with `e.stopPropagation()` |
| Active & Recent Orders (`ViewToggle` + Cards / List / Table) | Square POS / Toast POS Order Queue + Kombai Card Grid | Reusable `ViewToggle` (`table | cards | list`, `h-9`, persisted via `localStorage`); Order Cards show order #, channel/table badge, item count, elapsed time, `tabular-nums` NPR total, and separate order/fulfillment/payment `StatusBadge`s |
| Table Inspector (`/pos/tables`) | Toast POS Table Management | Bounded ticket scroll region (`max-h-[42vh] overflow-y-auto`) preventing 70+ open tickets from pushing primary table actions out of view |
| Merchant Payment Gateways (`/settings/payments`) | Stripe / Shopify Payment Settings | Readiness & Circuit Breaker status strip, clean provider branding (`eSewa`, `Fonepay QR`, `Khalti`, `NEPALPAY QR`), distinct outline `Disable` vs primary `Activate`, write-only encrypted credential form |
| Navigation & Food Media (All 10 role workspaces) | `react-icons` (`fc`/`pi`/`fa6`/`lu`) + custom SVG food illustrations | Typed icon registry (`frontend/src/components/shared/icons/`) + 26 multicolor food SVG illustrations (`frontend/src/components/shared/product-media/`) |
