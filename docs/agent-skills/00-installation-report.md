# SKILLS-MASTER-001 — Installation Report (`00-installation-report.md`)

## Environment Baseline
- **Workspace:** `/Users/bibeksah/Documents/bibek-project/cafe-pos`
- **Node.js:** `v26.12.1`
- **npm:** `12.2.1`
- **Python:** `3.9.6`
- **Antigravity CLI (`agy`):** Not installed on PATH (`command not found: agy`; desktop Antigravity `hub-2.38.0` active).

## Summary of Installed Skills
| Skill / Package | Global | Project | Version / Source | Status |
|---|---|---|---|---|
| `agy-fast` | Yes (`~/.gemini/config/plugins/agy-fast`) | Not needed (global plugin) | `v0.3.4` | Verified (`agy-fast doctor` OK) |
| `vercel-react-best-practices` | Yes (`~/.gemini/config/skills/vercel-react-best-practices`) | Yes (`.agents/skills/vercel-react-best-practices`) | `vercel-labs/agent-skills` | Verified |
| `web-design-guidelines` | Yes (`~/.gemini/config/skills/web-design-guidelines`) | Yes (`.agents/skills/web-design-guidelines`) | `vercel-labs/agent-skills` | Verified |
| `frontend-design` | Yes (`~/.gemini/config/skills/frontend-design`) | Yes (`.agents/skills/frontend-design`) | `anthropics/skills` | Verified |
| `webapp-testing` | Yes (`~/.gemini/config/skills/webapp-testing`) | Yes (`.agents/skills/webapp-testing`) | `anthropics/skills` | Verified (with Socket/Snyk advisory noted) |
| `impeccable` | Yes (`~/.gemini/config/skills/impeccable`, engine `~/.impeccable/bin/0.1.36/impeccable`) | Yes (`.agent/`) | `v0.1.36` | Verified (design hook & telemetry disabled) |
| `ui-ux-pro-max` (`ui-ux-pro-max-cli`) | Yes (`~/.agents/skills/ui-ux-pro-max`) | Yes (`.agents/skills/ui-ux-pro-max` + companion design skills) | `nextlevelbuilder/ui-ux-pro-max-skill` | Verified |
| `sentry-instrument` | Yes (`~/.gemini/config/skills/sentry-instrument`) | Yes (`.agents/skills/sentry-instrument`) | `getsentry/plugin-antigravity` | Verified (skill only; no Sentry SDK/MCP configured) |
| Google Stitch skills (16 skills) | Yes (`~/.gemini/config/skills/*`) | Yes (`.agents/skills/*`) | `google-labs-code/stitch-skills` | Verified |
