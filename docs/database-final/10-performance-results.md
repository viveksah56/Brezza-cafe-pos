# 10 — Database Performance Results (Local Lab)

- **PostgreSQL `pg_stat_database`:** `cache_hit_pct = 99.83%` (`27,993,102` hits / `46,782` disk reads), `deadlocks = 0`, `db_size = 205 MB`.
- **Top Table Index Ratios:** `99.93%`–`99.995%` index scan ratios across `audit_logs`, `cafe_orders`, `order_items`, `bills`, `payments`, and `payment_intents`.
- **Live End-to-End Query Latency:** Paginated reads `p95 = 12.95–14.12ms`, dashboard aggregations `p95 = 24.38–24.96ms`, 200-request concurrent burst `464.9 RPS`, `0%` errors, `p95 = 39.98ms`.
- *(Distinguished as local macOS PostgreSQL 18.6 lab metrics; hosted production profiling remains separate.)*
