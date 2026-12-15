# Token Rotation, Reuse Detection & Session Revocation

- **Backend Integration Evidence:** `backend/tests/integration/phase1-foundation.test.ts` (`T15-T19` — **PASS**): verifies JWT claims, atomic refresh-token rotation, reuse detection, PIN lockout, device revocation, and user deactivation.
- **Frontend Axios Single-Flight Refresh:** `frontend/src/lib/api/http-client.ts` enforces `withCredentials: true`, single-flight `refreshSessionSingleFlight()`, bounded single retry (`_retriedAfterRefresh`), and clean `UNAUTHORIZED_EVENT` dispatch.
- **Browser Reload Persistence:** Verified on static `vite preview` across Chromium, Firefox, and WebKit.
