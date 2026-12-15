# BREZZA-VISUAL-QA-001 — Spacing, Sizing & Alignment Audit

## Canonical Dimension Standards Verified
| Component | Required Standard | Actual Implementation | Status |
|---|---|---|---|
| Desktop button | `h-9` | `components/ui/button.tsx` (`default`: `h-9`, `sm`: `h-9`) | PASS |
| Input & Select | `h-9` | `components/ui/input.tsx` (`h-9`), `components/ui/select.tsx` (`data-[size=default]:h-9`) | PASS |
| Icon-only action | `size-9` | `components/ui/button.tsx` (`icon`: `size-9`), `TableActionButton` (`var(--table-action-size)`) | PASS |
| Button icon | `size-4` | `[&_svg:not([class*='size-'])]:size-4` | PASS |
| Navigation icon | `size-5` | `StatCard` & Sidebar `IconContainer` (`size-5`) | PASS |
| Touch controls | `>= 44px` | `min-h-touch` (`2.75rem` / `44px`), `size-11` (`icon-touch`) | PASS |
| POS primary actions | `48–56px` | Checkout & POS terminal primary CTA buttons (`min-h-[48px]`–`min-h-[56px]`) | PASS |
| Desktop sheet | `50vw` | `AppSheet` + all 13 feature `<SheetContent>` panels (`720px` verified @ `1440px`) | PASS |
| Tablet sheet | `75vw` | `AppSheet` + all 13 feature `<SheetContent>` panels (`576px` verified @ `768px`) | PASS |
| Mobile sheet | `100vw` | `AppSheet` + all 13 feature `<SheetContent>` panels (`390px` verified @ `390px`) | PASS |

## Remediation Applied
- Upgraded all **13** legacy `<SheetContent>` panels across 8 feature files (`customers-udharo-page.tsx`, `inventory-panels.tsx`, `inventory-dashboard-page.tsx` ×6, `menu-management-page.tsx`, `multi-outlet-page.tsx`, `device-details-sheet.tsx`, `subscription-sheet.tsx`, `staff-roles-page.tsx`) from inconsistent `sm:w-[60vw] md:w-[50vw] lg:w-[45vw] xl:w-[40vw]` to canonical `w-full max-w-none overscroll-contain sm:w-[75vw] sm:max-w-none lg:w-[50vw]`.
- Standardized icon sizes (`h-4 w-4` → `size-4`, `h-5 w-5` → `size-5`) with `aria-hidden="true"` in `manager-operations-page.tsx`.
