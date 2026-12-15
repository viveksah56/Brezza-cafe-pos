import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  adToBs,
  bsToAd,
  formatBigIntPaisaToNpr,
  getKathmanduDayBounds,
  getNepalFiscalYear,
} from "../../src/modules/localization/nepal-calendar.service.js";
import { evaluateResourceDisposition } from "../../src/modules/platform-admin/lifecycle/resource-dependency.guard.js";
import { allocateLargestRemainder } from "../../src/modules/pricing/domain/money.js";
import {
  calculateOrderPricing,
  PRICING_POLICY_VERSION,
} from "../../src/modules/pricing/domain/pricing-engine.js";

describe("BREZZA-EDGE-CASE-FINAL-001: Operational, Date/Fiscal, Dependency & Property-Based Invariants", () => {
  it("distinguishes calendar date from operational business date past midnight with half-open bounds", () => {
    // 2026-07-17 01:30:00 +05:45 with 4:00 AM overnight cutoff -> belongs to 2026-07-16
    const afterMidnight = new Date("2026-07-17T01:30:00.000+05:45");
    const overnight = getKathmanduDayBounds(afterMidnight, 4);
    assert.equal(overnight.businessDateAd, "2026-07-16");
    assert.equal(overnight.cutoffHour, 4);
    assert.ok(afterMidnight >= overnight.startUtc && afterMidnight < overnight.endUtc);

    // Exactly at 04:00:00 +05:45 -> rolls over into 2026-07-17 (half-open: zero double counting)
    const exactCutoff = new Date("2026-07-17T04:00:00.000+05:45");
    const nextDay = getKathmanduDayBounds(exactCutoff, 4);
    assert.equal(nextDay.businessDateAd, "2026-07-17");
    assert.equal(overnight.endUtc.getTime(), nextDay.startUtc.getTime());
  });

  it("verifies Nepal Shrawan 1 fiscal-year rollover, leap-year AD<->BS round-trip, and BigInt NPR formatting", () => {
    const ashadhEndAd = bsToAd(2083, 3, 31);
    const shrawanStartAd = bsToAd(2083, 4, 1);
    assert.equal(getNepalFiscalYear(ashadhEndAd), "2082/83");
    assert.equal(getNepalFiscalYear(shrawanStartAd), "2083/84");

    // Leap-year dates round-trip cleanly
    for (const leapDate of ["2024-02-29", "2028-02-29"]) {
      const bs = adToBs(leapDate);
      assert.equal(bsToAd(bs.year, bs.month, bs.day), leapDate);
    }

    // Precision preserved beyond JS Number.MAX_SAFE_INTEGER
    const huge = 9_007_199_254_740_995n;
    assert.equal(formatBigIntPaisaToNpr(huge), "NPR 9,00,71,99,25,47,409.95");
  });

  it("enforces resource-dependency blocking and archival over destructive hard-delete", () => {
    // Table with open order -> BLOCKED
    const tableBlocked = evaluateResourceDisposition({
      resourceType: "TABLE",
      historicalReferenceCount: 15,
      unresolvedObligationCount: 1,
      unresolvedObligationSummary: "Table has 1 open order.",
    });
    assert.equal(tableBlocked.recommendedAction, "BLOCKED");
    assert.equal(tableBlocked.allowHardDelete, false);
    assert.equal(tableBlocked.allowArchiveOrDeactivate, false);

    // Product with historical order items -> ARCHIVE_OR_DEACTIVATE
    const productArchive = evaluateResourceDisposition({
      resourceType: "MENU_ITEM",
      historicalReferenceCount: 420,
      unresolvedObligationCount: 0,
    });
    assert.equal(productArchive.recommendedAction, "ARCHIVE_OR_DEACTIVATE");
    assert.equal(productArchive.allowHardDelete, false);
    assert.equal(productArchive.allowArchiveOrDeactivate, true);

    // Customer / Staff / Outlet -> always prefer soft archival even with 0 refs
    const customerPolicy = evaluateResourceDisposition({
      resourceType: "CUSTOMER",
      historicalReferenceCount: 0,
      unresolvedObligationCount: 0,
    });
    assert.equal(customerPolicy.allowHardDelete, false);
    assert.equal(customerPolicy.recommendedAction, "ARCHIVE_OR_DEACTIVATE");
  });

  it("property-based financial invariants across 200 deterministic pricing & split-allocation cases", () => {
    let seed = 20261215;
    const nextRand = (max: number) => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed % max;
    };

    for (let i = 0; i < 200; i++) {
      const qty = 1 + nextRand(9);
      const unitPaisa = BigInt(nextRand(250_000)); // 0 to NPR 2,500.00 (includes zero-value edge case)
      const isInclusive = i % 2 === 0;
      const vatBp = i % 5 === 0 ? 0 : 1300;
      const scBp = i % 3 === 0 ? 1000 : 0;
      const lineGross = unitPaisa * BigInt(qty);
      const rawDiscount = BigInt(nextRand(50_000));
      const boundedDiscount = rawDiscount > lineGross ? lineGross : rawDiscount;

      const result = calculateOrderPricing({
        currency: "NPR",
        policyVersion: PRICING_POLICY_VERSION,
        taxMode: isInclusive ? "inclusive" : "exclusive",
        vatBp,
        serviceChargeBp: scBp,
        serviceChargeTaxable: true,
        roundingUnitPaisa: 1,
        ...(boundedDiscount > 0n ? { discountPaisa: boundedDiscount } : {}),
        lines: [
          {
            menuItemId: `item-${i}`,
            variantId: null,
            itemNameSnapshot: `Item ${i}`,
            variantNameSnapshot: null,
            taxCategory: vatBp > 0 ? "taxable" : "exempt",
            quantity: qty,
            unitPricePaisa: unitPaisa,
            catalogVersion: 1n,
            modifiers: [],
          },
        ],
      });

      // Invariant 1: Never negative payable
      assert.ok(result.totalPaisa >= 0n, `totalPaisa negative at case ${i}`);

      // Invariant 2: Exact integer-paisa accounting conservation
      if (!isInclusive) {
        assert.equal(
          result.subtotalPaisa -
            result.discountPaisa +
            result.serviceChargePaisa +
            result.vatPaisa,
          result.totalPaisa,
          `exclusive conservation failed at case ${i}`,
        );
      } else {
        assert.equal(
          result.subtotalPaisa - result.discountPaisa + result.serviceChargePaisa,
          result.totalPaisa,
          `inclusive conservation failed at case ${i}`,
        );
      }

      // Invariant 3: Split-bill remainder allocation always sums to exact totalPaisa
      const weights = [BigInt(1 + nextRand(5)), BigInt(1 + nextRand(5)), BigInt(1 + nextRand(5))];
      const shares = allocateLargestRemainder(result.totalPaisa, weights);
      const shareSum = shares.reduce((acc, s) => acc + s, 0n);
      assert.equal(shareSum, result.totalPaisa, `allocation conservation failed at case ${i}`);
    }
  });
});
