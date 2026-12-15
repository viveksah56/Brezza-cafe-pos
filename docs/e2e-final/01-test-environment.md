# 01 — Test Environment & Synthetic Fixtures

- **Application Stack:** React 19 / Vite (`http://localhost:5173`), Express 5 / Node.js (`http://localhost:8000`), PostgreSQL 18.6 + Prisma 7.10.1 (`FORCE ROW LEVEL SECURITY` under restricted `chiyapos_runtime`).
- **Isolated Synthetic Data Verified:**
  - `108` synthetic tenants, `190` outlets (including multi-outlet tenant fixtures), seeded role accounts (`platform_admin`, `owner`, `admin`, `branch_manager`, `manager`, `cashier`, `waiter`, `barista`, `accountant`).
  - `20,118` synthetic orders, `18,015` payments, `19,932` stock movements, `100,843` audit logs.
  - Zero real merchant credentials or customer PII used.
