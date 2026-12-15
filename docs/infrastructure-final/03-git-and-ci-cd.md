# 03 — Git & CI/CD Qualification

- **Git Hygiene:** Hardened root `.gitignore` to exclude `.env*`, `backups/`, `*.dump*`, `*.sql*`, `*.hmac`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `*.jks`, `credentials*.json`, `service-account*.json`, and Playwright traces/reports.
- **Secret Scan:** Scanned `1,664` workspace files — **`0`** secrets, private keys, AWS keys, live gateway keys, Sentry tokens, or GitHub PATs found.
- **Workflows Audited:** `.github/workflows/ci.yml`, `.github/workflows/security.yml`, `.github/workflows/deploy-production.yml` (minimal `contents: read` / `packages: read` permissions, protected `production` environment, mandatory `confirm_backup_verified=YES` gate, fail-closed `PROD_DEPLOY_HOST` gate).
- **Pre-Publish Note:** Workspace remains `NOT_A_GIT_REPO` until authorized to initialize Git and push to a private GitHub repository; pin third-party GitHub Actions (`actions/checkout`, etc.) to full commit SHAs before enabling automated workflows.
