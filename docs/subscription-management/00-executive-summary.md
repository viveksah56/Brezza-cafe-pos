# BREZZA-SUBSCRIPTION-001 — Executive Summary

Implemented the database-driven dynamic subscription plan builder, feature registry with dependency & implementation validation, private custom plans, tenant subscription assignment, tenant feature overrides, web UI, and Flutter entitlement integration for Brezza POS (`Brezza_Cafe_Pos_System`).

## Key Implemented Capabilities
- **Backend Domain & Validation (`backend/src/modules/subscription/domain/entitlements.ts`):**
  - Extended `FeatureSpec` with `category` and `dependsOn` (`multiOutlet -> ["inventory"]`, `auditExport -> ["auditViewer"]`, `tamperVerify -> ["auditViewer"]`).
  - Added `validatePlanFeatures()` enforcing unknown-key rejection, `isImplemented` checks (rejecting `loyaltyUdharo` and `publicApi` when enabled), and `dependsOn` dependency enforcement on draft creation, draft updates, and publishing.
- **Backend Services & APIs (`backend/src/modules/subscription/`):**
  - `GET /api/v1/subscription/usage` — Tenant-scoped quota usage (`outlets`, `staff`) and plan summary.
  - `POST /api/v1/platform/subscriptions/assign` — Assigns a published plan version (including `private` custom plans such as `"Custom Growth"`) to a tenant with optional trial activation and audit logging.
  - `GET /api/v1/platform/tenants/:tenantId/entitlements` — Inspects resolved tenant entitlements and `TenantFeatureOverride` records.
  - `POST /api/v1/platform/tenants/:tenantId/overrides` — Grants a feature or limit override with reason and audit trail.
  - `POST /api/v1/platform/tenants/:tenantId/overrides/:overrideId/revoke` — Revokes an active override with audit trail.
- **Web Admin & Shared Gate (`frontend/src/`):**
  - Multi-step `PlanBuilderWizard` in `frontend/src/features/platform-admin/components/plan-builder-wizard.tsx` supporting `public`/`private` visibility, integer-paisa pricing, quotas, feature dependency auto-selection, and draft/publish actions.
  - Comparison Matrix tab in `frontend/src/features/platform-admin/pages/plans-features-page.tsx`.
  - Versioned Plan Assignment & Tenant Feature Overrides sections in `frontend/src/features/platform-admin/components/subscription-sheet.tsx`.
  - Reusable `<FeatureGate>` component in `frontend/src/components/shared/feature-gate.tsx`.
- **Flutter Mobile (`mobile/lib/features/subscription/`):**
  - Added `SubscriptionRepository` (`tenantEntitlementsProvider`) wired to `GET /api/v1/subscription/entitlements`, `SubscriptionPage`, and `/subscription` route in `app_router.dart` & `settings_more_page.dart`.
