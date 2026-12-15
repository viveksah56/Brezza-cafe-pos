# Remaining Internal Tasks & External Blockers

1. **Manual Screen-Reader Walkthroughs (EXTERNAL_BLOCKER):** Execute real macOS Safari + VoiceOver (`0/186`) and Windows NVDA (`0/186`) audits including English & Nepali speech announcements.
2. **All-186-Route Automated Axe Sweep in CI:** Expand `auth-cross-browser.spec.ts` with role-specific `storageState` fixtures in GitHub Actions to run automated Axe across all 186 routes against static `vite preview`.
3. **WebKit Prefetch Abort Hygiene:** Investigate and eliminate the 1 WebKit `Importing a module script failed.` console event during rapid `/` -> `/login` navigation.
