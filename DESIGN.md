# Brezza POS — DESIGN.md

> Version 1.0 · 2026-12-08 · Design and implementation specification
> Stack: React 19, Vite, TypeScript, shadcn/ui, Tailwind CSS v4 (compatible with Next.js / Vite).
> Scope: public website, authentication, owner dashboard, POS, kitchen, billing, inventory, customers, reports, settings and platform administration.

## 1. Design direction

Brezza POS is a premium, approachable, hospitality-focused application for cafés in Nepal. Combine Apple.com-inspired typography, clear hierarchy, restrained decoration and generous whitespace with the speed and density required for real-world point-of-sale work. Do not copy Apple's branding, logos, assets or website layouts wholesale.

- **Clarity:** one dominant action per task; short, direct labels; visible system feedback.
- **Consistency:** every route uses the same semantic tokens, type scale, spacing and reusable shadcn components.
- **Operational speed:** minimize steps at the counter; keep order totals, payment status and kitchen progress visible.
- **Accessibility:** target WCAG 2.2 AA across the app and AAA (7:1) for intended text pairs as a stricter internal colour rule.
- **Responsiveness:** mobile-first; support phones, tablets, laptops, touch terminals and large displays. Use actual available container width, not device names, for component layouts.
- **Localization:** support English and Nepali, NPR amounts, long names and translated labels without clipping.

## 2. Brand identity

The three official colours are immutable. Use the existing Brezza logo artwork without redrawing or recolouring its mark. Provide a cream-backed logo variant for dark surfaces if needed. Do not use branding colours as arbitrary foreground/background combinations.

| Brand token | HEX | Purpose |
|---|---|---|
| `brand-teal` | `#007A87` | Wordmark, POS label, upper/left infinity loop |
| `brand-amber` | `#E06A3B` | Lower/right loop, steam, flanking rules |
| `brand-cream` | `#FDFBF7` | Warm canvas and brand background |

Use dark teal and darker amber on light UI surfaces; use pale teal and pale amber in dark mode. Reserve semantic red for destructive actions, green for success, and warning tones for actionable risks. Keep gradients decorative and do not place essential text on untested gradient or photographic backgrounds.

## 3. Semantic colours — light and dark

| CSS token | Light | Dark |
|---|---|---|
| `--brand-teal` | `#007A87` | `#007A87` |
| `--brand-amber` | `#E06A3B` | `#E06A3B` |
| `--brand-cream` | `#FDFBF7` | `#FDFBF7` |
| `--background` | `#FDFBF7` | `#101C1E` |
| `--foreground` | `#21150F` | `#FDFBF7` |
| `--card` | `#FFFFFF` | `#19282B` |
| `--card-foreground` | `#21150F` | `#FDFBF7` |
| `--popover` | `#FFFFFF` | `#19282B` |
| `--popover-foreground` | `#21150F` | `#FDFBF7` |
| `--primary` | `#00515B` | `#85E0E7` |
| `--primary-foreground` | `#FFFFFF` | `#102326` |
| `--primary-hover` | `#003C44` | `#A3EEF2` |
| `--primary-active` | `#002E35` | `#BDF7F9` |
| `--secondary` | `#E5F4F4` | `#173B40` |
| `--secondary-foreground` | `#00515B` | `#A3EEF2` |
| `--secondary-hover` | `#D2E9E9` | `#20464B` |
| `--accent` | `#FFF7F1` | `#3A241C` |
| `--accent-foreground` | `#87300E` | `#FFB28F` |
| `--accent-hover` | `#FFF1E8` | `#432A20` |
| `--accent-solid` | `#923611` | `#FFB28F` |
| `--accent-solid-foreground` | `#FFFFFF` | `#30180F` |
| `--accent-solid-hover` | `#70270C` | `#FFD0B9` |
| `--muted` | `#F3F4F2` | `#223438` |
| `--muted-foreground` | `#435357` | `#C4D3D4` |
| `--border` | `#435357` | `#84999B` |
| `--border-subtle` | `#DCE5E3` | `#304447` |
| `--input` | `#435357` | `#84999B` |
| `--ring` | `#00515B` | `#85E0E7` |
| `--disabled` | `#E5E8E6` | `#2B3B3E` |
| `--disabled-foreground` | `#354448` | `#C4D3D4` |
| `--sidebar` | `#00515B` | `#142326` |
| `--sidebar-foreground` | `#FFFFFF` | `#FDFBF7` |
| `--sidebar-primary` | `#FFFFFF` | `#85E0E7` |
| `--sidebar-primary-foreground` | `#00515B` | `#102326` |
| `--sidebar-accent` | `#003C44` | `#173B40` |
| `--sidebar-accent-foreground` | `#FFFFFF` | `#FDFBF7` |
| `--sidebar-border` | `#FFFFFF` | `#84999B` |
| `--sidebar-ring` | `#FFFFFF` | `#85E0E7` |
| `--chart-1` | `#00515B` | `#85E0E7` |
| `--chart-2` | `#923611` | `#FFB28F` |
| `--chart-3` | `#14532D` | `#A7F3C1` |
| `--chart-4` | `#713F12` | `#FFE0A0` |
| `--chart-5` | `#1E40AF` | `#BBD6FF` |
| `--success` | `#14532D` | `#A7F3C1` |
| `--success-foreground` | `#FFFFFF` | `#10271B` |
| `--success-background` | `#F0FDF4` | `#183326` |
| `--success-hover` | `#103E22` | `#C1F8D4` |
| `--warning` | `#713F12` | `#FFE0A0` |
| `--warning-foreground` | `#FFFFFF` | `#30210D` |
| `--warning-background` | `#FFFBEB` | `#382C18` |
| `--warning-hover` | `#522D0B` | `#FFEDC4` |
| `--destructive` | `#991B1B` | `#FFB9B9` |
| `--destructive-foreground` | `#FFFFFF` | `#35171B` |
| `--destructive-background` | `#FEF2F2` | `#3C2025` |
| `--destructive-hover` | `#751414` | `#FFD0D0` |
| `--info` | `#1E40AF` | `#BBD6FF` |
| `--info-foreground` | `#FFFFFF` | `#15243B` |
| `--info-background` | `#EFF6FF` | `#202F49` |
| `--info-hover` | `#17317F` | `#D6E5FF` |

## 4. Typography — inspired by Apple.com

- `--app-font-sans: -apple-system, BlinkMacSystemFont, var(--font-inter, system-ui), system-ui, "Segoe UI", Roboto, var(--font-nepali, "Noto Sans Devanagari Variable"), "Noto Sans Devanagari", "Nirmala UI", sans-serif;`
- `--app-font-mono: ui-monospace, SFMono-Regular, Consolas, monospace;`
- Type utility classes in `@layer components`: `.type-display`, `.type-section`, `.page-heading`, `.type-h2`, `.type-h3`, `.type-kpi`, `.type-lead`, `.type-body`, `.type-ui`, `.type-control`, `.type-caption`, `.type-meta`, `.type-total`, `.money`, plus `:lang(ne)` with `letter-spacing: normal; line-height: 1.4;`.

## 5. Canonical Sizing & Component Rules
- Ordinary controls: `40px` min height (`--control-height: 2.5rem`), touch/POS controls: `44px` min height (`--control-height-touch: 2.75rem`), table header: `44px` min, table row: `56px` min, icon-only table actions: `40 × 40px`, button icon: `16px`, icon-label gap: `8px`.
- Contrast verification: `node frontend/scripts/check-contrast.mjs` (`138/138` AAA checks — 69 Light + 69 Dark).


---

## Global Colorful Icon System & Product Media (`BREZZA-ICONS-001`)

### 1. Canonical Icon Architecture
- **Library:** `react-icons` (`^5.7.0`) alongside existing `lucide-react` (preserved for shadcn/ui primitives). **Static named imports only** for strict Vite tree-shaking.
- **Registry:** `frontend/src/components/shared/icons/` (`icon-registry.ts`, `icon-container.tsx`, `app-icon.tsx`, `action-icon.tsx`).
  - Navigation & dashboards: `react-icons/pi` (`Pi*Duotone`) + `react-icons/fa6` business/food symbols inside soft-tinted `<IconContainer tone="..." />`.
  - Operational actions: uniform 16px outline `react-icons/lu` via `<ActionIcon name="..." />`.
  - Multicolor business highlights: `react-icons/fc`.
- **Semantic OKLCH Tokens (`frontend/src/index.css`):** `--icon-{dashboard,pos,orders,kitchen,tables,menu,inventory,purchasing,customers,loyalty,udharo,finance,reports,settings}-{fg,bg}` defined for both Light and Dark themes (WCAG AA/AAA contrast).

### 2. Product Media & Colorful Food SVG Library
- **Component:** `frontend/src/components/shared/product-media/` (`ProductMedia`, `ProductIllustration`, `CategoryIcon`, `ProductImageFallback`, `food-illustrations.tsx`).
- **4-Tier Fallback Hierarchy:**
  1. Tenant-uploaded product photograph (`loading="lazy"`, `decoding="async"`, `onError` safe fallback, sanitized URL).
  2. Product-specific multicolor flat/duotone SVG illustration (`26` café & Nepal food SVGs: espresso, americano, cappuccino, latte, flat white, iced coffee, masala chiya, lemon tea, milkshake, smoothie, juice, croissant, donut, cake, cookie, sandwich, burger, pizza, fries, momo, noodles, pasta, rice, salad, breakfast, beverage).
  3. Category-level icon (`<CategoryIcon />`).
  4. Generic café fallback illustration.
- **Payment Method Logos (`PaymentGatewayLogo`):** Approved local SVGs (`/brand/gateways/{khalti,esewa,fonepay,nepalpay}.svg`) without recoloring/distortion, plus semantic React Icons for Cash, Udharo, Bank Transfer, Card, and Split Payment.


## 10. Global Redesign Standards (BREZZA-REDESIGN-MASTER-001)
- **Unified Desktop Control Height (`h-9` / 36px):** Default `Button`, `Input`, `SelectTrigger`, `SearchInput`, `ViewToggle`, and desktop `AppPagination` controls share a uniform `h-9` height for aligned toolbars and forms. Operational POS/KDS/Waiter touch actions and mobile pagination retain `min-h-touch` (`44px`).
- **Responsive Slide-Over Sheets (`AppSheet`):** Right/left contextual drawers use `100vw` on mobile (`w-full`), `75vw` on tablet (`sm:w-[75vw]`), and `50vw` on desktop (`lg:w-[50vw]`) at full `h-dvh` height with sticky headers and footers.
- **Row-Click Table Navigation:** Clicking any data table row (`onRowClick`) opens the record detail view. Redundant View/Eye icon buttons are omitted from `Actions` columns, and inline action buttons call `e.stopPropagation()`.
- **Multi-View Data Display (`ViewToggle`):** Dense operational collections (such as Active & Recent Orders in `/pos/terminal`) support switching between `table`, `cards`, and `list` modes via `frontend/src/components/shared/data-display/view-toggle.tsx` with `localStorage` persistence (`useViewMode`) and shared `AppPagination`.


## 11. Payment Workspace & Checkout UI Standards (BREZZA-PAYMENT-UI-001)
- **Unified Payment Operations (`/payments/*`):** Consolidated 4-tab workspace (`Transactions`, `Pending & Recovery`, `Refunds`, `Reconciliation & Health`) backed by real tenant-scoped PostgreSQL aggregations and server-side pagination (`pageSize=20`, options `10/20/50/100`), sharing one TanStack Query across Table, Cards, and Compact List views via `ViewToggle`.
- **Cashier Checkout (`CheckoutPaymentDialog`):** Displays authoritative backend `Bill Total`, `Confirmed Paid`, and `Outstanding` balances, live gateway readiness (`fetchPaymentMethods`), `min-h-12` (48px) POS controls, Quick Tender buttons (`Exact`, `+100`, `+500`, `+1000`), live Cash Change preview, Dynamic QR payload / hosted checkout handoff, and non-truncated recovery alerts (`"Payment status uncertain. Do not pay again."`).
- **Detail & Refund Sheets (`PaymentDetailSheet`):** Uses shared `AppSheet` (`100vw` mobile / `75vw` tablet / `50vw` desktop) with authoritative references, refundable balance, refund history, and idempotent full/partial refund requests.


## 12. POS Checkout & Split Billing Standards (BREZZA-CHECKOUT-001)
- **40:60 Split Checkout Layout (`CheckoutPaymentDialog`):** Desktop uses a `5:7` (~40:60) two-column modal (`max-w-5xl`, `h-[88dvh]`) with independent scrolling (`CheckoutSummary` on the left, payment workspace + sticky `min-h-12` footer on the right). Mobile uses a `96dvh` full-screen sheet with a collapsible order summary.
- **Deterministic Split Bills (`SplitBillPanel`):** Supports `equal`, `custom` (exact integer paisa summing to `order.totalPaisa`), and `percentage` (basis points summing to `10000`) splits via `allocateLargestRemainder`, blocked once any payment or active reservation exists.
- **Intentional Split Payments & Shortcuts:** Supports partial collection amounts across multiple methods on a single bill, non-destructive shortcuts (`F8` Cash, `F9` Verify Pending), and safe `CheckoutCompletion` receipt printing where print errors never reverse confirmed settlement.


## 13. Merchant Self-Service Payment Onboarding (BREZZA-MERCHANT-001)
- **Schema-Driven Provider Form (`ProviderCredentialForm`):** Renders exact provider-specific fields for Fonepay QR, eSewa ePay, Khalti ePayment, NEPALPAY QR, and Manual Card Terminal with AES-256-GCM write-only secrets, `Configuration Scope` (`Tenant Default` vs `Outlet Override`), and a read-only server-generated callback URL.
- **Outlet Inheritance & Restore:** Configured gateway cards display scope (`Outlet Override` vs `Tenant Default`), masked identifiers, secret version, and a `Restore Default` button (`DELETE /api/v1/payment-configs/:id/override`) when an outlet override is present.


## 14. Color & Contrast Audit Standards (BREZZA-COLOR-AUDIT-001)
- **Zero Hardcoded Status Colors in Feature Modules:** All payment, recovery, and checkout badges/alerts consume semantic CSS tokens (`success-soft`/`success-ink`, `warning-soft`/`warning-ink`, `destructive-soft`/`destructive-ink`, `info-background`/`info`) verified via `cd frontend && node scripts/check-contrast.mjs --report` (`138/138` AA & AAA token pairs passing, output saved to `docs/design-audit/contrast-results.json`).
- **Toast Accessibility:** `--toast-muted` uses `oklch(0.99 0 0 / 0.86)` (`> 5.6:1` contrast on error toasts, verified with 0 Axe violations).


## 15. Frozen Canonical Design System (BREZZA-FRONTEND-FINAL-001 & BREZZA-GLOBAL-REDESIGN-002 — 2026-12-15)
- **Status:** FROZEN for production frontend qualification.
- **Modular Global CSS Entry (`frontend/src/styles/`):** Single startup import `frontend/src/styles/globals.css` in `frontend/src/main.tsx` composing `tokens.css` (semantic Light/Dark & z-index/dimension tokens), `typography.css` (Apple-inspired + Nepali Devanagari fluid scale), `components.css` (shared layout/POS/table utilities), and `print.css` (receipt/document print rules). `frontend/src/index.css` remains as a 1-line compatibility shim.
- **Verified Global Dimensions:** Desktop buttons/inputs/selects `h-9`, icon-only desktop controls `size-9`, button icons `size-4`, nav icons `size-5`, badge min-height `24px`, table header `>= 40px`, table row `>= 52px`, touch controls `>= 44px`, primary POS controls `48–56px`, expanded sidebar `256px` / collapsed `64px`, responsive sheets `100vw` mobile / `75vw` tablet (`576px` @ `768px`) / `50vw` desktop (`720px` @ `1440px`) with `overscroll-contain`.
- **Global Ergonomics & Typography (`frontend/src/index.css`):** `touch-action: manipulation` on interactive controls, `text-wrap: balance` on `h1–h3`, `scroll-margin-top: 5rem` on anchored headings, fine-pointer `overscroll-behavior: none`, `tabular-nums` (`breeze-money`) on all monetary values, `0` hardcoded Tailwind palette colors across feature modules, and `0` non-UI `transition-all` utilities.
- **Verified Quality Gates:** `138/138` token contrast checks PASS, `14/14` viewports `0px` horizontal overflow, `26/26` Light & Dark WCAG 2.2 AA Axe checks `0` violations, Initial JS `225.93 KiB` gzip (`<= 300 KiB`), lab `LCP <= 560ms` & `CLS <= 0.0647` across `/`, `/owner`, and `/pos/terminal`.
