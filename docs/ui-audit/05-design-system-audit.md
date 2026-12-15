# UI-AUDIT-001 — Design System & Component Consistency (`05` & `06`)

- **Breeze ChiyaPOS v2.0:** Light theme default, OKLCH coral primary (`#d12607` / semantic `bg-primary`), Figtree + Noto Sans Devanagari, semantic soft badges.
- **Shared Root Fixes Applied (Zero `components/ui/*` Edits):**
  1. `PageHeader` (`frontend/src/components/shared/saas/page-header.tsx`): Changed `sm:flex-row` -> `lg:flex-row` and removed `shrink-0` on `actions`, fixing the `/pos/terminal @ 768px` title squeeze across all pages using `PageHeader`.
  2. `OrderHistoryDrawer` (`frontend/src/features/pos/components/order-history-drawer.tsx`): Set shadcn `SheetContent` to `w-full sm:max-w-none md:w-[40%]` and fixed order/amount spacing.
  3. `CheckoutPaymentDialog` (`frontend/src/features/payments/components/checkout-payment-dialog.tsx`): Added `gap-2 px-3.5` and `truncate` on bill selector button.
