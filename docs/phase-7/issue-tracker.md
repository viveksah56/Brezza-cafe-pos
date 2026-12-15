# ChiyaPOS Phase 7 — Issue Tracker

| ID | Area | Description | Resolution / Status |
| :--- | :--- | :--- | :--- |
| P7-UI-01 | POS Order History Drawer | Left sidebar `TakeawayNPR 813` spacing collision & right header `Order ORD-2083-100` clipping | RESOLVED (`order-history-drawer.tsx`) |
| P7-OPS-01 | Health & Graceful Drain | Missing `/api/v1/health/ready` DB check & `SIGTERM` draining | RESOLVED (`health.routes.ts`, `dbConnect.ts`, `server.ts`) |
| P7-EXT-01 | Hosted DNS / TLS | Public domain & TLS cert provisioning | BLOCKED (External infra) |
| P7-EXT-02 | Live Gateways | Live Khalti/eSewa/Fonepay merchant keys | BLOCKED (Merchant credentials) |
| P7-EXT-03 | Thermal Printer | Physical 58mm/80mm ESC/POS hardware test | BLOCKED (Physical hardware) |
| P7-EXT-04 | Staging Load / Restore | `k6` staging load test & isolated DB restore drill | DEFERRED (Requires staging infra) |
