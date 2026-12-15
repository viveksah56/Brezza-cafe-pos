# REF-001 — Frontend Contract Report

- **No Backend/Prisma Coupling:** `frontend/src/lib/enums/domain.enum.ts` defines frontend-safe domain constants without importing Prisma runtime or backend modules.
- **TypeScript `erasableSyntaxOnly` Compliance:** All frontend enums (`UserRole`, `OrderLifecycleStatus`, `PaymentProvider`, `SubscriptionStatus`, `UnitDimension`) use `as const` objects paired with matching union types, passing `tsc -b` cleanly.
- **API Payload Preservation:** Every enum member preserves the exact persisted lowercase wire value (`"owner"`, `"cashier"`, `"khalti"`, `"active"`, `"mass"`, etc.), so all existing API contracts remain unchanged.
- **UI Visual & Form Standardization:**
  - `frontend/src/features/menu/pages/menu-management-page.tsx`: Active tab pill uses `bg-primary-soft text-primary-ink ring-1 ring-primary-ink/25`; availability toggle buttons (`ON` / `OFF · 86'd`) use `bg-success-soft text-success-soft-foreground` / `bg-destructive-soft text-destructive-soft-foreground`; modal selects replaced with standardized `<SelectField>`.
  - `frontend/src/features/payments/pages/payment-settings-page.tsx`: Provider and Environment `<select>` elements replaced with standardized `<SelectField>`.
