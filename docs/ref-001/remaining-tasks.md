# REF-001 — Remaining Tasks

## Completed in Current Scope
- All backend route-level `requireRoles(...)` calls standardized onto module role constants (`ROLE_GROUPS`, `ORDER_ROLES`, `PAYMENT_ROLES`, `SUBSCRIPTION_ROLES`, `INVENTORY_ROLES`, `OPERATIONS_ROLES`, `Role.PLATFORM_ADMIN`, `Role.OWNER`).
- Canonical module `enums/` and `constants/` created across `auth`, `order`, `payment`, `subscription`, `inventory`, and `operations`.
- Frontend `erasableSyntaxOnly`-safe domain enums created in `frontend/src/lib/enums/domain.enum.ts` and wired into `frontend/src/lib/rbac.ts`.
- UI contrast and `<SelectField>` alignment fixes applied in `/menu` and `/settings/payments`.

## Optional Future Follow-Ups (Non-Blocking)
- Migrate internal service-layer status string literals (e.g., `"paid"`, `"open"`, `"closed"`, `"voided"` in `pos.service.ts`, `shift.service.ts`, `payment.service.ts`) to module enums incrementally as services are touched.
- Replace inline feature-level status badge `Record<string, ...>` maps in frontend pages with keys from `frontend/src/lib/enums/domain.enum.ts`.
- Re-capture browser screenshots of `/menu` and `/settings/payments` if visual sign-off artifacts are desired.
