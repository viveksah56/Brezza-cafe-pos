# Financial Reconciliation Verification (`BREZZA-PILOT-001`)

## 1. Deterministic Synthetic Scenario (Section 28)
- Opening float: `NPR 2,000`
- Cash sales: `NPR 6,000`
- Verified digital sales: `NPR 3,000`
- Udharo sales: `NPR 1,000`
- Cash refund: `NPR 500`
- Cash in: `NPR 300` | Cash out: `NPR 200`
- Cash Udharo repayment: `NPR 400`
- Counted cash: `NPR 7,950`

**Expected & Verified Arithmetic:**
- Gross sales = `6,000 + 3,000 + 1,000 = NPR 10,000`
- Net sales = `10,000 - 500 = NPR 9,500`
- Expected closing cash = `2,000 + 6,000 - 500 + 300 - 200 + 400 = NPR 8,000`
- Cash variance = `7,950 - 8,000 = NPR -50`
- Outstanding Udharo = `1,000 - 400 = NPR 600`
- Verified digital collections = `NPR 3,000`
- Net cash collections = `6,000 - 500 + 400 = NPR 5,900`

## 2. Live Seeded Database Reconciliation (`npm run db:seed:verify`)
- Audited **99 PostgreSQL tables** (all eligible business tables `>= 100` rows).
- `paidOrders`: `17,993`
- `paidOrderTotalPaisa`: `'2653562304'`
- `settledPaymentsTotalPaisa`: `'2653562304'`
- `reconciled`: `true`
