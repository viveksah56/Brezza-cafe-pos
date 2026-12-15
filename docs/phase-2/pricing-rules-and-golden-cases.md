# Pricing Rules & Golden Cases (`PHASE2_V1`)

**Engine:** `backend/src/modules/pricing/domain/pricing-engine.ts` (`calculateOrderPricing`)  
**Policy Version:** `PHASE2_V1` (Pure deterministic `bigint` math, no floating-point `Number` or `Math.round`)

## 1. Algorithm Summary
1. Line gross: `(unitPricePaisa + sum(modifier.priceDeltaPaisa * modifier.quantity)) * quantity`.
2. Discounts: Apply line discounts, then allocate order-level discount across lines using largest-remainder (`allocateLargestRemainder`) with earlier-index tie-break.
3. Service charge: `applyBasisPoints(netSubtotalPaisa, serviceChargeBp)` (half-up).
4. VAT (`exclusive`): `applyBasisPoints(taxableBasePaisa, vatBp)` on taxable lines (+ service charge when `serviceChargeTaxable=true`).
5. VAT (`inclusive`): `extractInclusiveVat(taxableInclusivePaisa, vatBp)` extracts tax without double taxation.
6. Rounding: `computeRoundingAdjustment` to `roundingUnitPaisa`.

## 2. Verified Golden Fixtures (`tests/unit/pricing/pricing-engine.test.ts`)
| Case | Subtotal | Discount | Service | VAT | Total (paisa) |
|---|---:|---:|---:|---:|---:|
| 1 x NPR 100, no service | 10000 | 0 | 0 | 1300 | 11300 |
| 10% discount, 10% service | 10000 | 1000 | 900 | 1287 | 11187 |
| 2 x NPR 125.50 + NPR 10 mod | 27100 | 0 | 0 | 3523 | 30623 |
| 1 paisa taxable, half-up | 1 | 0 | 0 | 0 | 1 |
| VAT exempt, no service | 10000 | 0 | 0 | 0 | 10000 |
| 100% authorized discount | 10000 | 10000 | 0 | 0 | 0 |
