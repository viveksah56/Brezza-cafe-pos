# UI-STANDARD-001 — Design Token, Button, Icon, Tooltip & Table Standards (`03`–`08`)

- **CSS Sizing Tokens (`frontend/src/index.css`):**
  - `--control-height: 2.5rem` (`40px`), `--control-height-touch: 2.75rem` (`44px`), `--control-icon-size: 1rem` (`16px`), `--control-gap: 0.5rem` (`8px`).
  - `--table-header-min-height: 2.75rem` (`44px`), `--table-row-min-height: 3.5rem` (`56px`), `--table-action-size: 2.5rem` (`40px`).
- **Button & Action Wrapper (`ActionButton`):** Standardizes 40px/44px min-height, leading/trailing 16px Lucide icons, and pending state while keeping `components/ui/button.tsx` untouched.
- **Icon-Only Table Actions & Tooltips (`TableActionButton`, `TableRowActions`):** 40×40px button with `aria-label`, Base UI `Tooltip` (`delay={300}` in `AppProvider`, hover + keyboard focus + Escape dismissal), `disabledReason` support, and `DropdownMenu` overflow after 3 actions.
- **DataTable (`frontend/src/components/shared/saas/data-table.tsx`):** Enforces 44px header height, 56px row min-height, `<caption>`, `scope="col"`, `aria-sort`, and responsive `overflow-x-auto`.
