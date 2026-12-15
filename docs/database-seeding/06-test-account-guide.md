# Development Test Accounts (`BREZZA-SEED-001`)

All synthetic test accounts use Argon2-hashed passwords and PINs generated via `hashSecret()` (configured via `SEED_DEFAULT_PASSWORD` / `SEED_DEFAULT_PIN` in development).

| Account Email | Role | Purpose |
|---|---|---|
| `platform-admin@example.test` | `platform_admin` | Platform management (`/admin/*`) |
| `owner@example.test` | `owner` | Complete owner workspace (`/dashboard/owner`) |
| `manager@example.test` | `branch_manager` | Outlet management (`/dashboard/manager`) |
| `cashier@example.test` | `cashier` | POS operations (`/pos/terminal`) |
| `barista@example.test` | `barista` | Kitchen display (`/pos/kds`) |
| `waiter@example.test` | `waiter` | Table operations (`/pos/tables`) |
| `accountant@example.test` | `accountant` | Read-only financial reports (`/finance`, `/reports`) |
| `inventory@example.test` | `inventory_manager` | Inventory operations (`/menu`) |

*(Canonical E2E accounts `platformadmin@gmail.com`, `owner@gmail.com`, `manager@gmail.com`, etc. are also preserved for existing Playwright suites.)*
