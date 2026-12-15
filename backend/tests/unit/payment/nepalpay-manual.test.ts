import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { MerchantContext } from "../../../src/modules/payment/domain/payment.types.js";
import { manualCardAdapter } from "../../../src/modules/payment/providers/card/manual-card.adapter.js";
import {
  assertValidEvidenceReviewTransition,
  validateManualPaymentEvidence,
} from "../../../src/modules/payment/providers/manual/manual-payment.policy.js";
import { nepalpayAdapter } from "../../../src/modules/payment/providers/nepalpay/nepalpay.adapter.js";

const BASE_CTX: MerchantContext = {
  tenantId: "11111111-1111-4111-8111-111111111111",
  outletId: "22222222-2222-4222-8222-222222222222",
  configId: null,
  configVersion: 1,
  provider: "nepalpay",
  environment: "sandbox",
  publicMetadata: {},
  secrets: {},
};

describe("BREZZA-PAY-PHASE-05: NEPALPAY Boundary & Manual Payment Evidence Policy", () => {
  it("NP-01/02: NEPALPAY fails closed with 503 BLOCKED_EXTERNAL until NCHL contract is obtained", async () => {
    assert.equal(nepalpayAdapter.provider, "nepalpay");
    assert.equal(nepalpayAdapter.capabilities.supportsDynamicQr, true);
    await assert.rejects(
      () =>
        nepalpayAdapter.initiate(
          {
            intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
            correlationToken: "tok-np-1",
            merchantRef: "NP-REF-01",
            amountPaisa: 50000n,
            currency: "NPR",
            orderNumber: "ORD-3001",
          },
          BASE_CTX,
        ),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 503,
    );
  });

  it("NP-07/08/09: rejects customer screenshots as sole evidence; validates merchant-side confirmation & dedup fingerprint", () => {
    assert.throws(
      () =>
        validateManualPaymentEvidence({
          tenantId: BASE_CTX.tenantId,
          method: "STATIC_QR",
          verificationSource: "CUSTOMER_SCREENSHOT",
          transactionReference: "QR-TXN-88412",
          amountPaisa: 45000n,
        }),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 422,
    );

    const valid1 = validateManualPaymentEvidence({
      tenantId: BASE_CTX.tenantId,
      method: "STATIC_QR",
      verificationSource: "MERCHANT_PORTAL",
      transactionReference: "  qr-txn-88412 ",
      amountPaisa: 45000n,
    });
    const valid2 = validateManualPaymentEvidence({
      tenantId: BASE_CTX.tenantId,
      method: "STATIC_QR",
      verificationSource: "MERCHANT_PORTAL",
      transactionReference: "QR-TXN-88412",
      amountPaisa: 45000n,
    });
    assert.equal(valid1.labelAsProviderVerified, false);
    assert.equal(valid1.deduplicationFingerprint, valid2.deduplicationFingerprint);

    // Different tenant produces a different scoped fingerprint (NP-18)
    const otherTenant = validateManualPaymentEvidence({
      tenantId: "99999999-9999-4999-8999-999999999999",
      method: "STATIC_QR",
      verificationSource: "MERCHANT_PORTAL",
      transactionReference: "QR-TXN-88412",
      amountPaisa: 45000n,
    });
    assert.notEqual(valid1.deduplicationFingerprint, otherTenant.deduplicationFingerprint);
  });

  it("NP-11/13: rejects wrong bank account and forbids PCI PAN/CVV/OTP storage; external card stays manual_recorded", async () => {
    assert.throws(
      () =>
        validateManualPaymentEvidence({
          tenantId: BASE_CTX.tenantId,
          method: "BANK_TRANSFER",
          verificationSource: "BANK_STATEMENT",
          transactionReference: "IPS-992211",
          amountPaisa: 120000n,
          receivingAccountId: "ACC-WRONG",
          expectedReceivingAccountId: "ACC-CAFE-MAIN",
        }),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 422,
    );

    // Rejects 16-digit PAN in notes
    assert.throws(
      () =>
        validateManualPaymentEvidence({
          tenantId: BASE_CTX.tenantId,
          method: "CARD_TERMINAL",
          verificationSource: "TERMINAL_RECORD",
          transactionReference: "RRN-554433",
          amountPaisa: 75000n,
          notes: "Card 4111 1111 1111 1111",
        }),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 422,
    );

    const cardInit = await manualCardAdapter.initiate(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        correlationToken: "tok-card-1",
        merchantRef: "RRN-554433",
        amountPaisa: 75000n,
        currency: "NPR",
        orderNumber: "ORD-3002",
      },
      { ...BASE_CTX, provider: "manual_card" },
    );
    assert.equal(cardInit.evidenceType, "manual_recorded");
  });

  it("Review state machine enforces transitions and never treats rejected evidence as failed payment", () => {
    const r1 = assertValidEvidenceReviewTransition("AWAITING_EVIDENCE", "EVIDENCE_SUBMITTED");
    assert.equal(r1.underlyingPaymentFailed, false);
    const r2 = assertValidEvidenceReviewTransition("EVIDENCE_SUBMITTED", "REJECTED");
    assert.equal(r2.underlyingPaymentFailed, false);
    assert.throws(
      () => assertValidEvidenceReviewTransition("APPROVED", "REJECTED"),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 409,
    );
  });
});
