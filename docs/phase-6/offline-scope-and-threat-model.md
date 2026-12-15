# Phase 6 — Offline Scope & Threat Model

- **Permitted Offline:** Cached outlet catalog browsing, deterministic paisa order calculation, cash-only checkout (`commitOfflineCashSale`), and clearly labeled provisional offline receipt snapshots.
- **Blocked Offline:** Digital gateway verification (Khalti/eSewa/Fonepay/NEPALPAY), refunds, Udharo credit issuance, loyalty point redemption, stock transfers, and staff/role changes.
- **Captured Cash Evidence Policy:** Offline cash sales are never silently discarded. Revoked devices, expired leases, or price mismatches create `SyncConflict` records preserving `capturedPaisa` for authorized manager/owner resolution.
- **Browser Storage Risk:** IndexedDB storage can be cleared by OS/user or browser eviction; frequent server sync and operator procedures are required.
