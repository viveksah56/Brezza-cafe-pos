import assert from "node:assert/strict";
import crypto from "node:crypto";
import { describe, it } from "node:test";
import type { MerchantContext } from "../../../src/modules/payment/domain/payment.types.js";
import { cashAdapter } from "../../../src/modules/payment/providers/cash/cash.adapter.js";
import {
  createFonepayAdapter,
  fonepayAdapter,
} from "../../../src/modules/payment/providers/fonepay/fonepay.adapter.js";
import {
  mapFonepayStatusResponse,
  validateFonepayWebSocketUrl,
} from "../../../src/modules/payment/providers/fonepay/fonepay.mapper.js";
import {
  generateFonepayPrn,
  paisaToFonepayAmount,
  signFonepayQrRequest,
  signFonepayStatusRequest,
  verifyFonepayHmac,
} from "../../../src/modules/payment/providers/fonepay/fonepay.signature.js";

const MOCK_MERCHANT: MerchantContext = {
  tenantId: "11111111-1111-4111-8111-111111111111",
  outletId: "22222222-2222-4222-8222-222222222222",
  configId: "33333333-3333-4333-8333-333333333333",
  configVersion: 1,
  provider: "fonepay",
  environment: "sandbox",
  publicMetadata: { merchantCode: "MERCH_TEST_01" },
  secrets: {
    username: "uat_user",
    password: "uat_password",
    secretKey: "uat_hmac_secret_key",
  },
};

describe("BREZZA-PAY-PHASE-03: Cash & Fonepay Dynamic QR Qualification", () => {
  it("FP-02/03/04: verifies HMAC-SHA512 vector, exact paisa->NPR conversion, and PRN rules", () => {
    assert.equal(paisaToFonepayAmount(100000n), "1000.00");
    assert.equal(paisaToFonepayAmount(12550n), "125.50");
    assert.equal(paisaToFonepayAmount(5n), "0.05");
    assert.throws(() => paisaToFonepayAmount(0n));

    const prn1 = generateFonepayPrn("9f2a900a-141a-4df9-a95a-f5ba9293a67a");
    const prn2 = generateFonepayPrn("7f7cb3a7-9d1b-41df-baa2-a7c94196e9a5");
    assert.notEqual(prn1, prn2);
    assert.ok(prn1.length <= 25 && /^[A-Z0-9]+$/.test(prn1));

    const sig = signFonepayQrRequest({
      amount: "600.00",
      prn: prn1,
      merchantCode: "MERCH_TEST_01",
      remarks1: "ORD-1001",
      remarks2: "BrezzaPOS",
      secretKey: "uat_hmac_secret_key",
    });
    const expected = crypto
      .createHmac("sha512", "uat_hmac_secret_key")
      .update(`600.00,${prn1},MERCH_TEST_01,ORD-1001,BrezzaPOS`, "utf8")
      .digest("hex");
    assert.equal(verifyFonepayHmac(expected, sig), true);
    assert.equal(verifyFonepayHmac(expected, "0".repeat(128)), false);

    const statusSig = signFonepayStatusRequest({
      prn: prn1,
      merchantCode: "MERCH_TEST_01",
      secretKey: "uat_hmac_secret_key",
    });
    assert.equal(statusSig.length, 128);
  });

  it("FP-05/07: mock Dynamic QR generation and authoritative status verification succeed", async () => {
    const intentId = "9f2a900a-141a-4df9-a95a-f5ba9293a67a";
    const expectedPrn = generateFonepayPrn(intentId);

    const mockFetch = (async (url: string | URL) => {
      const urlStr = String(url);
      if (urlStr.includes("thirdPartyDynamicQrDownload")) {
        return new Response(
          JSON.stringify({
            qrMessage: "00020101021226380014NP.COM.FONEPAY...",
            thirdpartyQrWebSocketUrl: "wss://dev-ws.fonepay.com/convergent-webSocket-web/merchantEndPoint/token123",
            success: true,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({
          prn: expectedPrn,
          merchantCode: "MERCH_TEST_01",
          paymentStatus: "success",
          traceId: "FP-TRACE-998877",
          amount: "600.00",
          currency: "NPR",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as typeof fetch;

    const adapter = createFonepayAdapter(mockFetch);
    const initRes = await adapter.initiate(
      {
        intentId,
        orderNumber: "ORD-1001",
        merchantRef: "REF-1001",
        amountPaisa: 60000n,
        currency: "NPR",
        correlationToken: "tok-1",
      },
      MOCK_MERCHANT,
    );

    assert.equal(initRes.status, "pending");
    assert.equal(initRes.externalRef, expectedPrn);
    assert.ok(initRes.qrPayload?.startsWith("000201"));
    assert.ok(String(initRes.safeMetadata?.websocketUrl ?? "").startsWith("wss://dev-ws.fonepay.com/"));

    const lookupRes = await adapter.lookup(
      {
        intentId,
        merchantRef: "REF-1001",
        externalRef: expectedPrn,
        expectedAmountPaisa: 60000n,
      },
      MOCK_MERCHANT,
    );
    assert.equal(lookupRes.status, "succeeded");
    assert.equal(lookupRes.providerTxnId, "FP-TRACE-998877");
    assert.equal(lookupRes.verifiedAmountPaisa, 60000n);
  });

  it("FP-08/09: missing amount evidence routes to unknown (never false success); wrong merchant/PRN fails", () => {
    const missingAmount = mapFonepayStatusResponse(
      { prn: "BRZ123", merchantCode: "MERCH_TEST_01", paymentStatus: "success", traceId: "T1" },
      { prn: "BRZ123", merchantCode: "MERCH_TEST_01", expectedAmountPaisa: 60000n },
    );
    assert.equal(missingAmount.status, "unknown");

    const wrongMerchant = mapFonepayStatusResponse(
      { prn: "BRZ123", merchantCode: "EVIL_MERCHANT", paymentStatus: "success", amount: "600.00" },
      { prn: "BRZ123", merchantCode: "MERCH_TEST_01", expectedAmountPaisa: 60000n },
    );
    assert.equal(wrongMerchant.status, "failed");

    const wrongPrn = mapFonepayStatusResponse(
      { prn: "OTHER_PRN", merchantCode: "MERCH_TEST_01", paymentStatus: "success", amount: "600.00" },
      { prn: "BRZ123", merchantCode: "MERCH_TEST_01", expectedAmountPaisa: 60000n },
    );
    assert.equal(wrongPrn.status, "failed");

    // WebSocket URL allowlist rejects arbitrary/insecure hosts
    assert.equal(validateFonepayWebSocketUrl("ws://dev-ws.fonepay.com/test"), null);
    assert.equal(validateFonepayWebSocketUrl("wss://evil.example.com/ws"), null);
    assert.ok(validateFonepayWebSocketUrl("wss://ws.fonepay.com/live"));
  });

  it("FP-01/14/18: Fonepay fails closed without credentials while Cash adapter stays fully operational", async () => {
    await assert.rejects(
      () =>
        fonepayAdapter.initiate(
          {
            intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
            orderNumber: "ORD-1002",
            merchantRef: "REF-1002",
            amountPaisa: 100000n,
            currency: "NPR",
            correlationToken: "tok-2",
          },
          { ...MOCK_MERCHANT, publicMetadata: {}, secrets: {} },
        ),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 503,
    );

    const cashInit = await cashAdapter.initiate(
      {
        intentId: "9f2a900a-141a-4df9-a95a-f5ba9293a67a",
        orderNumber: "ORD-1002",
        merchantRef: "REF-1002",
        amountPaisa: 100000n,
        currency: "NPR",
        correlationToken: "tok-2",
      },
      { ...MOCK_MERCHANT, provider: "cash", secrets: {} },
    );
    assert.equal(cashInit.status, "succeeded");
    assert.equal(cashInit.evidenceType, "cash_drawer");

    const cashRefund = await cashAdapter.refund!(
      {
        refundId: "55555555-5555-4555-8555-555555555555",
        paymentId: "66666666-6666-4666-8666-666666666666",
        providerTxnId: cashInit.providerTxnId ?? null,
        amountPaisa: 50000n,
        reason: "Partial cash refund",
      },
      { ...MOCK_MERCHANT, provider: "cash", secrets: {} },
    );
    assert.equal(cashRefund.status, "succeeded");
  });
});
