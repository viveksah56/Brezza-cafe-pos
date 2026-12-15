# ChiyaPOS Phase 7 — Pilot & Release Checklist (`REL-002`, `REL-003`)

| Gate | Requirement | Status | Notes |
| :--- | :--- | :--- | :--- |
| Code & Tests | Backend Phases 1–7 + Frontend Lint & Build pass | PASS | All suites exited 0 after final edits |
| Security & Secrets | `npm audit --omit=dev` = 0 vulns; no hardcoded secrets | PASS | Verified locally |
| Containerization | `backend/Dockerfile`, `frontend/Dockerfile`, `compose.production.yml` | PASS | Ready for staging build |
| Hosted DNS & TLS | Domain DNS + HTTPS certificate termination | BLOCKED | Requires cloud/infra operator |
| Live Payment Credentials | Khalti/eSewa/Fonepay live keys + webhook TLS | BLOCKED | Requires merchant credentials |
| Thermal Printer Hardware | 58mm/80mm ESC/POS physical print test | BLOCKED | Requires on-site hardware |
| Backup Restore Drill | Live restore into isolated staging DB | BLOCKED | Requires staging DB target |
| Legal / Pilot Sign-off | Business/IRD compliance & pilot owner approval | BLOCKED | External stakeholder sign-off |

**Release Recommendation:** **NO-GO for unattended public production** until the 5 external operational blockers above are completed in staging/pilot commissioning. **GO for staging deployment.**
