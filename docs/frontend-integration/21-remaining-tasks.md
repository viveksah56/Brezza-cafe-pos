# Remaining Tasks (`FE-INTEGRATION-FINAL-001`)

| Area | Status | Notes |
|---|---|---|
| Local routes, navigation, 9/9 role logins, 8/9 tables (`DataTable`), core E2E, deep sub-dialogs, 401/403 negative paths, backend unit + Phase 1–7 regressions | `COMPLETE_VERIFIED` | All automated checks passed with exit code `0`. |
| Secondary/rare sub-dialog mutations not yet individually scripted in Playwright (e.g., every branch transfer edit variant or multi-split edge case) | `PARTIAL` | Covered at backend integration level (`Phase 1–7`) and core UI flows; incremental E2E expansion can continue without blocking local sign-off. |
| Hosted DNS/TLS, live Khalti/eSewa/Fonepay merchant keys, 58mm/80mm thermal printers, staging DB restore drill, legal & pilot café sign-off | `EXTERNAL_BLOCKER` | Requires production infrastructure, merchant credentials, physical hardware, and stakeholder sign-off. |
| Flutter mobile/tablet apps & IRD/CBMS tax sync | `DEFERRED` | Explicitly out of scope for current web POS release. |
