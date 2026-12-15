import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  allocateLargestRemainder,
  applyBasisPoints,
  parseNprInputToPaisa,
  parsePaisaString,
} from "@/modules/pricing/domain/money.js";
import {
  calculateOrderPricing,
  PRICING_POLICY_VERSION,
} from "@/modules/pricing/domain/pricing-engine.js";

describe("FIN-001/002/003: Money & Pricing Engine", () => {
  it("validates strict paisa decimal string parsing and rejects floats/scientific/overflow", () => {
    assert.equal(parsePaisaString("0"), 0n);
    assert.equal(parsePaisaString("12550"), 12550n);
    assert.equal(parseNprInputToPaisa("125.50"), 12550n);
    assert.equal(parseNprInputToPaisa("280"), 28000n);
    assert.throws(() => parsePaisaString("12.50"));
    assert.throws(() => parsePaisaString("1e5"));
    assert.throws(() => parsePaisaString("-100"));
    assert.throws(() => parsePaisaString("9223372036854775808"));
    assert.throws(() => parsePaisaString(12500));
  });

  it("matches all 6 Phase 2 golden pricing fixtures (exclusive, service charge taxable, half-up)", () => {
    // Case 1: 1 x NPR 100, no service
    const c1 = calculateOrderPricing({
      currency: "NPR",
      policyVersion: PRICING_POLICY_VERSION,
      taxMode: "exclusive",
      vatBp: 1300,
      serviceChargeBp: 0,
      serviceChargeTaxable: true,
      roundingUnitPaisa: 1,
      lines: [
        {
          menuItemId: "item-1",
          variantId: null,
          itemNameSnapshot: "Chiya",
          variantNameSnapshot: null,
          taxCategory: "taxable",
          quantity: 1,
          unitPricePaisa: 10000n,
          catalogVersion: 1n,
          modifiers: [],
        },
      ],
    });
    assert.equal(c1.subtotalPaisa, 10000n);
    assert.equal(c1.discountPaisa, 0n);
    assert.equal(c1.serviceChargePaisa, 0n);
    assert.equal(c1.vatPaisa, 1300n);
    assert.equal(c1.totalPaisa, 11300n);

    // Case 2: 10% discount, 10% service
    const c2 = calculateOrderPricing({
      currency: "NPR",
      policyVersion: PRICING_POLICY_VERSION,
      taxMode: "exclusive",
      vatBp: 1300,
      serviceChargeBp: 1000,
      serviceChargeTaxable: true,
      roundingUnitPaisa: 1,
      discountPercent: 10,
      lines: [
        {
          menuItemId: "item-1",
          variantId: null,
          itemNameSnapshot: "Chiya",
          variantNameSnapshot: null,
          taxCategory: "taxable",
          quantity: 1,
          unitPricePaisa: 10000n,
          catalogVersion: 1n,
          modifiers: [],
        },
      ],
    });
    assert.equal(c2.subtotalPaisa, 10000n);
    assert.equal(c2.discountPaisa, 1000n);
    assert.equal(c2.serviceChargePaisa, 900n);
    assert.equal(c2.vatPaisa, 1287n);
    assert.equal(c2.totalPaisa, 11187n);

    // Case 3: 2 x NPR 125.50 + NPR 10 modifier per unit
    const c3 = calculateOrderPricing({
      currency: "NPR",
      policyVersion: PRICING_POLICY_VERSION,
      taxMode: "exclusive",
      vatBp: 1300,
      serviceChargeBp: 0,
      serviceChargeTaxable: true,
      roundingUnitPaisa: 1,
      lines: [
        {
          menuItemId: "item-2",
          variantId: null,
          itemNameSnapshot: "Latte",
          variantNameSnapshot: null,
          taxCategory: "taxable",
          quantity: 2,
          unitPricePaisa: 12550n,
          catalogVersion: 1n,
          modifiers: [
            {
              modifierId: "mod-1",
              titleSnapshot: "Oat Milk",
              priceDeltaPaisa: 1000n,
              quantity: 1,
            },
          ],
        },
      ],
    });
    assert.equal(c3.subtotalPaisa, 27100n);
    assert.equal(c3.vatPaisa, 3523n);
    assert.equal(c3.totalPaisa, 30623n);

    // Case 4: 1 paisa taxable, half-up
    const c4 = calculateOrderPricing({
      currency: "NPR",
      policyVersion: PRICING_POLICY_VERSION,
      taxMode: "exclusive",
      vatBp: 1300,
      serviceChargeBp: 0,
      serviceChargeTaxable: true,
      roundingUnitPaisa: 1,
      lines: [
        {
          menuItemId: "item-3",
          variantId: null,
          itemNameSnapshot: "1p",
          variantNameSnapshot: null,
          taxCategory: "taxable",
          quantity: 1,
          unitPricePaisa: 1n,
          catalogVersion: 1n,
          modifiers: [],
        },
      ],
    });
    assert.equal(c4.subtotalPaisa, 1n);
    assert.equal(c4.vatPaisa, 0n);
    assert.equal(c4.totalPaisa, 1n);

    // Case 5: VAT exempt, no service
    const c5 = calculateOrderPricing({
      currency: "NPR",
      policyVersion: PRICING_POLICY_VERSION,
      taxMode: "exclusive",
      vatBp: 1300,
      serviceChargeBp: 0,
      serviceChargeTaxable: true,
      roundingUnitPaisa: 1,
      lines: [
        {
          menuItemId: "item-4",
          variantId: null,
          itemNameSnapshot: "Water",
          variantNameSnapshot: null,
          taxCategory: "exempt",
          quantity: 1,
          unitPricePaisa: 10000n,
          catalogVersion: 1n,
          modifiers: [],
        },
      ],
    });
    assert.equal(c5.subtotalPaisa, 10000n);
    assert.equal(c5.vatPaisa, 0n);
    assert.equal(c5.totalPaisa, 10000n);

    // Case 6: Fully authorized discount (100%)
    const c6 = calculateOrderPricing({
      currency: "NPR",
      policyVersion: PRICING_POLICY_VERSION,
      taxMode: "exclusive",
      vatBp: 1300,
      serviceChargeBp: 0,
      serviceChargeTaxable: true,
      roundingUnitPaisa: 1,
      discountPercent: 100,
      lines: [
        {
          menuItemId: "item-1",
          variantId: null,
          itemNameSnapshot: "Chiya",
          variantNameSnapshot: null,
          taxCategory: "taxable",
          quantity: 1,
          unitPricePaisa: 10000n,
          catalogVersion: 1n,
          modifiers: [],
        },
      ],
    });
    assert.equal(c6.subtotalPaisa, 10000n);
    assert.equal(c6.discountPaisa, 10000n);
    assert.equal(c6.vatPaisa, 0n);
    assert.equal(c6.totalPaisa, 0n);
  });

  it("extracts VAT in inclusive mode without double taxation and preserves line-sum invariant", () => {
    const inc = calculateOrderPricing({
      currency: "NPR",
      policyVersion: PRICING_POLICY_VERSION,
      taxMode: "inclusive",
      vatBp: 1300,
      serviceChargeBp: 0,
      serviceChargeTaxable: true,
      roundingUnitPaisa: 1,
      lines: [
        {
          menuItemId: "item-a",
          variantId: null,
          itemNameSnapshot: "Espresso",
          variantNameSnapshot: null,
          taxCategory: "taxable",
          quantity: 1,
          unitPricePaisa: 11300n,
          catalogVersion: 1n,
          modifiers: [],
        },
        {
          menuItemId: "item-b",
          variantId: null,
          itemNameSnapshot: "Exempt Bread",
          variantNameSnapshot: null,
          taxCategory: "exempt",
          quantity: 1,
          unitPricePaisa: 5000n,
          catalogVersion: 1n,
          modifiers: [],
        },
      ],
    });
    assert.equal(inc.subtotalPaisa, 16300n);
    assert.equal(inc.vatPaisa, 1300n);
    assert.equal(inc.taxableBasePaisa, 10000n);
    assert.equal(inc.totalPaisa, 16300n);

    const lineSum = inc.lines.reduce((s, l) => s + l.lineTotalPaisa, 0n);
    assert.equal(lineSum, inc.totalPaisa);
  });

  it("allocates remainders deterministically and guarantees exact sum", () => {
    const shares = allocateLargestRemainder(100n, [1n, 1n, 1n]);
    assert.deepEqual(shares, [34n, 33n, 33n]);
    assert.equal(
      shares.reduce((a, b) => a + b, 0n),
      100n,
    );
    assert.equal(applyBasisPoints(10000n, 1300), 1300n);
  });
});
