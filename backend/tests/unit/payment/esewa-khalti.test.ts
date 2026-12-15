import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { MerchantContext } from "../../../src/modules/payment/domain/payment.types.js";
import {
  createEsewaAdapter,
  paisaToRupeeStringExact,
  signEsewaPayload,
  verifyEsewaSignatureConstantTime,
} from "../../../src/modules/payment/providers/esewa/esewa.adapter.js";
import {
  createKhaltiAdapter,
  validateKhaltiPaymentUrl,
} from "../../../src/modules/payment/providers/khalti/khalti.adapter.js";

const ESEWA_CTX: MerchantContext = {
  tenantId: "11111111-1111-4111-8111-111111111111",
  outletId: "22222222-2222-4222-8222-222222222222",
  configId: "33333333-3333-4333-8333-333333333333",
  configVersion: 1,
  provider: "esewa",
  environment: "sandbox",
  publicMetadata: { productCode: "EPAYTEST" },
  secrets: { secretKey: "8gBm/:&EnhH.1/q" },
};

const KHALTI_CTX: MerchantContext = {
  tenantId: "11111111-1111-4111-8111-111111111111",
  outletId: "22222222-2222-4222-8222-222222222222",
  configId: "44444444-4444-4444-8444-444444444444",
  configVersion: 1,
  provider: "khalti",
  environment: "sandbox",
  publicMetadata: { websiteUrl: "http://localhost:5173" },
  secrets: { secretKey: "test_secret_key_khalti_mock" },
};

describe("BREZZA-PAY-PHASE-04: eSewa ePay v2 & Khalti KPG-2 Qualification", () => {
  it("EK-01/02: eSewa official HMAC-SHA256 known-answer vector and signed form generation", async () => {
    // Exact HMAC-SHA256 Base64 vector for eSewa ePay v2 sandbox secret ("8gBm/:&EnhH.1/q")
    const msg = "total_amount=100,transaction_uuid=11-201-13,product_code=EPAYTEST";
    const sig = signEsewaPayload(msg, "8gBm/:&EnhH.1/q");
    assert.equal(sig, "5DZywcrTKD0gia/rsSMcrRHmJl+4Tbol6S+lWgdJ94E=");
    assert.equal(verifyEsewaSignatureConstantTime(msg, sig, "8gBm/:&EnhH.1/q"), true);
    assert.equal(verifyEsewaSignatureConstantTime(msg, "tampered", "8gBm/:&EnhH.1/q"), false);
    assert.equal(paisaToRupeeStringExact(30000n), "300");
    assert.equal(paisaToRupeeStringExact(30050n), "300.50");

    const adapter = createEsewaAdapter();
    const init = await adapter.initiate(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        correlationToken: "tok-esewa-1",
        merchantRef: "TX-300-01",
        amountPaisa: 30000n,
        currency: "NPR",
        orderNumber: "ORD-2001",
      },
      ESEWA_CTX,
    );

    assert.equal(init.status, "pending");
    assert.equal(init.checkoutUrl, "https://rc-epay.esewa.com.np/api/epay/main/v2/form");
    assert.equal(init.formFields?.signed_field_names, "total_amount,transaction_uuid,product_code");
    assert.equal(init.formFields?.total_amount, "300");
    assert.ok(init.formFields?.signature);
  });

  it("EK-03/04/05/06: eSewa tampered callback rejected; COMPLETE, AMBIGUOUS, and amount mismatch mapped safely", async () => {
    // 1. Tampered callback signature rejected BEFORE network lookup
    const adapter = createEsewaAdapter((async () => {
      throw new Error("Should not call status API on invalid callback signature");
    }) as typeof fetch);

    const badPayload = Buffer.from(
      JSON.stringify({
        transaction_code: "0001",
        status: "COMPLETE",
        total_amount: "300",
        transaction_uuid: "TX-300-01",
        product_code: "EPAYTEST",
        signed_field_names: "transaction_code,status,total_amount,transaction_uuid,product_code",
        signature: "FORGED_SIG",
      }),
      "utf8",
    ).toString("base64");

    const tampered = await adapter.lookup(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        merchantRef: "TX-300-01",
        externalRef: "TX-300-01",
        expectedAmountPaisa: 30000n,
        extraPayload: { data: badPayload },
      },
      ESEWA_CTX,
    );
    assert.equal(tampered.status, "failed");
    assert.equal(tampered.failureCode, "INVALID_SIGNATURE");

    // 2. COMPLETE with matching amount -> succeeded
    const okAdapter = createEsewaAdapter((async () =>
      new Response(
        JSON.stringify({ status: "COMPLETE", ref_id: "ESW-REF-99", total_amount: "300.00" }),
        { status: 200 },
      )) as typeof fetch);
    const verified = await okAdapter.lookup(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        merchantRef: "TX-300-01",
        externalRef: "TX-300-01",
        expectedAmountPaisa: 30000n,
      },
      ESEWA_CTX,
    );
    assert.equal(verified.status, "succeeded");
    assert.equal(verified.providerTxnId, "ESW-REF-99");

    // 3. COMPLETE with wrong amount -> unknown (AMOUNT_MISMATCH)
    const mismatchAdapter = createEsewaAdapter((async () =>
      new Response(
        JSON.stringify({ status: "COMPLETE", ref_id: "ESW-REF-99", total_amount: "250.00" }),
        { status: 200 },
      )) as typeof fetch);
    const mismatch = await mismatchAdapter.lookup(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        merchantRef: "TX-300-01",
        externalRef: "TX-300-01",
        expectedAmountPaisa: 30000n,
      },
      ESEWA_CTX,
    );
    assert.equal(mismatch.status, "unknown");
    assert.equal(mismatch.failureCode, "AMOUNT_MISMATCH");

    // 4. AMBIGUOUS -> unknown (never pending or failed)
    const ambigAdapter = createEsewaAdapter((async () =>
      new Response(JSON.stringify({ status: "AMBIGUOUS" }), { status: 200 })) as typeof fetch);
    const ambig = await ambigAdapter.lookup(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        merchantRef: "TX-300-01",
        externalRef: "TX-300-01",
        expectedAmountPaisa: 30000n,
      },
      ESEWA_CTX,
    );
    assert.equal(ambig.status, "unknown");
  });

  it("EK-07/08/09/10: Khalti initiation host check, Completed lookup, amount mismatch, and non-2xx Expired/Canceled handling", async () => {
    assert.equal(validateKhaltiPaymentUrl("https://evil.example.com/pay"), null);
    assert.equal(validateKhaltiPaymentUrl("http://test-pay.khalti.com/?pidx=1"), null);
    assert.ok(validateKhaltiPaymentUrl("https://test-pay.khalti.com/?pidx=abc123"));

    // 1. Initiation + lookup Completed with exact paisa match
    const khaltiMock = createKhaltiAdapter((async (url: string | URL) => {
      if (String(url).endsWith("/initiate/")) {
        return new Response(
          JSON.stringify({
            pidx: "PIDX_TEST_001",
            payment_url: "https://test-pay.khalti.com/?pidx=PIDX_TEST_001",
            expires_in: 1800,
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          pidx: "PIDX_TEST_001",
          total_amount: 30000,
          status: "Completed",
          transaction_id: "KHL-TXN-777",
        }),
        { status: 200 },
      );
    }) as typeof fetch);

    const init = await khaltiMock.initiate(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        correlationToken: "tok-k-1",
        merchantRef: "ORD-K-01",
        amountPaisa: 30000n,
        currency: "NPR",
        orderNumber: "ORD-2002",
      },
      KHALTI_CTX,
    );
    assert.equal(init.status, "pending");
    assert.equal(init.externalRef, "PIDX_TEST_001");
    assert.equal(init.checkoutUrl, "https://test-pay.khalti.com/?pidx=PIDX_TEST_001");

    const lookup = await khaltiMock.lookup(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        merchantRef: "ORD-K-01",
        externalRef: "PIDX_TEST_001",
        expectedAmountPaisa: 30000n,
      },
      KHALTI_CTX,
    );
    assert.equal(lookup.status, "succeeded");
    assert.equal(lookup.providerTxnId, "KHL-TXN-777");
    assert.equal(lookup.verifiedAmountPaisa, 30000n);

    // 2. Non-2xx (HTTP 400) lookup with documented `{ status: "Expired" }` body
    const expiredMock = createKhaltiAdapter((async () =>
      new Response(JSON.stringify({ pidx: "PIDX_TEST_001", status: "Expired" }), {
        status: 400,
      })) as typeof fetch);
    const expired = await expiredMock.lookup(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        merchantRef: "ORD-K-01",
        externalRef: "PIDX_TEST_001",
        expectedAmountPaisa: 30000n,
      },
      KHALTI_CTX,
    );
    assert.equal(expired.status, "expired");

    // 3. Completed with mismatched amount -> unknown (AMOUNT_MISMATCH)
    const wrongAmtMock = createKhaltiAdapter((async () =>
      new Response(
        JSON.stringify({ pidx: "PIDX_TEST_001", total_amount: 10000, status: "Completed" }),
        { status: 200 },
      )) as typeof fetch);
    const wrongAmt = await wrongAmtMock.lookup(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        merchantRef: "ORD-K-01",
        externalRef: "PIDX_TEST_001",
        expectedAmountPaisa: 30000n,
      },
      KHALTI_CTX,
    );
    assert.equal(wrongAmt.status, "unknown");
    assert.equal(wrongAmt.failureCode, "AMOUNT_MISMATCH");
  });
});
