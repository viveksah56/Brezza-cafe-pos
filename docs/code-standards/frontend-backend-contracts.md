# BREZZA-ENUM-STANDARD-001 — Frontend & Backend Contracts

- **Browser Safety:** Frontend never imports `@prisma/client` or server-side Prisma runtime; all browser-safe enums live in `frontend/src/lib/enums/domain.enum.ts` using TypeScript `as const` objects + union types (`erasableSyntaxOnly` compliant).
- **Zero Drift Guarantee:** `backend/tests/unit/enum-contract-sync.test.ts` parses `backend/prisma/schema/*.prisma` and asserts exact member parity against `frontend/src/lib/enums/domain.enum.ts` on every test run.
- **API Envelope:** Preserves `{ data, status, meta }` / `{ success, data, meta }` with `218/218` frontend API calls matched against `269` backend endpoints.
