# External Blockers & Next Prioritized Prompt (`BREZZA-FULLSTACK-MASTER-001`)

## External Blockers
1. **Flutter & Dart SDK Missing on Host:** `flutter` and `dart` are not installed on the local macOS machine, blocking `flutter pub get`, `flutter analyze`, `flutter test`, and Android/iOS builds.
2. **Staging/Production Credentials:** `INFRA-003` (Sentry DSN) and live payment gateway / IRD CBMS credentials are deferred until staging/production provisioning.

## Next Prioritized Implementation Prompt
1. Install Flutter & Dart SDKs on the build machine, run `cd mobile && flutter create . --platforms=android,ios && flutter pub get && flutter gen-l10n && flutter analyze && flutter test`, and wire the remaining Drift SQLite outbox sync integration tests against the local Express backend.
2. Provision staging `SENTRY_DSN` and execute `k6` peak-load benchmarks (`tests/load/`) against the containerized Docker stack.
