# External Blockers & Remaining Tasks (`BREZZA-FLUTTER-DESIGN-001`)

## External Environment Blocker
- **Flutter & Dart SDK Not Installed:** `which flutter` and `which dart` returned not found on the local macOS host, and no SDK was present in `/opt/homebrew/bin/flutter`, `~/flutter/bin/flutter`, `~/development/flutter/bin/flutter`, `~/fvm/default/bin/flutter`, or `/usr/local/bin/flutter`.
- **Impact:** `flutter pub get`, `flutter gen-l10n`, `flutter analyze`, `flutter test`, `flutter build apk`, `flutter build ios`, and Android/iOS emulator screenshots could **not** be executed on this machine.

## Next Steps Once Flutter SDK Is Installed
1. Run `cd mobile && flutter create . --platforms=android,ios` (preserving `lib/`, `test/`, `assets/`, `pubspec.yaml`, `analysis_options.yaml`, `l10n.yaml`).
2. Run `flutter pub get && flutter gen-l10n && flutter analyze && flutter test`.
3. Wire remaining feature repositories (`orders`, `inventory`, `customers`, `reports`, `settings`) to `/api/v1/*` and run Android/iOS simulator & physical-device qualification.
