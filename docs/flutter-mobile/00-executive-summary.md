# BREZZA-FLUTTER-DESIGN-001 — Executive Summary

**Date:** 2026-12-08  
**Mobile Stack:** Flutter + Dart + Material 3 + Riverpod + `go_router` + `Dio` + Drift/SQLite + `flutter_secure_storage` + ARB l10n (`en`, `ne`)  
**Backend:** Shared Express 5 + PostgreSQL API (`/api/v1/*`, `{ data, status, meta }` envelope)

## Implemented Scope (`mobile/`)
1. **Official Brezza Design System (`mobile/lib/design_system/`):**
   - `AppColors`: Immutable brand tokens (`#007A87`, `#E06A3B`, `#FDFBF7`) and complete Light/Dark semantic palettes + Chart series 1–5.
   - `AppColorSchemes` & `BrezzaThemeExtension`: Explicit Material 3 `ColorScheme` + custom `ThemeExtension` (`copyWith`, `lerp`, `context.brezza`).
   - `AppTheme`: Centralized Light & Dark `ThemeData` + `ThemeModeController` (Light/Dark/System persisted in `SharedPreferences`).
   - `AppTextTheme`: Tabular numerals (`FontFeature.tabularFigures()`) and Devanagari-safe line height / zero negative tracking.
   - Reusable widgets: `AppButton` (48dp / 56dp POS), `AppStatusBadge` (color + icon + label), `AppMetricCard`, `AppAdaptiveNavigation` (Phone `NavigationBar`, Tablet `NavigationRail`, Landscape expanded rail), `AppOfflineBanner`, `AppResponsiveLayout`.
2. **Core Networking, Money & Offline Outbox (`mobile/lib/core/`):**
   - `BrezzaApiClient`: Dio client with `FlutterSecureStorage` Bearer token injection and 401 refresh-token rotation.
   - `MoneyUtils`: Integer-paisa `BigInt` formatting to `NPR`.
   - `OutboxEventRecord`: Offline cash-sale outbox contract.
3. **Screens & Branding (`mobile/lib/features/`, `mobile/assets/branding/`):**
   - `LoginPage`, `PinLoginPage`, `OwnerDashboardPage`, `PosTerminalPage` (Portrait bottom bar + Landscape 3:2 split), `KdsPage`, `TablesPage`, `app_router.dart`, `app_en.arb`, `app_ne.arb`, and `test/design_system_test.dart`.
