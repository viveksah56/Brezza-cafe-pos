# 03 — Constraints & Indexes

- **Live Constraint Inventory (`public` schema):** `99` Primary Keys, `263` Foreign Keys, `40` Unique Constraints, `23` CHECK Constraints, `939` NOT NULL constraints.
- **Live Index Inventory:** `307` indexes (including `20261214000000_phase17_performance_indexes`).
- **Index Effectiveness (`pg_stat_user_tables`):**
  - `audit_logs` (`100,026` rows): `407,669` index scans vs `295` seq scans (`99.93%` index ratio)
  - `cafe_orders` (`20,272` rows): `414,617` index scans vs `104` seq scans (`99.97%` index ratio)
  - `order_items` (`60,309` rows): `295,634` index scans vs `220` seq scans (`99.93%` index ratio)
  - `bills` (`18,039` rows): `216,292` index scans vs `10` seq scans (`99.995%` index ratio)
  - `payments` (`18,015` rows): `101,769` index scans vs `70` seq scans (`99.93%` index ratio)
- **Hardening Observation (Non-Blocking for Local, Recommended Expand-Contract Pre-Production):** Several financial child foreign keys (`payments`, `refunds`, `cafe_orders`, `subscription_invoices`) currently use `ON DELETE CASCADE` on parent tenant/outlet/order FKs; application services never hard-delete parents with financial history, and migrating these FKs from `CASCADE` to `RESTRICT` in a reviewed expand-contract migration is recommended before commercial launch.
