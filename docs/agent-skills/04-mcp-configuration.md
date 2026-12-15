# SKILLS-MASTER-001 — MCP & Observability Configuration (`04-mcp-configuration.md`)

- **Configured in `~/.gemini/config/mcp_config.json`:** `next-devtools`, `stitch`.
- **Desktop Active MCP Servers:** `agy-fast_fast` (5 eager tools), `figma_figma` (lazy), `next-devtools` (lazy), `stitch` (lazy).
- **Sentry MCP & SDK:** Not configured. No `@sentry/*` package is installed in `frontend/package.json` or `backend/package.json`. Per `SKILLS-MASTER-001` Section 13, production telemetry is intentionally NOT connected until environment DSN, PII/credential masking, and token boundaries are configured.
- **Duplicate Prevention:** `agy-fast` is installed globally only (`~/.gemini/config/plugins/agy-fast`) and not duplicated at project level; `impeccable` design hooks were declined (`n`) to avoid duplicate active hooks.
