import type { PaymentIntentStatusValue } from "./payment-state-machine.js";

export type FallbackFailureCategory =
  | "PROVIDER_DISABLED"
  | "CONFIG_MISSING"
  | "CIRCUIT_OPEN_PRE_SEND"
  | "PROVIDER_UNAVAILABLE_PRE_SEND"
  | "PROVIDER_CONFIRMED_FAILED"
  | "PROVIDER_CONFIRMED_CANCELLED"
  | "PROVIDER_CONFIRMED_EXPIRED"
  | "INITIATION_TIMEOUT"
  | "VERIFICATION_LOST"
  | "LOCAL_QR_EXPIRY_UNCONFIRMED"
  | "CUSTOMER_REPORTS_CHARGED"
  | "PENDING_EXTERNAL";

export interface FallbackDecision {
  safeToOfferAlternative: boolean;
  blockReplacementCollection: boolean;
  requiresAuthoritativeVerification: boolean;
  cashierMessage: string;
  escalationRequired: boolean;
}

const SAFE_PRE_SEND_OR_CONFIRMED_TERMINAL = new Set<FallbackFailureCategory>([
  "PROVIDER_DISABLED",
  "CONFIG_MISSING",
  "CIRCUIT_OPEN_PRE_SEND",
  "PROVIDER_UNAVAILABLE_PRE_SEND",
  "PROVIDER_CONFIRMED_FAILED",
  "PROVIDER_CONFIRMED_CANCELLED",
  "PROVIDER_CONFIRMED_EXPIRED",
]);

/**
 * Authoritative Safe Fallback Policy (BREZZA-PAYMENT-001 §13).
 * Prevents duplicate customer charges when an external payment attempt is
 * pending, unknown, timed out, or unconfirmed.
 */
export function evaluateFallbackSafety(input: {
  intentStatus: PaymentIntentStatusValue | null;
  failureCategory: FallbackFailureCategory;
}): FallbackDecision {
  // Never allow fallback if an intent is already succeeded
  if (input.intentStatus === "succeeded") {
    return {
      safeToOfferAlternative: false,
      blockReplacementCollection: true,
      requiresAuthoritativeVerification: false,
      cashierMessage: "Payment already confirmed. Do not collect again.",
      escalationRequired: false,
    };
  }

  // Unresolved external states MUST block overlapping replacement collections
  if (
    input.intentStatus === "initiating" ||
    input.intentStatus === "pending" ||
    input.intentStatus === "unknown"
  ) {
    return {
      safeToOfferAlternative: false,
      blockReplacementCollection: true,
      requiresAuthoritativeVerification: true,
      cashierMessage:
        "Payment status uncertain. Do not pay again — verify with provider or escalate to manager.",
      escalationRequired: input.intentStatus === "unknown",
    };
  }

  if (SAFE_PRE_SEND_OR_CONFIRMED_TERMINAL.has(input.failureCategory)) {
    return {
      safeToOfferAlternative: true,
      blockReplacementCollection: false,
      requiresAuthoritativeVerification: false,
      cashierMessage: "Payment did not complete. Safe to choose another payment method.",
      escalationRequired: false,
    };
  }

  return {
    safeToOfferAlternative: false,
    blockReplacementCollection: true,
    requiresAuthoritativeVerification: true,
    cashierMessage:
      "Payment status uncertain. Do not pay again — run authoritative verification before switching methods.",
    escalationRequired: true,
  };
}
