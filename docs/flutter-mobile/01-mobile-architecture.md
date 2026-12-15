# Mobile Architecture Decision (`BREZZA-FLUTTER-DESIGN-001`)

- **Decision:** Use **Flutter + Dart** (Material 3, Riverpod, `go_router`, `Dio`, Drift/SQLite) in `mobile/`, sharing the existing Express 5 + PostgreSQL backend (`/api/v1/*`).
- **Coexistence:** Preserves the React 19 + Vite web application in `frontend/` and Express 5 backend in `backend/`; no separate mobile backend is created.
- **Native Release Boundary:** Native Android/iOS release remains separate from the web-first launch until `flutter analyze`, `flutter test`, and simulator/device qualification pass in an environment with Flutter SDK installed.
