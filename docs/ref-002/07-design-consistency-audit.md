# REF-002 — Design Consistency Audit

- **Design System:** Breeze ChiyaPOS v2.0 (OKLCH semantic CSS variables, Figtree Variable, Noto Sans Devanagari, light default + optional dark theme).
- **Hardcoded Color Scan:** `grep -rnE "#[0-9a-fA-F]{6}" frontend/src/features frontend/src/components/shared` returned **0** matches.
- **Token Compliance in New Components:**
  - `ErrorState` uses `border-destructive/30 bg-destructive-soft/40` and `text-destructive-soft-foreground`.
  - `OfflineBanner` uses `border-warning/30 bg-warning-soft text-warning-soft-foreground`.
  - `DataTable`, `FilterBar`, `SectionCard`, `LoadingState` use `bg-card`, `border-border`, `bg-muted/40`, `text-foreground`, `text-muted-foreground`.
  - `StatusBadge<TStatus>` maps domain statuses to `bg-success-soft`, `bg-primary-soft`, `bg-warning-soft`, `bg-destructive-soft`, and `bg-muted`.
