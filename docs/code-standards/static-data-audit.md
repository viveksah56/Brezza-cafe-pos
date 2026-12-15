# BREZZA-ENUM-STANDARD-001 — Static Data Audit

- **Audited Scope:** All `26` Prisma schema files (`70` enums), `19` backend enum/constant modules, `5` frontend enum/constant modules, and `packages/api-contracts/openapi.yaml`.
- **Static vs Dynamic Separation Preserved:**
  - **Static Enums:** Stable lifecycle states, roles, movement types, payment providers, audit severities, UI modes (`domain.enum.ts` / Prisma enums).
  - **Database-Driven Dynamic Entities (Preserved):** Subscription plans & NPR prices, menu categories/products/modifiers, tax rates, merchant gateway configs, suppliers, outlets, merchant expense categories, customers, and promotions.
- **Zero Breaking Changes:** No persisted PostgreSQL enum values were renamed or removed.
