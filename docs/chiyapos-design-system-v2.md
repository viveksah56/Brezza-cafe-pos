---
name: "Breeze — ChiyaPOS"
version: "2.0.0"
status: "Proposed implementation standard"
updated: "2026-12-07"
---

# Breeze — ChiyaPOS Design System v2.0

## 1. Purpose and scope

A clean, high-contrast, mobile-first design system for a multi-tenant, multi-outlet cafe POS SaaS in Nepal. Preserve coral-orange, white surfaces, cool neutrals, Figtree, generous spacing and rounded actions. Optimize operational speed, bilingual readability and safe financial actions over visual decoration.

Source inputs: `breeze_chiyapos_design_system(1).md`, `product-and-technical-spec.md` (v2.2 reference, Dec 6, 2026), previous `chiyapos-globals.css` and `chiyapos-contrast-audit.md`. This document proposes accessibility and cross-platform additions; it does not assert that any feature is implemented. Product spec names the repository Brezza_Cafe_Pos_System; ChiyaPOS remains the UI brand unless the owner approves a rename.

- Web: React + Vite + TypeScript, Tailwind CSS v4, shadcn/ui (retain installed compatible versions).
- Mobile: Flutter, Material 3 themed with equivalent design tokens; no CSS execution in Flutter.
- API: Node.js + Express + TypeScript + Prisma + PostgreSQL; unchanged by this design work.
- Default light theme. Optional dark theme retained from existing CSS; expose it only after both clients pass tests. Thermal receipts remain monochrome/light regardless of theme.
- Feature visibility follows real permissions, outlet context and server-side entitlements. UI hiding is not authorization.

## 2. Color architecture

Use named semantic tokens, never infer text color from hue or OKLCH lightness alone. Web uses `oklch(L C H)` and Tailwind `@theme inline`; Flutter uses opaque sRGB `Color(0xFFRRGGBB)` values. The companion JSON records exact sRGB HEX references, OKLCH equivalents and Flutter ARGB. Treat its semantic roles as the shared contract; generate or verify platform artifacts against it. No independent palette edits. Retain `#F44C26` as the light brand anchor.

### 2.1 Solid / foreground / soft / ink

Each family has `name` (fill), `name-foreground` (on fill), `name-soft` (tinted fill), `name-soft-foreground` (on tint), and `name-ink` (colored text on neutral surfaces). Use only audited state tokens: primary hover/active, secondary hover and destructive hover. For other states keep the color pair and add a non-color cue until a new pair is audited. Do not apply arbitrary alpha to meaningful text or backgrounds.

### 2.2 Light palette (sRGB reference)

| Family | Fill | On fill | Soft | Ink / on soft | Solid ratio |
|---|---|---|---|---|---:|
| primary | `#F44C26` | `#111111` | `#FFEEEA` | `#9E2B13` | 5.31:1 |
| secondary | `#2C86D0` | `#111111` | `#EAF4FD` | `#08629F` | 4.88:1 |
| tertiary | `#00AE96` | `#111111` | `#E4F8F3` | `#006C5F` | 6.74:1 |
| success | `#159A49` | `#111111` | `#E8F7EE` | `#116535` | 5.17:1 |
| warning | `#C97D00` | `#111111` | `#FFF5E0` | `#754500` | 5.77:1 |
| destructive | `#D32F34` | `#FFFFFF` | `#FDECEC` | `#A32128` | 4.97:1 |

| Neutral role | Value |
|---|---|
| `background` | `#FFFFFF` |
| `foreground` | `#181A1C` |
| `card` | `#FFFFFF` |
| `popover` | `#FFFFFF` |
| `muted` | `#F3F5F7` |
| `muted-foreground` | `#52555B` |
| `border` | `#E2E4E7` |
| `input` | `#85888D` |
| `ring` | `#181A1C` |
| `inverse` | `#1C1E20` |
| `inverse-foreground` | `#FFFFFF` |

### 2.3 Dark palette (sRGB reference)

| Family | Fill | On fill | Soft | Ink / on soft | Solid ratio |
|---|---|---|---|---|---:|
| primary | `#FF795D` | `#111111` | `#48271F` | `#FF9A84` | 7.32:1 |
| secondary | `#72B9F1` | `#111111` | `#1C344B` | `#9BD0FA` | 8.92:1 |
| tertiary | `#49CFB9` | `#111111` | `#163B35` | `#83E6D5` | 9.81:1 |
| success | `#58CC83` | `#111111` | `#1A3528` | `#A0EBBA` | 9.33:1 |
| warning | `#F1B760` | `#111111` | `#3B2C17` | `#FFD893` | 10.50:1 |
| destructive | `#FF7478` | `#291315` | `#3C2226` | `#FFAAAE` | 6.69:1 |

| Neutral role | Value |
|---|---|
| `background` | `#141618` |
| `foreground` | `#F5F4F2` |
| `card` | `#1C1F22` |
| `popover` | `#24282C` |
| `muted` | `#24282C` |
| `muted-foreground` | `#AEB4BA` |
| `border` | `#363B40` |
| `input` | `#7D858D` |
| `ring` | `#F5F4F2` |
| `inverse` | `#F5F4F2` |
| `inverse-foreground` | `#181A1C` |

### 2.4 Accessibility rules

- WCAG 2.2 AA: ordinary text ≥ 4.5:1; large text ≥ 3:1 (24 CSS px regular or about 18.67 CSS px bold); required graphical information/control boundaries ≥ 3:1 against adjacent surfaces. Project policy: target 4.5:1 even for large labels; prefer ≥ 7:1 for dense operational text where practical. Do not round a failing value up to pass.
- The existing 122-pair static audit was recalculated against the supplied CSS HEX references: 122 passed. This does not establish full WCAG compliance or validate browser-composited colors.
- `border` is decorative; use `input` / `border-strong` for essential boundaries. Use a visible focus outline with suitable contrast against adjacent surfaces. Test actual focus, keyboard and obscured focus behavior, not just token colors.
- Color cannot be the only state cue: pair text and/or icon, pattern or underline. Charts require labels, series markers and accessible data alternatives. Chart fills need adjacent contrast checks; chart labels use foreground/ink, not raw chart colors.
- Do not use white on original coral for normal text. Do not use light coral, blue, teal, amber or green fills as text on white. Do not globally set a universal `color` on all elements, since it breaks semantic foregrounds.
- Disabled controls: visually distinct and semantically disabled, with explanation when useful; keep important explanatory text readable. Do not use dimmed styles on interactive elements.

### 2.5 Web usage

```tsx
<Button className="breeze-primary-button">Create order</Button>
<Badge className="bg-success-soft text-success-soft-foreground">Paid</Badge>
<span className="text-primary-ink font-semibold breeze-money">Rs 1,250.00</span>
<Input className="breeze-field" placeholder="Customer name" />
<a className="breeze-link" href="/orders">View orders</a>
```

Prefer centralized component variants rather than per-screen overrides. Ensure shadcn defaults (especially `text-white`, `hover:bg-primary/90`, destructive and focus variants) do not override the audited pairs. Use `:focus-visible`, `aria-invalid`, `aria-current`, `aria-selected` as appropriate. Do not assume CSS alone changes all component markup.

### 2.6 Flutter mapping

Map `primary/onPrimary`, `secondary/onSecondary`, `tertiary/onTertiary`, `surface/onSurface`, `error/onError`, `outline`, `outlineVariant`, and container roles explicitly in `ColorScheme`. Store extra semantic roles (`success`, `warning`, soft, ink, hover/pressed, chart colors) in a `ThemeExtension` with `copyWith` and `lerp`. Configure `ThemeData` for text, inputs, buttons, chips, navigation, dialogs and cards. Resolve state colors through widget state properties and verify real overlays. Seed-generated colors alone do not guarantee exact parity.

```dart
// Illustrative mappings; generate full theme from shared tokens.
const primary = Color(0xFFF44C26);
const onPrimary = Color(0xFF111111);
const primaryInk = Color(0xFF9E2B13);
const successSoft = Color(0xFFE8F7EE);
const onSuccessSoft = Color(0xFF116535);
```

## 3. Typography and localization

Figtree for Latin; Noto Sans Devanagari for Nepali. Bundle licensed fonts locally for offline reliability, use fallback families and verify glyphs. Set page/document language and localized spans. For Devanagari avoid negative tracking and clipping; allow larger line boxes where needed. Do not disable browser zoom or Flutter user text scaling.

| Role | Size / line-height (CSS px, default) | Weight |
|---|---|---:|
| Display mobile | 28 / 34 | 700 |
| Display desktop | 36 / 42 | 700 |
| Headline large | 26 / 32 | 700 |
| Headline medium | 20 / 26 | 700 |
| Title large | 18 / 24 | 600 |
| Title medium | 16 / 22 | 600 |
| Body large | 15 / 22 | 400 |
| Body medium | 14 / 20 | 400 |
| Body small | 12 / 16 | 400 |
| Label large | 14 / 18 | 600 |
| Label medium | 12 / 16 | 600 |
| Label small | 11 / 14 | 600 |

Use small text only for supplementary metadata, never critical payment amounts, queue states or error instructions. Use rem units on web, scalable text on Flutter. Prices, totals, quantities, percentages and timestamps use tabular figures (verify font support); money columns align end. Format NPR from integer paisa via the existing money formatter, not floating arithmetic; preserve API contract. Convert UTC to Asia/Kathmandu and display BS/AD according to product settings. Translate labels using existing localization infrastructure, not duplicated hardcoded text.

## 4. Text overflow and layout

Text contrast and text constraints are independent. Use `min-w-0` on flexible children, `minmax(0,1fr)` in grids, normal wrapping and `overflow-wrap:anywhere` for unbroken identifiers. Use line clamping only for nonessential previews with a way to access the full content. Keep full prices, invoice numbers, payment references and validation messages available; allow dedicated scroll/reflow or stacked presentation rather than clipping. `breeze-money` uses nowrap; at narrow widths move the value into a full-width row or allow a local scroll instead of forcing page overflow.

```css
.pos-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .75rem; }
.pos-row-label { min-inline-size: 0; overflow-wrap: anywhere; }
@media (max-width: 24rem) {
  .pos-row { grid-template-columns: minmax(0, 1fr); }
}
```

Flutter: use Flexible/Expanded, Wrap, LayoutBuilder and scrolling regions; avoid hard fixed text heights and global maxLines=1. Test at large text scale and with long English/Nepali labels. Maintain accessible names and tooltips where text is visually abbreviated.

## 5. Spacing, radius, responsive shell

4px base grid: 4, 8, 12, 16, 24, 32. Default margins 16 mobile, 24 tablet, 32 wide desktop; max web content width 1440px unless POS workspace needs a justified full-width layout. Cards 12–16px radius, inputs 12px, primary actions pill, small controls 6px, modal 16–24px. Use 1px decorative dividers and minimal elevation. Default motion 120ms state, 220ms enter, 150ms exit; respect reduced motion. Provide minimum 44px web action targets (project rule above WCAG AA minimum in many contexts), prefer 48 logical pixels on Flutter.

| Width (CSS px / logical px for layout guidance) | Pattern |
|---|---|
| 320–639 | Single column, compact header, bottom navigation, cart sheet or separate cart screen |
| 640–767 | Adaptive two-column where content fits; avoid forced cart split |
| 768–1023 | Tablet POS split catalog/cart only when usable; bottom nav or rail |
| 1024–1279 | Desktop sidebar, split workspace, local table scroll |
| 1280+ | Expanded POS canvas, persistent cart, dashboard grids |

Breakpoints are proposed defaults, not device detection. Reflow at 320 CSS px; genuine data tables may have a labeled local horizontal scroll region. Sticky footer, nav, keyboard and safe-area must not obscure content/focus. Test portrait/landscape and touch/keyboard/mouse.

## 6. Component contract

| Component | Rules |
|---|---|
| Button / icon button | Paired tokens, clear label, accessible name, loading label, no duplicate submit |
| Input / select / PIN | Visible labels, hint/error association, focus, invalid border, accessible keyboard and input mode |
| Card / list row | Clear hierarchy, no nested conflicting interactive targets, text wrap |
| Badge / alert / toast | Semantic soft + ink, text/icon; persistent actionable errors; screen-reader status announcements |
| Tabs / navigation | Selected indicator plus color, correct roles and keyboard behavior |
| Table / data grid | Column headings, sort state, accessible pagination, end-aligned numeric data, local scrolling |
| Dialog / sheet | Title, focus management, close/back, restore focus, visible confirm/cancel |
| Menu item / modifier | Name, price, availability, quantity; no image-only identification |
| Cart / quantity stepper | Explicit quantity and price, reachable controls; preserve order on rotation or resize |
| Payment panel | Amount due, method, reference, pending/verified/failed status, safe retry; prevent accidental duplicate submission |
| KDS ticket | Order number, elapsed time, items, modifiers, action labels, no status by color alone |
| Empty / loading / offline / error | Explain what happened and action; keep known data visible; do not imply an unverified payment succeeded |
| Charts | Labels, legends, keyboard/data alternative, no reliance on hue alone |
| Receipt preview | Monochrome, legible amounts, bilingual line wraps; existing print widths and fiscal semantics preserved |

## 7. Roles and screen coverage

Source roles: Platform Admin, Owner, Manager, Cashier, Barista/Kitchen and optional Waiter. The following is a design inventory, not evidence that these pages exist; reconcile with repository and plan gates before implementation.

| Role / area | Screens and UI requirements |
|---|---|
| Shared auth & shell | Password/PIN, registered device, role-based navigation, outlet selector, language/theme, sync and account |
| Platform Admin | Tenants, plans, subscriptions, invoices, feature flags, support access, audit; distinguish platform and tenant data |
| Owner | Business summary, outlets, menu, staff, reports, subscription, plan upgrade |
| Manager | Shift reports, stock, price/discount, void/refund approval, cash reconciliation, audit |
| Cashier | Shift open, order type, catalog/search, cart, modifiers, held orders, cash/manual QR, split tender, change, receipt, shift close |
| Barista/Kitchen | Queue/KDS, ticket states, time, modifiers, complete/ready action |
| Waiter (optional) | Tables, table orders, handoff and status |
| Growth/Pro where enabled | Inventory recipes/costing, loyalty/Udharo, QR reconciliation, multi-outlet analytics, audit/export and webhooks/API settings |

Starter/Growth/Pro feature rules and MVP/post-launch phases come from the product spec; never implement or enable a deferred capability solely because its design is documented. Plan-locked actions explain the limitation without bypassing server checks. Respect launch decisions recorded in the actual repo.

## 8. POS workflows and states

- Order: select type → choose items/modifiers → review cart → payment or hold → receipt. Show actual persisted order state and prices from the existing engine.
- Payment: clearly distinguish awaiting confirmation, verified payment, failed/expired, partial/split and outstanding balance. Preserve idempotency, disabled/loading guards, manager override and backend reconciliation; never mark paid from visual callback alone.
- Offline: show connectivity, pending outbox count, last sync, retry/attention status and price mismatch; never promise a gateway works offline when it does not. Distinguish locally saved from server synced.
- Shift: show open/closed state, cash count, expected/difference amounts and authorization requirements.
- Inventory: distinguish in stock, low, unavailable and adjustment; use quantity and units.
- Fiscal: show compliance/sync state only when backed by actual configuration and verified response. Never claim IRD approval without documentation; do not enable deferred fiscal work in a styling task.

## 9. QA and release gates

Static token checks: regenerate and compare both themes; maintain audited color pairs and include all introduced interaction states. Web: actual computed colors including overlays, opacity and gradients; axe-core plus manual keyboard, screen reader, focus order, zoom/reflow, text spacing. Flutter: analyze, widget/golden tests, accessibility guideline tests, TalkBack/VoiceOver manual checks, scaling and physical devices. Test at 320, 390, 768, 1024, 1280 and 1440 widths; both languages and both supported themes; loading/empty/error/offline/permission/locked states. Validate high-risk money/sync/printing flows via existing regression tests. No release sign-off for untested build or untested device; document blockers separately.

## 10. References and companion files

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast).
- [Tailwind theme variables](https://tailwindcss.com/docs/theme), [colors](https://tailwindcss.com/docs/colors), [shadcn theming](https://ui.shadcn.com/docs/theming).
- [Flutter themes](https://docs.flutter.dev/cookbook/design/themes).
- `chiyapos-design-tokens.json`: shared role values (resolved aliases; preserve alias relationships in generators).
- `chiyapos-globals.css`: existing revised web baseline, to integrate and test rather than blindly overwrite.
- `chiyapos-contrast-audit.md`: 122 reference pairs, static calculations.
- `chiyapos-design-implementation-prompt.md`: repository execution instructions.
