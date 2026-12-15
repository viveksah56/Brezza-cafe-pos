# BREZZA-MASTER-CHECKLIST-001 — Independent Release Decisions

| Release Scope | Environment Status | Decision | Conditions / Blockers |
|---|---|---|---|
| **Local Development & Demo** | `LOCAL_VERIFIED` | **GO** | Backend (`:8000`) & Frontend (`:5173`) running cleanly; `38/38` unit, `11/11` DB integration, `138/138` contrast, `2/2` E2E PASS; `0` prod vulns. |
| **Staging Deployment** | `EXTERNAL_BLOCKER` | **CONDITIONAL_GO** | Software ready; requires `EXT-01`, `EXT-02`, `EXT-03` (cloud host, Docker, DNS/TLS, Git CI). |
| **Controlled Stage 1 Pilot (Cash + Manual Methods)** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** | Software ready for 1-café pilot; requires staging/prod host (`EXT-01`/`EXT-02`), physical printer test (`EXT-07`), and merchant consent (`EXT-08`). |
| **Cash POS & Offline Cash** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** | Locally verified; requires pilot hardware & network-drop validation. |
| **Static QR / Bank Transfer / External Card** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** | Locally verified; requires merchant QR destination & bank account verification during onboarding. |
| **Internal Refunds & Manual Reconciliation** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** | Locally verified; independent approval and cumulative limits enforced. |
| **eSewa ePay v2 (Live)** | `MOCK_VERIFIED` / `EXTERNAL_BLOCKER` | **NO_GO** | Disabled; requires staging HTTPS callback host, live sandbox pass, and production merchant credentials (`EXT-05`). |
| **Khalti KPG-2 (Live)** | `MOCK_VERIFIED` / `EXTERNAL_BLOCKER` | **NO_GO** | Disabled; requires authorized merchant secret key, HTTPS return URL, and live sandbox pass (`EXT-05`). |
| **Fonepay Dynamic QR (Live)** | `MOCK_VERIFIED` / `EXTERNAL_BLOCKER` | **NO_GO** | Disabled; requires official Fonepay Dynamic QR merchant contract & UAT credentials (`EXT-05`). |
| **NEPALPAY QR (Live)** | `MOCK_VERIFIED` / `EXTERNAL_BLOCKER` | **NO_GO** | Disabled fail-closed; requires official NCHL / acquiring bank technical spec & UAT credentials (`EXT-05`). |
| **Paid SaaS Subscriptions** | `DISABLED` / `EXTERNAL_BLOCKER` | **NO_GO** | Disabled; requires separate Brezza platform merchant account qualification (`EXT-06`). |
| **Full Commercial Launch** | `PARTIAL` (`EXTERNAL_BLOCKER`) | **NO_GO** | Zero open internal P0/P1 defects; blocked by `EXT-01` through `EXT-08`. |
