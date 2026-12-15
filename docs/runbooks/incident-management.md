# Incident Management & Operational Troubleshooting Runbook

- **Responsible Role:** On-Call SRE / Platform Admin / Support Lead
- **Related Runbooks:** [docs/phase-3/reconciliation-runbook.md](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/docs/phase-3/reconciliation-runbook.md), [docs/phase-6/conflict-policy-and-recovery-runbook.md](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/docs/phase-6/conflict-policy-and-recovery-runbook.md)

## Severity Classification
| Severity | Definition | Response SLA | Examples |
|---|---|---|---|
| **SEV-1** | Critical outage, data loss, or confirmed security/RLS breach | Immediate (< 15 min) | Cafés unable to take orders, DB unavailable, suspected cross-tenant leakage |
| **SEV-2** | Major feature degraded with operational workaround | < 30 min | Digital payment gateway outage (cash POS still operational), sync backlog spike |
| **SEV-3** | Limited defect affecting subset of non-critical workflows | Next business day | Report export formatting issue, single outlet printer config |
| **SEV-4** | Minor UX defect or enhancement request | Backlog | Copy tweak, cosmetic alignment |

## Common Failure Playbooks
1. **API Outage:** Check `/api/v1/health/live` and `/api/v1/health/ready`, inspect container logs (`requestId`, `statusCode >= 500`), verify DB connectivity, restart or roll back per `rollback.md`.
2. **Database Outage:** Check PostgreSQL health, active connections vs `DATABASE_POOL_MAX`, disk utilization, and lock waits. Fail over to managed standby or execute `backup-and-restore.md`.
3. **Payment Provider Outage (Khalti / eSewa / Fonepay / NEPALPAY):** Cash POS remains unaffected. Keep `FEATURE_DIGITAL_PAYMENTS_ENABLED=false` or disable affected gateway in tenant config; reconcile pending intents per `docs/phase-3/reconciliation-runbook.md`.
4. **Stuck Offline Sync / Device Revocation:** Inspect `/admin/devices` and `/admin/synchronization`. Revoking a lost device blocks new sessions without deleting already-synced financial records; follow `docs/phase-6/conflict-policy-and-recovery-runbook.md`.
5. **Secret Rotation / Compromised Secret:** Generate new 48-byte secrets (`openssl rand -base64 48`), rotate `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` (invalidates active sessions), re-encrypt `merchant_gateway_configs` if rotating `MERCHANT_SECRET_KEY`, audit `audit_logs`, and document in post-incident review.
6. **Certificate Renewal:** Renew via Certbot/ACME (`certbot renew --nginx`), verify TLS 1.2/1.3 chain with `openssl s_client`, and alert at < 21 days to expiry.
7. **Printer Troubleshooting:** Distinguish browser print preview vs physical 58mm/80mm ESC/POS thermal printer USB/LAN connection; reprint via receipt history (duplicate print does not duplicate financial ledger entries).

## Customer Communication Templates (EN / NE)
- **EN (SEV-1/SEV-2):** *"We are currently investigating a service disruption affecting [feature]. Cash POS offline mode remains available. Next update in 30 minutes."*
- **NE (SEV-1/SEV-2):** *"हाल [सेवा] मा आएको प्राविधिक समस्याको समाधान भइरहेको छ। नगद पीओएस अफलाइन मोड यथावत सञ्चालनमा छ। अर्को जानकारी ३० मिनेटभित्र दिइनेछ।"*
