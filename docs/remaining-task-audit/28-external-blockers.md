# REMAINING-TASK-AUDIT-001 — External Blockers & Deferred Features (`28-external-blockers.md`, `29-deferred-features.md`)

## External Blockers
1. **Production Hosting, Managed PostgreSQL, Domain, DNS & TLS** — Required from infra owner before staging/production cutover.
2. **Live Payment Merchant Credentials** — Khalti, eSewa, Fonepay, and NEPALPAY merchant credentials (Platform & Tenant). Code & sandbox verification exist; live settlement is blocked.
3. **Production SMTP / Transactional Email** — Provider credentials & DNS verification (SPF/DKIM) required.
4. **Physical Thermal Printers (58mm / 80mm)** — Physical hardware test required before café pilot.
5. **Staging Database Backup & Restore Drill** — Must be run with privileged backup role (`pg_dump` under `chiyapos_runtime` is blocked by `FORCE ROW LEVEL SECURITY` on `audit_alerts`).
6. **Legal, Tax & Pilot Café Sign-Off** — Commercial pricing & pilot acceptance.

## Deferred Features (Out of Web-First Scope)
- Flutter Android / iOS native apps, store signing, and native mobile printing.
- IRD / CBMS technical sync integration.
