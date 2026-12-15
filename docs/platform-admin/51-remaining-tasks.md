# BREZZA-PLATFORM-ADMIN-MASTER-002 — Remaining Tasks & External Blockers (`51-remaining-tasks.md`)

## 1. Future Product Scope (`MISSING`)
1. **Promotions & Discount Codes (`PLAT-022`):** Dedicated coupon/promo code CRUD and SaaS billing discount redemption flow.
2. **Platform Announcements UI (`PLAT-028`):** Broadcast banner/announcement management for tenant workspaces.
3. **Dynamic Email Provider & Template UI (`PLAT-029`):** Admin configuration UI for SMTP/transactional email templates (currently `not_configured` unless env vars are provided).
4. **Granular Platform Sub-Roles:** Dedicated role permissions beyond `platform_admin` (e.g., `Billing Admin`, `Support Agent`, `Auditor`) and standalone routes for `/admin/features` or `/admin/subscriptions` if separated from `/admin/plans` and `/admin/cafes`.

## 2. External Environment & Hardware Blockers (`EXTERNAL_BLOCKER`)
1. **`EXT-001` (Flutter / Dart CLI absent on host):** Mobile POS/KDS/Waiter Flutter integration cannot be built or tested on this host.
2. **`EXT-002` (Docker & physical thermal printer hardware absent on host):** Containerized deployment and physical ESC/POS / cash drawer / Khalti / eSewa / Fonepay / NEPALPAY live merchant settlement require target hardware/credentials.
3. **Production Ops:** Domain, DNS, TLS, hosted Redis/SMTP, staging DB restoration drill, and legal/pilot café sign-off.
