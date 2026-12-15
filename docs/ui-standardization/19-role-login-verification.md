# UI-STANDARD-FINAL-001 — Dedicated Role Login Verification (`ROL-01`..`ROL-09`)

Executed in `frontend/tests/responsive/role-logins.spec.ts` using isolated Chromium browser contexts (`1366x768`):

| Scenario | Role | Seeded Account | Target Route | Forbidden Route Checked | Overflow / Axe | Status |
|---|---|---|---|---|---|---|
| `ROL-01` | `admin` | `admin@gmail.com` | `/dashboard/administration` | `/admin` (redirected) | `0 / 0` | `PASS` |
| `ROL-02` | `branch_manager` | `manager@gmail.com` | `/dashboard/manager` | `/admin` (redirected) | `0 / 0` | `PASS` |
| `ROL-03` | `cashier` | `cashier@gmail.com` | `/dashboard/cashier` | `/staff` (redirected) | `0 / 0` | `PASS` |
| `ROL-04` | `barista` | `barista@gmail.com` | `/dashboard/barista` | `/staff` (redirected) | `0 / 0` | `PASS` |
| `ROL-05` | `waiter` | `waiter@gmail.com` | `/dashboard/waiter` | `/staff` (redirected) | `0 / 0` | `PASS` |
| `ROL-06` | `employee` | `employee@gmail.com` | `/dashboard/staff` | `/settings/payments` (redirected) | `0 / 0` | `PASS` |
| `ROL-07` | `accountant` | `accountant@gmail.com` | `/dashboard/accounting` | `/staff` (redirected) | `0 / 0` | `PASS` |
| `ROL-08` | `inventory_manager` | `inventory@gmail.com` | `/dashboard/inventory` | `/staff` (redirected) | `0 / 0` | `PASS` |
| `ROL-09` | `branch_manager` | `manager@gmail.com` | `/manager` | `/admin` (redirected) | `0 / 0` | `PASS` |

- **Result:** `9 / 9` seeded role scenarios passed (`29.5s`, `0` overflows, `0` WCAG 2.2 AA violations).
