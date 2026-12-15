# 13 — Production Deployment Runbook (Summary)

References existing canonical runbook `docs/master-qualification/staging-deployment-runbook.md` and `docs/runbooks/backup-and-restore.md`:
1. Initialize private Git repo after verifying `.gitignore` and zero-secret scan; pin GitHub Actions to commit SHAs.
2. Provision staging server + managed PostgreSQL (`chiyapos_runtime` non-superuser + separate migration role) + TLS.
3. Build & scan immutable Docker images (`compose.production.yml` / `docker-compose.staging.yml`), run `migrate` profile explicitly (`npx prisma migrate deploy`), and verify `/health` + `/health/ready`.
4. Run Playwright smoke suite (Chromium/Firefox/WebKit against `vite preview`/staging), Sentry test alert, off-host backup + WAL PITR drill, and rollback drill.
5. Keep unqualified live digital payment gateways and paid SaaS checkout disabled until merchant UAT contracts and live credentials are explicitly approved.
