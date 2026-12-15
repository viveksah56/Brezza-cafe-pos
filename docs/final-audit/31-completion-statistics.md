# Completion Statistics (`31-completion-statistics.md`)

## `FIX-001` through `FIX-030` Breakdown (`fix-001-to-030-registry.json`)
- **Total requirements:** `30` (`FIX-001`–`FIX-030`)
- **Completed and verified (`COMPLETE_VERIFIED`):** `27`
- **Implemented but untested (`IMPLEMENTED_UNTESTED`):** `0`
- **Partially completed (`PARTIAL`):** `2` (`FIX-026` — `k6` missing locally; `FIX-027` — `docker` missing locally, DB restore drill passed)
- **Missing (`MISSING`):** `0`
- **Broken (`BROKEN`):** `0`
- **Security risks (`SECURITY_RISK`):** `0`
- **External blockers (`EXTERNAL_BLOCKER`):** `1` (`FIX-029` — hosted DNS/TLS, live Khalti/eSewa/Fonepay keys, thermal printers, staging restore drill, legal & pilot café sign-off)
- **Deferred (`DEFERRED`):** `0` in `FIX-001..030` (`Flutter mobile apps` and `IRD/CBMS` tracked in `DEF-SCOPE-001` / `28-deferred-features.md`)
- **Not applicable (`NOT_APPLICABLE`):** `0`
- **Verified completion percentage (`27 / 30`):** **`90.0%`** (including `PARTIAL` & `EXTERNAL_BLOCKER` in denominator)
- **Local verified completion excluding external blocker (`27 / 29`):** **`93.1%`**

## Automated Test Pass Rate (Executed Local Suites)
- Backend: `33 / 33` (`100%`)
- Frontend Cross-Browser Playwright (`all-routes` + `fe-integration` + `deep-dialogs-and-negative` + `role-logins` across Chromium, Firefox, WebKit): `57 / 57` (`100%`)
