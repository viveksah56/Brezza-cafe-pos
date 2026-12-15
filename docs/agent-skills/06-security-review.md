# SKILLS-MASTER-001 — Security Review (`06-security-review.md`)

## Installer Security Scan Outputs (`npx skills add`)
- `vercel-react-best-practices`: Gen `Safe`, Socket `0 alerts`, Snyk `Low Risk`.
- `web-design-guidelines`: Installed from `vercel-labs/agent-skills`.
- `frontend-design`: Installed from `anthropics/skills`.
- `webapp-testing`: Gen `Safe`, Socket `1 alert (gptAnomaly)`, Snyk `Med Risk (1 issue)` — review before running bundled scripts; prefer Playwright tests in `frontend/tests/e2e/`.
- `sentry-instrument`: Gen `Safe`, Socket `0 alerts`, Snyk `Med Risk (2 issues)` — documentation/guidance skill only; no Sentry SDK or DSN installed.
- `google-labs-code/stitch-skills`: `react-vite-dashboard`, `remotion`, `shadcn-ui`, `site-md` flagged Snyk `Med Risk (1 issue)` each; `design-md` Snyk `Low Risk`.
- `impeccable`: Telemetry explicitly opted out (`npx impeccable telemetry off` / answered `n`), design hooks declined (`n`) to avoid unexpected edit hooks.

## Runtime & Policy Guardrails
- PostgreSQL `FORCE ROW LEVEL SECURITY`, RBAC, subscription entitlements, and integer-paisa payment verification remain intact and unmodified.
- Root [AGENTS.md](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/AGENTS.md) prohibits uploading customer/financial records to external design services and prohibits exposing Sentry auth tokens or PII.
