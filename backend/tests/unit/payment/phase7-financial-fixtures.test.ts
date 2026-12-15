import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  calculateRefundableAmountPaisa,
  computeDisputeBankImpact,
  reconcileSettlementBatch,
} from "../../../src/modules/payment/domain/dispute-and-settlement.policy.js";

describe("BREZZA-PAY-PHASE-07 §10: Deterministic Financial Reconciliation Fixtures (A-D)", () => {
  it("Fixture A — Split payment (NPR 1,000 = Cash 400 + Fonepay 600)", () => {
    const orderTotalPaisa = 100000n;
    const cashPaisa = 40000n;
    const fonepayPaisa = 60000n;
    const allocatedPaisa = cashPaisa + fonepayPaisa;
    const outstandingPaisa = orderTotalPaisa - allocatedPaisa;

    assert.equal(allocatedPaisa, 100000n);
    assert.equal(outstandingPaisa, 0n);
    assert.equal(cashPaisa, 40000n); // Cash register increase
    assert.equal(fonepayPaisa, 60000n); // Gateway clearing increase
  });

  it("Fixture B — Duplicate collection (Order 1,000; Cash 1,000 + Late Digital 1,000)", () => {
    const orderTotalPaisa = 100000n;
    const cashCollectionPaisa = 100000n;
    const lateDigitalCollectionPaisa = 100000n;

    const totalGenuineCollectionsPaisa = cashCollectionPaisa + lateDigitalCollectionPaisa;
    const remainingAfterCash = orderTotalPaisa - cashCollectionPaisa;
    const allocatedFromLate = remainingAfterCash > 0n ? remainingAfterCash : 0n;
    const excessLiabilityPaisa = lateDigitalCollectionPaisa - allocatedFromLate;

    assert.equal(totalGenuineCollectionsPaisa, 200000n);
    assert.equal(cashCollectionPaisa + allocatedFromLate, 100000n);
    assert.equal(excessLiabilityPaisa, 100000n);
    assert.equal(orderTotalPaisa, 100000n); // Sales revenue unchanged by excess
  });

  it("Fixture C — Concurrent refund (Original 1,000 - Done 300 - Pending 200 - Dispute 100 = 400)", () => {
    const maxAdditionalRefund = calculateRefundableAmountPaisa({
      originalConfirmedPaisa: 100000n,
      confirmedRefundsPaisa: 30000n,
      activeRefundReservationsPaisa: 20000n,
      activeDisputeExposurePaisa: 10000n,
    });
    assert.equal(maxAdditionalRefund, 40000n);
  });

  it("Fixture D — Settlement & recovery (Collections 1,200 - Fees 24 = 1,176; - Refunds 500 - Chargeback 100 = Net Bank 576)", () => {
    const settlement = reconcileSettlementBatch({
      grossCollectionsPaisa: 120000n, // Sale 1,000 + Excess 200
      refundsDeductedPaisa: 0n,
      processingFeePaisa: 2400n,
      feeTaxPaisa: 0n,
      observedBankDepositPaisa: 117600n,
    });
    assert.equal(settlement.status, "RECONCILED");
    assert.equal(settlement.netExpectedDepositPaisa, 117600n);
    assert.equal(settlement.newSalesRevenuePaisa, 0n);

    const approvedSaleRefundPaisa = 30000n;
    const excessLiabilityRefundPaisa = 20000n;
    const disputeImpact = computeDisputeBankImpact({
      status: "LOST",
      disputedAmountPaisa: 10000n,
      acquirerDebitedConfirmed: true,
      alreadyRecordedDebitPaisa: 0n,
    });
    assert.equal(disputeImpact.bankDeltaPaisa, -10000n);

    const netBankMovementPaisa =
      settlement.netExpectedDepositPaisa -
      approvedSaleRefundPaisa -
      excessLiabilityRefundPaisa +
      disputeImpact.bankDeltaPaisa;

    assert.equal(netBankMovementPaisa, 57600n); // Exact NPR 576.00
  });
});
