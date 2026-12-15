import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertValidDisputeTransition,
  calculateRefundableAmountPaisa,
  computeDisputeBankImpact,
  computeStatementLineFingerprint,
  evaluateBankMatch,
  reconcileSettlementBatch,
} from "../../../src/modules/payment/domain/dispute-and-settlement.policy.js";

describe("BREZZA-PAY-PHASE-06: Refunds, Disputes, Settlement & Bank Reconciliation", () => {
  it("RF-01/02/03/16: refundable balance subtracts confirmed refunds, active reservations, and dispute exposure", () => {
    const avail = calculateRefundableAmountPaisa({
      originalConfirmedPaisa: 100000n,
      confirmedRefundsPaisa: 20000n,
      activeRefundReservationsPaisa: 15000n,
      activeDisputeExposurePaisa: 40000n,
    });
    assert.equal(avail, 25000n);

    // Never negative when exposure exceeds balance
    const zero = calculateRefundableAmountPaisa({
      originalConfirmedPaisa: 100000n,
      confirmedRefundsPaisa: 60000n,
      activeRefundReservationsPaisa: 0n,
      activeDisputeExposurePaisa: 60000n,
    });
    assert.equal(zero, 0n);
  });

  it("RF-12/13/14/15: chargeback notification does not debit bank; WON recovers; LOST never double-debits", () => {
    assertValidDisputeTransition("OPEN", "UNDER_REVIEW");
    assertValidDisputeTransition("UNDER_REVIEW", "LOST");
    assert.throws(
      () => assertValidDisputeTransition("CLOSED", "OPEN"),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 409,
    );

    // RF-12: Notification without confirmed bank debit -> 0 bank delta
    const notifOnly = computeDisputeBankImpact({
      status: "OPEN",
      disputedAmountPaisa: 50000n,
      acquirerDebitedConfirmed: false,
      alreadyRecordedDebitPaisa: 0n,
    });
    assert.equal(notifOnly.bankDeltaPaisa, 0n);

    // RF-13: Acquirer debit confirmed -> -50000
    const debited = computeDisputeBankImpact({
      status: "UNDER_REVIEW",
      disputedAmountPaisa: 50000n,
      acquirerDebitedConfirmed: true,
      alreadyRecordedDebitPaisa: 0n,
    });
    assert.equal(debited.bankDeltaPaisa, -50000n);

    // RF-15: LOST dispute after debit was already recorded -> 0 additional bank debit!
    const lostAfterDebit = computeDisputeBankImpact({
      status: "LOST",
      disputedAmountPaisa: 50000n,
      acquirerDebitedConfirmed: true,
      alreadyRecordedDebitPaisa: 50000n,
    });
    assert.equal(lostAfterDebit.bankDeltaPaisa, 0n);
    assert.equal(lostAfterDebit.chargebackLossPaisa, 50000n);

    // RF-14: WON dispute recovers previously debited 50000
    const won = computeDisputeBankImpact({
      status: "WON",
      disputedAmountPaisa: 50000n,
      acquirerDebitedConfirmed: true,
      alreadyRecordedDebitPaisa: 50000n,
    });
    assert.equal(won.bankDeltaPaisa, 50000n);
    assert.equal(won.recoveryCreditPaisa, 50000n);
  });

  it("RF-17/18: reconciles gross collection, processing fee, net bank deposit, and partial settlement variance", () => {
    const matched = reconcileSettlementBatch({
      grossCollectionsPaisa: 100000n,
      refundsDeductedPaisa: 0n,
      processingFeePaisa: 2000n,
      feeTaxPaisa: 0n,
      observedBankDepositPaisa: 98000n,
    });
    assert.equal(matched.netExpectedDepositPaisa, 98000n);
    assert.equal(matched.variancePaisa, 0n);
    assert.equal(matched.status, "RECONCILED");
    assert.equal(matched.newSalesRevenuePaisa, 0n);

    const partial = reconcileSettlementBatch({
      grossCollectionsPaisa: 100000n,
      refundsDeductedPaisa: 0n,
      processingFeePaisa: 2000n,
      feeTaxPaisa: 0n,
      observedBankDepositPaisa: 50000n,
    });
    assert.equal(partial.status, "DISCREPANCY");
    assert.equal(partial.variancePaisa, -48000n);
  });

  it("RF-19/20: deduplicates bank statement imports and rejects account/amount/missing-ref mismatches", () => {
    const fp1 = computeStatementLineFingerprint({
      tenantId: "t1",
      bankAccountId: "acc-1",
      currency: "NPR",
      bankReference: "STL-2026-001",
      amountPaisa: 98000n,
      valueDate: "2026-12-14",
    });
    const fp2 = computeStatementLineFingerprint({
      tenantId: "t1",
      bankAccountId: "acc-1",
      currency: "npr",
      bankReference: " stl-2026-001 ",
      amountPaisa: 98000n,
      valueDate: "2026-12-14",
    });
    assert.equal(fp1, fp2);

    assert.equal(
      evaluateBankMatch({
        expectedBankAccountId: "acc-1",
        observedBankAccountId: "acc-2",
        expectedCurrency: "NPR",
        observedCurrency: "NPR",
        expectedAmountPaisa: 98000n,
        observedAmountPaisa: 98000n,
        settlementReference: "STL-1",
        bankReference: "STL-1",
      }).reason,
      "BANK_ACCOUNT_MISMATCH",
    );

    assert.equal(
      evaluateBankMatch({
        expectedBankAccountId: "acc-1",
        observedBankAccountId: "acc-1",
        expectedCurrency: "NPR",
        observedCurrency: "NPR",
        expectedAmountPaisa: 98000n,
        observedAmountPaisa: 98000n,
        settlementReference: "",
        bankReference: "",
      }).reason,
      "INSUFFICIENT_MATCH_IDENTITY",
    );

    assert.equal(
      evaluateBankMatch({
        expectedBankAccountId: "acc-1",
        observedBankAccountId: "acc-1",
        expectedCurrency: "NPR",
        observedCurrency: "NPR",
        expectedAmountPaisa: 98000n,
        observedAmountPaisa: 98000n,
        settlementReference: "STL-1",
        bankReference: "STL-1",
      }).matched,
      true,
    );
  });
});
