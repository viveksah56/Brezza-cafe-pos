# BREZZA-ENUM-STANDARD-001 — Canonical Enum Registry

- **Prisma Persisted Domain Enums:** `70` enums across `backend/prisma/schema/*.prisma` (single source of truth for PostgreSQL & backend services).
- **Backend Module Re-Exports:** `19` enum/constant modules under `backend/src/modules/*/enums/` & `constants/`.
- **Frontend Browser-Safe Synchronized Enums (`frontend/src/lib/enums/domain.enum.ts`):** `33` readonly `as const` objects + union types (`28` Prisma-synchronized domain enums + `5` UI/qualification enums: `SortDirection`, `ViewMode`, `ThemeMode`, `Locale`, `ReleaseDecision`).
- **Automated Parity Gate:** `backend/tests/unit/enum-contract-sync.test.ts` verifies **100% exact value parity** between all `28` synchronized Prisma enums and `frontend/src/lib/enums/domain.enum.ts`.
- **Localized Display Labels:** `frontend/src/lib/enums/enum-labels.ts` provides exhaustive English (`en`) and Nepali (`ne`) `Record<Enum, LocalizedLabel>` mappings and `enumToSelectOptions()`.
