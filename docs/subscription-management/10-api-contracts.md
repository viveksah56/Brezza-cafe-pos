# Subscription & Entitlement API Contracts

Base paths: `/api/v1/subscription` and `/api/v1/platform`

## Tenant Endpoints
- `GET /api/v1/subscription` — Current tenant subscription.
- `GET /api/v1/subscription/entitlements` — Effective feature flags and resource quotas (`outlets`, `staff`).
- `GET /api/v1/subscription/usage` — Current usage vs. plan limits (`quotas`, `status`, `planCode`, `planName`, `periodEnd`).
- `GET /api/v1/subscription/plans` — Versioned plans catalog.

## Platform Admin Endpoints
- `GET /api/v1/platform/plans` — List versioned plans and features.
- `POST /api/v1/platform/plans` — Create draft plan & version 1 (validates `FEATURE_REGISTRY` & `dependsOn`).
- `PATCH /api/v1/platform/plans/:id/draft` — Update draft version (`409 PLAN_VERSION_IMMUTABLE` if published/archived).
- `POST /api/v1/platform/plans/:id/publish` — Publish immutable plan version.
- `POST /api/v1/platform/plans/:id/clone` — Clone latest version into a new draft.
- `POST /api/v1/platform/plans/:id/archive` — Archive plan.
- `GET /api/v1/platform/features` — List registered feature definitions.
- `POST /api/v1/platform/subscriptions/assign` — Assign published plan version to a tenant (`tenantId`, `planVersionId`, `billingInterval?`, `startTrial?`, `reason`).
- `GET /api/v1/platform/tenants/:tenantId/entitlements` — Inspect tenant entitlements and overrides.
- `POST /api/v1/platform/tenants/:tenantId/overrides` — Grant tenant feature/limit override (`featureKey`, `value`, `isUnlimited`, `reason`, `startsAt?`, `endsAt?`).
- `POST /api/v1/platform/tenants/:tenantId/overrides/:overrideId/revoke` — Revoke an active override.
