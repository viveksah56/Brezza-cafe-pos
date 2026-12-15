import assert from "node:assert/strict";
import { describe, it } from "node:test";

/**
 * Canonical Daily Cash Register Reconciliation (BREZZA-PILOT-001 §9).
 * All monetary amounts in exact integer paisa.
 */
function computeExpectedClosingCashPaisa(input: {
  openingFloatPaisa: bigint;
  confirmedCashSalesPaisa: bigint;
  cashRefundsPaisa: bigint;
  cashInMovementsPaisa: bigint;
  cashOutMovementsPaisa: bigint;
  cashUdharoRepaymentsPaisa: bigint;
}): bigint {
  return (
    input.openingFloatPaisa +
    input.confirmedCashSalesPaisa -
    input.cashRefundsPaisa +
    input.cashInMovementsPaisa -
    input.cashOutMovementsPaisa +
    input.cashUdharoRepaymentsPaisa
  );
}

describe("BREZZA-PILOT-001: Synthetic Café Pilot Dry-Run Qualification", () => {
  it("PILOT-WF-12 (§9): daily cash reconciliation formula reconciles exact integer paisa without double-counting", () => {
    const expectedClosing = computeExpectedClosingCashPaisa({
      openingFloatPaisa: 500000n, // NPR 5,000.00
      confirmedCashSalesPaisa: 1245000n, // NPR 12,450.00
      cashRefundsPaisa: 45000n, // NPR 450.00
      cashInMovementsPaisa: 100000n, // NPR 1,000.00
      cashOutMovementsPaisa: 150000n, // NPR 1,500.00
      cashUdharoRepaymentsPaisa: 80000n, // NPR 800.00
    });
    assert.equal(expectedClosing, 1730000n); // Exact NPR 17,300.00

    const countedCashPaisa = 1725000n; // NPR 17,250.00
    const variancePaisa = countedCashPaisa - expectedClosing;
    assert.equal(variancePaisa, -5000n); // Exact -NPR 50.00 shortage logged for review
  });

  it("PILOT-WF-09/10 (§10): recipe consumption (3 Cappuccinos) reconciles opening, GRN, consumption, wastage, and closing stock", () => {
    // 3 Cappuccinos: 18g coffee, 150ml milk, 5g sugar each (scaled in milli-units: 1g = 1000milli)
    const qtySold = 3n;
    const coffeeConsumedMilli = qtySold * 18000n;
    const milkConsumedMilli = qtySold * 150000n;
    const sugarConsumedMilli = qtySold * 5000n;

    assert.equal(coffeeConsumedMilli, 54000n); // 54g
    assert.equal(milkConsumedMilli, 450000n); // 450ml
    assert.equal(sugarConsumedMilli, 15000n); // 15g

    // Full stock balance equation: Opening + GRN - Consumption - Wastage = Expected Closing
    const openingCoffeeMilli = 1000000n; // 1,000g
    const grnCoffeeMilli = 500000n; // 500g
    const wasteCoffeeMilli = 10000n; // 10g
    const closingCoffeeMilli =
      openingCoffeeMilli + grnCoffeeMilli - coffeeConsumedMilli - wasteCoffeeMilli;
    assert.equal(closingCoffeeMilli, 1436000n); // 1,436g
  });
});
