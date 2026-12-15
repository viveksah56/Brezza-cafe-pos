# Phase 6 — Nepal Localization & Receipt Verification

- **English / Nepali Localization (`frontend/src/lib/i18n/`):** `i18next` + `react-i18next` configured with `en` and `ne` `common.json` namespaces and `document.documentElement.lang` synchronization.
- **Verified AD/BS Calendar (`nepal-calendar.service.ts` & `bs-calendar.ts`):** Lookup table for 2070–2090 BS anchored to `2070-01-01 BS === 2013-04-14 AD`, verified round-trip (`2026-12-07` <-> `2083-08-22 BS`), out-of-range rejection.
- **Kathmandu Timezone & Fiscal Year:** `getKathmanduDayBounds` computes `[startUtc, endUtc)` using `+05:45` (`Asia/Kathmandu`); `getNepalFiscalYear` switches on Shrawan 1 (BS month 4).
- **BigInt NPR Formatting:** `formatBigIntPaisaToNpr` uses exact BigInt quotient/remainder and Nepali grouping (verified above `Number.MAX_SAFE_INTEGER`).
