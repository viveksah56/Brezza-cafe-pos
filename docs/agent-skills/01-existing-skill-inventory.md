# SKILLS-MIGRATION-001 — Existing Skill Inventory (`01-existing-skill-inventory.md`)

## Discovery Summary (`/Users/bibeksah/Documents/bibek-project/cafe-pos`)
- **Repository Root:** `/Users/bibeksah/Documents/bibek-project/cafe-pos` (`git` repository not initialized; `git rev-parse --show-toplevel` exited `128`).
- **Previously Installed at Root (`.agents/skills/`):**
  - `vercel-react-best-practices` (`vercel-labs/agent-skills`) — `PROJECT_ROOT`, `INSTALLER_MANAGED`
  - 16 `google-labs-code/stitch-skills` (`design-md`, `enhance-prompt`, `react-vite-dashboard`, `remotion`, `shadcn-ui`, `site-md`, `stitch-*`, `taste-design`) — `PROJECT_ROOT`, `INSTALLER_MANAGED`
- **Previously Installed Nested in `frontend/.agents/skills/`:**
  - `shadcn` (`shadcn/ui`) — `NESTED_PROJECT`, `INSTALLER_MANAGED` (migrated to `.agents/skills/shadcn/`)
  - 16 `google-labs-code/stitch-skills` — `NESTED_PROJECT`, `DUPLICATE` (100% identical to root copies via `diff -rq`)
- **Previously Installed Symlinks in `frontend/.grok/skills/`:**
  - 17 symlinks pointing to `../../.agents/skills/*` — `NESTED_PROJECT`, `DUPLICATE`
- **Nested Lockfile:** `frontend/skills-lock.json` (`5737` bytes) — `NESTED_PROJECT`, `DUPLICATE`
- **Backend Nested Skills:** None (`backend/.agent`, `backend/.agents` absent).
- **Installer-Managed Legacy Root Directory (`.agent/skills/`):**
  - `impeccable` (`v0.1.36`) — `LEGACY_PROJECT`, `INSTALLER_MANAGED` (retained in `.agent/skills/impeccable/` so Antigravity discovers it without duplication).
