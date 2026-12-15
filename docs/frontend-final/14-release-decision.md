# 14 — Independent Release Decisions

| Release Gate | Decision | Justification |
|---|---|---|
| **Local Frontend Qualification** | **GO** | All internal frontend quality gates met: `0` lint/TS errors, `138/138` contrast PASS, `14/14` viewports `0px` overflow, `26/26` Light/Dark Axe `0` violations, `218/218` API calls matched, lab `LCP <= 560ms` & `CLS <= 0.0647`, `40/40` backend unit tests PASS |
| **Local Production Build** | **GO** | `tsc -b && vite build` clean (`175` hashed chunks, `225.93 KiB` gzip initial JS `<= 300 KiB`, `0` exposed source maps, `0` secrets) |
| **Hosted Staging** | **NOT_VERIFIED** | No hosted staging environment deployed or verified yet |
| **Production Frontend Release** | **CONDITIONAL_GO** | Approved once hosted staging smoke verification, Nginx/CDN cache headers, and cross-browser `vite preview` CI pass |
| **Full Commercial Operation** | **NO_GO** | Externally blocked until live merchant UAT/credentials for Fonepay/eSewa/Khalti/NEPALPAY, paid SaaS checkout approval, physical printer qualification, and hosted production infrastructure with off-host backups/PITR are complete |
