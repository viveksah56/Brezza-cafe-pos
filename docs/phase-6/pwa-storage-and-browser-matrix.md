# Phase 6 — PWA Storage & Browser Matrix

- **Service Worker (`frontend/public/sw.js`):** Caches static app shell (`/`, `/manifest.webmanifest`, `/favicon.svg`, `/icon-192.png`, `/icon-512.png`) and `/assets/*` / `.woff2` fonts only.
- **Zero Sensitive Caching:** All `/api/*`, auth, and cross-origin requests bypass Cache Storage. IndexedDB is never deleted by service worker activation.
- **Browser Qualification Scope:** Chromium/Desktop Playwright + Node/tsx integration verified; physical thermal ESC/POS hardware and mobile Safari/Android WebView remain external hardware qualification items.
