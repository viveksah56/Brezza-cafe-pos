# 13 — Complete Backend Integration Test Results

Executed **26 of 27** backend test files (`seeder.test.ts` excluded to avoid resetting active dev seed data):

| Suite Group | Test Files | Passed | Failed | Duration | Exit Code |
|---|---:|---:|---:|---:|---:|
| Unit + Document Export + ESC/POS Printing | 13 | **42** | 0 | 406ms | 0 |
| Phase 1 Foundation (`FORCE RLS`, RBAC, Auth, Rate Limit) | 1 | **4** | 0 | 1,212ms | 0 |
| Phases 2, 3, 5, 6, 7 + Inventory Concurrency + List Optimization | 7 | **23** | 0 | 2,665ms | 0 |
| Domain Masters (Cashier, Inventory-Staff, Manager, Subscription, Waiter) | 5 | **13** | 0 | 1,699ms | 0 |
| **TOTAL EXECUTED** | **26** | **82** | **0** | **5,982ms** | **0** |

*Note:* PostgreSQL integration suites were executed against isolated `cafe_pos_phase1_test` under restricted role `chiyapos_runtime` with `--test-force-exit` because shared `pg.Pool` handles remain open after suite completion.
