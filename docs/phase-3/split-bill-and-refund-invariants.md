# Split Bill & Refund Invariants (`POS-006`, `POS-007`)

## Split Bills
- Equal splits use `allocateLargestRemainder` across `subtotalPaisa`, `discountPaisa`, `serviceChargePaisa`, `taxableBasePaisa`, `vatPaisa`, and `totalPaisa` so component sums match the parent `CafeOrder` exactly.
- `Bill` row locks (`SELECT ... FOR UPDATE`) and pending intent reservations prevent concurrent over-payment.

## Refunds
- Cumulative `requested + approved + processing + succeeded + unknown` refunds are locked against `Payment` and rejected if exceeding `payment.amountPaisa` (`422 REFUND_LIMIT_EXCEEDED`).
- Cash refunds require an open shift and record a `cash_refund` `CashMovement`.
