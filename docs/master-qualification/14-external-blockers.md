# BREZZA-FINAL-VERIFY-001 — External Blockers & Release Gates (EXT-01 to EXT-12)

| ID | Blocker / Gate | Responsible Party | Required Prerequisite & Setup | Verification Evidence | Safe Disabled Behavior |
|---|---|---|---|---|---|
| `EXT-01` | Cloud Host, Docker CLI & Managed PostgreSQL | DevOps / Infra | Provision Linux host + managed PG 18 (TLS + PITR) + Redis | `docker compose up -d` + `/api/v1/health/ready` `200` | Local execution only; Docker classified `NOT_VERIFIED` |
| `EXT-02` | Domain, DNS & TLS Certificates | DevOps / Infra | Configure `<domain>`, `app.<domain>`, `api.<domain>` + Let's Encrypt TLS | Valid HTTPS cert + HSTS + CORS check | Local `localhost` only |
| `EXT-03` | Git Remote & CI/CD Secrets | Engineering Lead | Initialize Git remote & GitHub Actions secrets | Green CI build/test workflow | Local manual verification |
| `EXT-04` | Hosted Sentry DSN & Alert Channels | DevOps / SRE | Configure Sentry DSNs + Slack/Email/PagerDuty routing | Verified redacted test alert received | Structured JSON logs only |
| `EXT-05` | Live Digital Payment Gateways (Fonepay, eSewa, Khalti, NEPALPAY QR) | Merchant / Providers / Acquirer | Official Fonepay Dynamic QR & NCHL NEPALPAY specs + authorized sandbox/live credentials + staging HTTPS callbacks | Live sandbox + production UAT receipts | Fail-closed disabled (`403`/`503`); Cash unaffected |
| `EXT-06` | Paid Brezza SaaS Subscription Checkout | Brezza Business / Finance | Separate Brezza platform merchant account & independent qualification | Verified SaaS checkout & renewal ledger | Disabled (`NO_GO`) |
| `EXT-07` | Physical 58mm/80mm Thermal Printer & POS Hardware | Pilot Ops | Test thermal printer, cash drawer, barcode scanner & power/network cut | Signed hardware qualification sheet | Browser print fallback; print errors never reverse payment |
| `EXT-08` | Stage 1 Live Café Pilot (7–14 Operating Days) | Pilot Café Owner / Ops | Execute 7–14 days with 1 café under merchant consent | Signed pilot acceptance + daily cash/stock parity | Commercial launch `NO_GO` |
| `EXT-09` | Target-Host Backup Restore & Rollback Drill | DevOps / SRE | Execute `infra/backup/restore-drill.sh` + image digest rollback on hosted staging | Restore parity + rollback logs on target host | Local ETM drill only |
| `EXT-10` | Approved Commercial Pricing & Plan Entitlements | Product / Business | Finalize NPR tier pricing, trial periods, and grace-period policies | Signed pricing & plan catalog approval | Demo seed plans only |
| `EXT-11` | Nepal Legal, IRD/VAT & NRB Compliance Approval | Legal / Tax Counsel | Confirm VAT invoicing, IRD fiscal requirements, and NRB merchant non-custodial compliance | Written legal & fiscal sign-off | Commercial launch `NO_GO` |
| `EXT-12` | Final Merchant & Executive Release Authorization | Executive / Merchant | Formal sign-off after `EXT-01`–`EXT-11` closure | Signed Go-Live approval | Production activation blocked |
