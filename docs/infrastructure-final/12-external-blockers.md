# 12 — External Blockers & Responsible Parties

| Blocker ID | Item | Status | Responsible Party |
|---|---|---|---|
| `EXT-01` | Provision hosted staging & production compute + Docker runtime | EXTERNAL_BLOCKER | Cloud / DevOps Owner |
| `EXT-02` | Provision managed PostgreSQL (TLS, separate migration/runtime roles, WAL PITR) | EXTERNAL_BLOCKER | Cloud / DBA Owner |
| `EXT-03` | Domain DNS records, HTTPS/TLS certificates, & off-host encrypted backup bucket | EXTERNAL_BLOCKER | Cloud / DevOps Owner |
| `EXT-04` | Official Fonepay & NEPALPAY merchant UAT contracts & sandbox/live credentials | EXTERNAL_BLOCKER | Business / Acquiring Bank |
| `EXT-05` | Reachable eSewa & Khalti sandbox/live merchant accounts & credentials | EXTERNAL_BLOCKER | Business / Merchant |
| `EXT-06` | Paid SaaS subscription platform merchant approval | EXTERNAL_BLOCKER | Business / Finance |
| `EXT-07` | Hosted 15-min/60-min `k6` load & endurance tests + target rollback drill | EXTERNAL_BLOCKER | DevOps / SRE (post `EXT-01`) |
| `EXT-08` | On-site 58mm/80mm physical thermal printer & cash drawer qualification | EXTERNAL_BLOCKER | Operations / Pilot Café |
| `EXT-09` | Hosted Sentry DSN & live alert delivery test | EXTERNAL_BLOCKER | DevOps / SRE (post `EXT-01`) |
| `EXT-10` | Authorize private GitHub repository creation & SHA-pinned Actions push | EXTERNAL_BLOCKER | Repo Owner |
