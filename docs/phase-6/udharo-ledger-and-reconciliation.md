# Phase 6 — Udharo Ledger & Reconciliation

- **Account (`CustomerCreditAccount`):** `creditLimitPaisa`, `outstandingPaisa`, `isFrozen`, `version`.
- **Immutable Ledger (`CustomerCreditLedgerEntry`):** `charge`, `repayment`, `refund`, `write_off`, `adjustment` with unique `(tenantId, operationKey)`.
- **FIFO Repayment Allocation (`CreditRepaymentAllocation`):** `recordCreditRepayment` allocates repayments FIFO against open `charge` entries, rejects overpayment (`409 OVERPAYMENT_NOT_ALLOWED`), and never counts repayments as product sales revenue.
- **Atomic Limit Guard:** `issueCreditCharge` validates `outstanding_paisa + amount <= credit_limit_paisa` atomically in SQL.
