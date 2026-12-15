# ChiyaPOS Phase 7 — Environment & Feature Flags (`OPS-008`)

## Production Environment Validation (`backend/src/config/env.ts`)
When `NODE_ENV=production`, `envSchema.superRefine` fails startup immediately if:
- `CORS_ORIGIN` contains `*`.
- `JWT_ACCESS_SECRET` equals `JWT_REFRESH_SECRET` (or either is `< 32` chars).
- `ALLOW_UNSAFE_LOCAL_PRICING` or `ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT` is `true`.
- `MERCHANT_SECRET_KEY` is missing or `< 32` chars.

## Feature Flags & Runtime Controls
- `APP_VERSION` (default `1.0.0`)
- `SHUTDOWN_TIMEOUT_MS` (default `10000`, range `1000–60000`)
- `FEATURE_LOYALTY_ENABLED` (default `true`)
- `FEATURE_OFFLINE_SYNC_ENABLED` (default `true`)
- `FEATURE_DIGITAL_PAYMENTS_ENABLED` (default `true`)
- `FEATURE_MULTI_OUTLET_ENABLED` (default `true`)

Templates provided in `backend/.env.production.example` and `frontend/.env.production.example`.
