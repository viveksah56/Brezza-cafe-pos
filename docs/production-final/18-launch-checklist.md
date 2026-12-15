# 18 — Commercial Launch Gate Checklist

- [x] Local Frontend, Backend, Database, Security & Synthetic E2E Qualification (**GO**)
- [x] Zero ESLint/TS errors, Zero prod dependency vulnerabilities, Zero leaked secrets
- [x] Local Encrypt-then-MAC backup, tampering/wrong-key rejection & isolated restore drill
- [ ] Authorize private Git repo & SHA-pinned CI/CD (`EXT-10`)
- [ ] Provision hosted staging + managed PostgreSQL + TLS + Docker smoke (`EXT-01`–`EXT-03`)
- [ ] Execute hosted 15m/60m k6 load, WAL PITR, rollback drill & Sentry test alert (`EXT-07`, `EXT-09`)
- [ ] Obtain Nepal legal/tax/IRD clearance & on-site 58mm/80mm printer sign-off (`EXT-08`)
- [ ] Complete Stage 1 (7–14 day) & Stage 2 (3–5 café) controlled pilot acceptance
- [ ] Complete live merchant gateway UAT & credentials before enabling digital gateways / paid SaaS (`EXT-04`–`EXT-06`)
