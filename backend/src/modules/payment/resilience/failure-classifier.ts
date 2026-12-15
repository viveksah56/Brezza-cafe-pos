export type PaymentFailureClass =
  | "NOT_SENT"
  | "CONFIRMED_NON_PAYMENT"
  | "PENDING"
  | "UNKNOWN"
  | "VERIFIED_SUCCESS"
  | "CONFIGURATION_ERROR"
  | "RECONCILIATION_REQUIRED";

export interface ClassifiedFailure {
  classification: PaymentFailureClass;
  safeToRetryInitiation: boolean;
  safeToOfferFallback: boolean;
  retainReservation: boolean;
  tripCircuitBreaker: boolean;
  requiresVerification: boolean;
  requiresManualReconciliation: boolean;
}

/**
 * Classifies payment error codes and provider outcomes into canonical Phase 02
 * reliability categories so circuit breakers, reservations, and fallback rules
 * never confuse customer cancellations or unknown timeouts with safe failures.
 */
export function classifyPaymentOutcome(input: {
  status?: string | null;
  errorCode?: string | null;
  requestDispatched?: boolean;
}): ClassifiedFailure {
  const code = (input.errorCode ?? "").toUpperCase();
  const status = (input.status ?? "").toLowerCase();

  if (status === "succeeded") {
    return {
      classification: "VERIFIED_SUCCESS",
      safeToRetryInitiation: false,
      safeToOfferFallback: false,
      retainReservation: false,
      tripCircuitBreaker: false,
      requiresVerification: false,
      requiresManualReconciliation: false,
    };
  }

  if (
    code === "PROVIDER_NOT_CONFIGURED" ||
    code === "PROVIDER_NOT_QUALIFIED" ||
    code === "INVALID_CREDENTIALS"
  ) {
    return {
      classification: "CONFIGURATION_ERROR",
      safeToRetryInitiation: false,
      safeToOfferFallback: true,
      retainReservation: false,
      tripCircuitBreaker: false, // Merchant config error must NOT trip provider-wide circuit
      requiresVerification: false,
      requiresManualReconciliation: false,
    };
  }

  if (code === "CIRCUIT_OPEN" || input.requestDispatched === false) {
    return {
      classification: "NOT_SENT",
      safeToRetryInitiation: false,
      safeToOfferFallback: true,
      retainReservation: false,
      tripCircuitBreaker: false,
      requiresVerification: false,
      requiresManualReconciliation: false,
    };
  }

  if (
    code === "CUSTOMER_CANCELLED" ||
    status === "cancelled" ||
    status === "failed" ||
    status === "expired"
  ) {
    return {
      classification: "CONFIRMED_NON_PAYMENT",
      safeToRetryInitiation: false,
      safeToOfferFallback: true,
      retainReservation: false,
      tripCircuitBreaker: false, // Customer cancellation is NOT a provider outage
      requiresVerification: false,
      requiresManualReconciliation: false,
    };
  }

  if (code === "AMOUNT_MISMATCH" || code === "MERCHANT_MISMATCH" || code === "EXCESS_COLLECTION") {
    return {
      classification: "RECONCILIATION_REQUIRED",
      safeToRetryInitiation: false,
      safeToOfferFallback: false,
      retainReservation: true,
      tripCircuitBreaker: false,
      requiresVerification: false,
      requiresManualReconciliation: true,
    };
  }

  if (status === "pending") {
    return {
      classification: "PENDING",
      safeToRetryInitiation: false,
      safeToOfferFallback: false,
      retainReservation: true,
      tripCircuitBreaker: false,
      requiresVerification: true,
      requiresManualReconciliation: false,
    };
  }

  // Default for timeouts, network drops, lost responses, and unknown states
  return {
    classification: "UNKNOWN",
    safeToRetryInitiation: false,
    safeToOfferFallback: false,
    retainReservation: true,
    tripCircuitBreaker: code === "PROVIDER_TIMEOUT" || code === "PROVIDER_5XX",
    requiresVerification: true,
    requiresManualReconciliation: false,
  };
}
