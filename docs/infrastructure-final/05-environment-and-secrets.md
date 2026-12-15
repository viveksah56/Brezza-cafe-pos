# 05 — Environment & Secret Management

- **Separated Environment Templates:** `.env.staging.example`, `.env.production.example`, `backend/.env.example`, `backend/.env.production.example`, `frontend/.env.example`, `frontend/.env.production.example`.
- **Startup Validation:** Backend validates all required environment variables at boot via Zod (`backend/src/config/env.ts`) and enforces production financial safety guards (`OPS-008` verified in `phase7-production-readiness.test.ts`).
- **Frontend Bundle Secret Scan:** `0` secrets, live keys, Sentry auth tokens, or private keys in `frontend/dist/assets/`.
- **Workspace Secret Scan:** `0` findings across `1,664` scanned files.
- **Production Gateway Restriction:** Unqualified live gateways (Fonepay, eSewa, Khalti, NEPALPAY QR) and paid SaaS checkout remain disabled.
