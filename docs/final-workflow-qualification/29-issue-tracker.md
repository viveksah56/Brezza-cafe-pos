# FINAL-WORKFLOW-001 — Issue Tracker (`29-issue-tracker.md`)

| ID | Priority | Area | Root Cause | Status | Verification |
|---|---|---|---|---|---|
| `FWF-001` | `P1` | `/admin/plans`, `/admin/billing`, `/admin/support` @ `320px` | `<TabsList>` did not wrap on `320 × 568` `small-mobile`, causing horizontal overflow | **RESOLVED** | Added `h-auto max-w-full flex-wrap justify-start`; `tests/responsive/all-routes.spec.ts -g "Platform Admin routes"` passed (`1/1`) |
| `FWF-002` | `P2` | Load testing (`k6`) | `k6` CLI not installed on local macOS host | **PARTIAL / BLOCKED** | `which k6` returned `k6 not found` |
| `FWF-003` | `P2` | Local container deployment | No `Dockerfile*` or `docker-compose*` in workspace root | **MISSING** | `ls Dockerfile* docker-compose*` returned no matches |
| `FWF-004` | `P2` | Platform Admin future scope | Promotions (`PLAT-022`), Announcements UI (`PLAT-028`), Dynamic Email UI (`PLAT-029`) | **MISSING** | Documented in `docs/platform-admin/` |
| `FWF-005` | `P2` | Accounting future scope | Dedicated Expenses ledger (`OWNER-018`) & full P&L (`OWNER-019`) not in Prisma schema | **MISSING** | Documented in `docs/owner-workspace/` |
