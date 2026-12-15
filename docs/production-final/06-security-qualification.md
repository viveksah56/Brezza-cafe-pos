# 06 — Security Qualification

- PostgreSQL `89/89` `FORCE ROW LEVEL SECURITY` under non-superuser `chiyapos_runtime` (`rolsuper=false`, `rolbypassrls=false`).
- `phase1-foundation.test.ts` (**4/4 PASS**): Argon2, JWT + refresh token rotation/reuse detection, PIN lockout, RBAC, anti-header-spoofing, Helmet, strict CORS, durable rate limits, audit secret redaction.
- AES-256-GCM AAD merchant credential isolation, `0` production `npm audit` vulnerabilities, `0` leaked secrets in workspace or `frontend/dist`.
