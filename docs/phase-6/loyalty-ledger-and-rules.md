# Phase 6 — Loyalty Ledger & Rules

- **Versioned Rules (`LoyaltyProgramVersion`):** DB-driven `earnRatePointsPer100`, `minSpendPaisa`, `pointValuePaisa`, `minRedeemPoints`, `maxRedeemPct`, `expiryDays`.
- **Immutable Ledger (`LoyaltyLedgerEntry`):** Append-only PostgreSQL table (`earned`, `redeemed`, `expired`, `reversed`, `adjusted`) with unique `(tenantId, operationKey)`.
- **Atomic Redemption & Reversal:** `redeemLoyaltyPoints` uses atomic SQL `WHERE available_points >= pts` preventing concurrent overspend; `reverseLoyaltyPoints` and `adjustLoyaltyPoints` record auditable entries.
