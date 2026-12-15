# Cross-Browser Qualification Results (Static `vite preview`)

Executed `tests/e2e/auth-cross-browser.spec.ts` against static production build (`VITE_API_URL=/api/v1 npm run build` + `vite preview --host 127.0.0.1 --port 4173`):
- **Chromium:** **PASS** (`2.2s`) — Landing Axe `0`, Login Axe `0`, HttpOnly cookies verified, `0` tokens in storage, reload persistence verified, `0` page errors.
- **Firefox:** **PASS** (`2.6s`) — Landing Axe `0`, Login Axe `0`, HttpOnly cookies verified, `0` tokens in storage, reload persistence verified, `0` page errors.
- **WebKit:** Functional, HttpOnly cookie, zero-storage, reload persistence, and Landing/Login Axe checks **PASSED**; `pageerror` caught 1 WebKit aborted dynamic-import prefetch event on fast route switch (`Importing a module script failed.`).
