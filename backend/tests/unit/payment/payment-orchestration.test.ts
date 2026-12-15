import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  decryptMerchantSecrets,
  encryptMerchantSecrets,
  maskSecretIdentifier,
} from "../../../src/lib/crypto/merchant-secrets.js";
import {
  merchantScopeKey,
  PaymentCircuitBreaker,
  providerScopeKey,
} from "../../../src/modules/payment/domain/circuit-breaker.js";
import { evaluateFallbackSafety } from "../../../src/modules/payment/domain/fallback-policy.js";
import {
  ALLOWLISTED_PROVIDER_URLS,
  getGatewayAdapter,
} from "../../../src/modules/payment/domain/gateway-registry.js";
import {
  assertValidIntentTransition,
  assertValidRefundTransition,
} from "../../../src/modules/payment/domain/payment-state-machine.js";
import { classifyPaymentOutcome } from "../../../src/modules/payment/resilience/failure-classifier.js";
import {
  calculateNextRetryDelayMs,
  shouldRetryVerification,
  VERIFICATION_RETRY_POLICY,
} from "../../../src/modules/payment/resilience/retry-policy.js";

describe("BREZZA-PAYMENT-001: Orchestration, Fallback, Circuit Breaker & Secret Isolation", () => {
  it("PAY-WF-15/16/22/23: enforces safe vs unsafe fallback rules", () => {
    // Safe pre-send / confirmed terminal failures
    const preSend = evaluateFallbackSafety({
      intentStatus: "failed",
      failureCategory: "CIRCUIT_OPEN_PRE_SEND",
    });
    assert.equal(preSend.safeToOfferAlternative, true);
    assert.equal(preSend.blockReplacementCollection, false);

    // Unsafe: initiation timeout -> UNKNOWN must block replacement collection
    const unknownTimeout = evaluateFallbackSafety({
      intentStatus: "unknown",
      failureCategory: "INITIATION_TIMEOUT",
    });
    assert.equal(unknownTimeout.safeToOfferAlternative, false);
    assert.equal(unknownTimeout.blockReplacementCollection, true);
    assert.equal(unknownTimeout.requiresAuthoritativeVerification, true);
    assert.equal(unknownTimeout.escalationRequired, true);

    // Unsafe: local QR expiry without authoritative confirmation
    const localExpiry = evaluateFallbackSafety({
      intentStatus: "pending",
      failureCategory: "LOCAL_QR_EXPIRY_UNCONFIRMED",
    });
    assert.equal(localExpiry.safeToOfferAlternative, false);
    assert.equal(localExpiry.blockReplacementCollection, true);

    // Unsafe: already succeeded
    const alreadyPaid = evaluateFallbackSafety({
      intentStatus: "succeeded",
      failureCategory: "PROVIDER_CONFIRMED_FAILED",
    });
    assert.equal(alreadyPaid.safeToOfferAlternative, false);
    assert.equal(alreadyPaid.blockReplacementCollection, true);
  });

  it("PAY-WF-37: prevents out-of-order notifications from overwriting terminal succeeded state", () => {
    assert.throws(
      () => assertValidIntentTransition("succeeded", "pending"),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 409,
    );
    assert.throws(
      () => assertValidIntentTransition("succeeded", "failed"),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 409,
    );
    assert.throws(
      () => assertValidRefundTransition("succeeded", "failed"),
      (err: unknown) => (err as { statusCode?: number }).statusCode === 409,
    );
    // Valid recovery path: unknown -> succeeded
    assert.doesNotThrow(() => assertValidIntentTransition("unknown", "succeeded"));
    assert.doesNotThrow(() => assertValidRefundTransition("unknown", "succeeded"));
  });

  it("Circuit breaker isolates merchant vs provider outages and recovers via HALF_OPEN", () => {
    const cb = new PaymentCircuitBreaker({ failureThreshold: 3, cooldownMs: 1000 });
    const provKey = providerScopeKey("fonepay", "sandbox");
    const merchKey = merchantScopeKey("cfg-tenant-1");

    assert.equal(cb.canAttempt(provKey, 0), true);
    cb.recordFailure(merchKey, "INVALID_CREDENTIALS", 10);
    cb.recordFailure(merchKey, "INVALID_CREDENTIALS", 20);
    cb.recordFailure(merchKey, "INVALID_CREDENTIALS", 30);

    // Merchant circuit is OPEN, but provider-wide circuit remains CLOSED
    assert.equal(cb.getState(merchKey, 40), "OPEN");
    assert.equal(cb.canAttempt(merchKey, 40), false);
    assert.equal(cb.getState(provKey, 40), "CLOSED");
    assert.equal(cb.canAttempt(provKey, 40), true);

    // After cooldown, transitions to HALF_OPEN then CLOSED on success
    assert.equal(cb.getState(merchKey, 1050), "HALF_OPEN");
    assert.equal(cb.canAttempt(merchKey, 1050), true);
    cb.recordSuccess(merchKey);
    assert.equal(cb.getState(merchKey, 1060), "CLOSED");
  });

  it("PAY-WF-14/40: enforces AES-256-GCM AAD tenant/provider isolation on merchant credentials", () => {
    const aadA = {
      tenantId: "11111111-1111-4111-8111-111111111111",
      configId: "22222222-2222-4222-8222-222222222222",
      provider: "khalti",
      environment: "sandbox",
      secretVersion: 1,
    };
    const ciphertext = encryptMerchantSecrets({ secretKey: "live_secret_do_not_leak" }, aadA);
    assert.ok(!ciphertext.includes("live_secret_do_not_leak"));

    // Valid AAD decrypts cleanly
    const plain = decryptMerchantSecrets(ciphertext, aadA);
    assert.equal(plain.secretKey, "live_secret_do_not_leak");

    // Cross-tenant AAD decryption MUST fail authentication tag check
    assert.throws(() =>
      decryptMerchantSecrets(ciphertext, {
        ...aadA,
        tenantId: "99999999-9999-4999-8999-999999999999",
      }),
    );

    // Cross-environment AAD decryption MUST fail
    assert.throws(() =>
      decryptMerchantSecrets(ciphertext, {
        ...aadA,
        environment: "live",
      }),
    );

    assert.equal(maskSecretIdentifier("khalti_key_987654321"), "********4321");
  });

  it("Provider registry & SSRF URL allowlist enforce HTTPS official endpoints", () => {
    for (const provider of ["cash", "fonepay", "esewa", "khalti", "nepalpay", "manual_card"] as const) {
      const adapter = getGatewayAdapter(provider);
      assert.equal(adapter.provider, provider);
      assert.ok(adapter.capabilities);
    }

    for (const [provider, urls] of Object.entries(ALLOWLISTED_PROVIDER_URLS)) {
      for (const u of [...urls.sandbox, ...urls.live]) {
        assert.ok(u.startsWith("https://"), `${provider} allowlist URL must be HTTPS: ${u}`);
      }
    }
  });

  it("PR-05/07/08/13/18: failure classifier separates customer cancels, merchant config errors, and timeouts", () => {
    // Customer cancellation must NOT trip provider circuit breaker and IS safe to offer fallback
    const cancelled = classifyPaymentOutcome({ status: "cancelled", errorCode: "CUSTOMER_CANCELLED" });
    assert.equal(cancelled.classification, "CONFIRMED_NON_PAYMENT");
    assert.equal(cancelled.safeToOfferFallback, true);
    assert.equal(cancelled.retainReservation, false);
    assert.equal(cancelled.tripCircuitBreaker, false);

    // Merchant config error must NOT trip provider-wide circuit breaker
    const cfgErr = classifyPaymentOutcome({ errorCode: "INVALID_CREDENTIALS", requestDispatched: false });
    assert.equal(cfgErr.classification, "CONFIGURATION_ERROR");
    assert.equal(cfgErr.safeToOfferFallback, true);
    assert.equal(cfgErr.tripCircuitBreaker, false);

    // Timeout after dispatch -> UNKNOWN, retains reservation, blocks fallback, trips breaker
    const timeout = classifyPaymentOutcome({ status: "unknown", errorCode: "PROVIDER_TIMEOUT", requestDispatched: true });
    assert.equal(timeout.classification, "UNKNOWN");
    assert.equal(timeout.retainReservation, true);
    assert.equal(timeout.safeToOfferFallback, false);
    assert.equal(timeout.safeToRetryInitiation, false);
    assert.equal(timeout.tripCircuitBreaker, true);

    // Amount/merchant mismatch -> RECONCILIATION_REQUIRED
    const mismatch = classifyPaymentOutcome({ errorCode: "AMOUNT_MISMATCH", requestDispatched: true });
    assert.equal(mismatch.classification, "RECONCILIATION_REQUIRED");
    assert.equal(mismatch.requiresManualReconciliation, true);
    assert.equal(mismatch.retainReservation, true);
  });

  it("PR-17/20: verification retry policy uses bounded exponential backoff with jitter", () => {
    const d1 = calculateNextRetryDelayMs(1, VERIFICATION_RETRY_POLICY, () => 0.5);
    const d2 = calculateNextRetryDelayMs(2, VERIFICATION_RETRY_POLICY, () => 0.5);
    const dMax = calculateNextRetryDelayMs(20, VERIFICATION_RETRY_POLICY, () => 0.5);

    assert.equal(d1, 5000);
    assert.equal(d2, 10000);
    assert.equal(dMax, 60000);
    assert.equal(shouldRetryVerification(1), true);
    assert.equal(shouldRetryVerification(8), false);
  });
});
