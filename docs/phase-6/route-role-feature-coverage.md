# Phase 6 — Route, Role & Feature Coverage

| Route | Allowed Roles | Backing Feature |
| :--- | :--- | :--- |
| `/customers` | `owner`, `admin`, `manager`, `branch_manager`, `cashier`, `accountant` | `CustomersUdharoPage` (CRM, Loyalty, Udharo) |
| `/pos/terminal` | `owner`, `admin`, `manager`, `branch_manager`, `cashier`, `employee` | `PosTerminalPage` + `SyncStatusBar` + Dexie outbox |
| `/api/v1/sync/*` | `SYNC_ROLES.DEVICE_SYNC` / `STATUS_READ` / `CONFLICT_RESOLVE` | Offline lease, bootstrap, push, pull, heartbeat, conflicts |
| `/api/v1/customers/*` | `CUSTOMER_ROLES.READ` / `WRITE` / `CREDIT_POLICY_MANAGE` / `CREDIT_WRITE_OFF` | Profiles, consent, feedback, Udharo ledger |
| `/api/v1/loyalty/*` | `LOYALTY_ROLES.READ` / `REDEEM` / `PROGRAM_MANAGE` / `ADJUST` | Versioned loyalty program & ledger |
