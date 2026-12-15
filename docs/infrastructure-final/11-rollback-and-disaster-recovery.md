# 11 — Rollback & Disaster Recovery Qualification

- **Immutable Release Strategy:** `.github/workflows/deploy-production.yml` gates rollout on explicit `release_tag` and `confirm_backup_verified=YES`, promoting the staging-qualified immutable image rather than rebuilding in production.
- **Database Rollback Safety:** Never restore an outdated SQL dump over newer committed café transactions; use expand-contract migrations and forward compensating fixes.
- **Target-Environment Rollback Drill:** **NOT_VERIFIED / EXTERNAL_BLOCKER** until hosted staging with Docker/container registry is provisioned.
