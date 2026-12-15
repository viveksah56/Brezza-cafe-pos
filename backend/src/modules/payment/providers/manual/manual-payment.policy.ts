import crypto from "node:crypto";
import { AppError } from "@/error/app-error.js";

export type ManualPaymentMethod = "STATIC_QR" | "BANK_TRANSFER" | "CARD_TERMINAL";

export type VerificationSource =
  | "PROVIDER_API"
  | "MERCHANT_PORTAL"
  | "BANK_STATEMENT"
  | "TERMINAL_RECORD"
  | "CASH_REGISTER"
  | "CUSTOMER_SCREENSHOT";

export type EvidenceReviewStatus =
  | "AWAITING_EVIDENCE"
  | "EVIDENCE_SUBMITTED"
  | "APPROVED"
  | "REJECTED"
  | "NEEDS_REVIEW";

const AUTHORITATIVE_MANUAL_SOURCES = new Set<VerificationSource>([
  "PROVIDER_API",
  "MERCHANT_PORTAL",
  "BANK_STATEMENT",
  "TERMINAL_RECORD",
  "CASH_REGISTER",
]);

const REVIEW_TRANSITIONS: Record<EvidenceReviewStatus, readonly EvidenceReviewStatus[]> = {
  AWAITING_EVIDENCE: ["EVIDENCE_SUBMITTED"],
  EVIDENCE_SUBMITTED: ["APPROVED", "REJECTED", "NEEDS_REVIEW"],
  NEEDS_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: [],
  REJECTED: ["EVIDENCE_SUBMITTED"], // Resubmission permitted; rejected evidence != failed payment
};

// Detects raw 13-19 digit PANs (with optional spaces/dashes) or explicit CVV/PIN/OTP/password keys
const RAW_PAN_PATTERN = /\b(?:\d[ -]*?){13,19}\b/;
const FORBIDDEN_SECRET_KEY_PATTERN = /\b(cvv|cvc|pin|otp|password|track1|track2|pan)\b/i;

export interface ManualEvidenceSubmission {
  tenantId: string;
  method: ManualPaymentMethod;
  verificationSource: VerificationSource;
  transactionReference: string;
  amountPaisa: bigint;
  receivingAccountId?: string | null;
  expectedReceivingAccountId?: string | null;
  terminalId?: string | null;
  notes?: string | null;
  metadata?: Record<string, string>;
}

export interface ValidatedManualEvidence {
  normalizedReference: string;
  deduplicationFingerprint: string;
  verificationSource: Exclude<VerificationSource, "CUSTOMER_SCREENSHOT">;
  labelAsProviderVerified: false;
}

/**
 * Validates Static QR, Bank Transfer, and External Card Terminal evidence (BREZZA-PAY-PHASE-05 §6-§10).
 * - Rejects customer screenshots as sole evidence (NP-07).
 * - Rejects raw card PANs, CVV, PIN, OTP, and bank passwords (PCI / banking safety).
 * - Enforces receiving account match for bank transfers (NP-11).
 * - Produces a scoped deduplication fingerprint preventing one transfer from paying two orders (NP-09).
 */
export function validateManualPaymentEvidence(
  input: ManualEvidenceSubmission,
): ValidatedManualEvidence {
  if (input.verificationSource === "CUSTOMER_SCREENSHOT" || !AUTHORITATIVE_MANUAL_SOURCES.has(input.verificationSource)) {
    throw new AppError(
      "Customer screenshot alone is insufficient proof of payment; verify via merchant portal, bank statement, or terminal record",
      422,
      "INSUFFICIENT_PAYMENT_EVIDENCE",
    );
  }

  const normalizedRef = input.transactionReference.trim().toUpperCase();
  if (normalizedRef.length < 4) {
    throw new AppError(
      "A valid merchant-side transaction reference is required",
      422,
      "INVALID_PAYMENT_REFERENCE",
    );
  }

  if (input.amountPaisa <= 0n) {
    throw new AppError("Evidence amount must be positive", 422, "PAYMENT_AMOUNT_MISMATCH");
  }

  // PCI & online banking safety: never store PANs, CVV, PIN, OTP, or banking passwords
  const textToScan = [
    normalizedRef,
    input.notes ?? "",
    ...Object.entries(input.metadata ?? {}).flatMap(([k, v]) => [k, v]),
  ].join(" ");

  if (RAW_PAN_PATTERN.test(textToScan) || FORBIDDEN_SECRET_KEY_PATTERN.test(textToScan)) {
    throw new AppError(
      "Sensitive card (PAN/CVV/PIN) or banking credentials (OTP/password) must never be submitted or stored",
      422,
      "FORBIDDEN_SENSITIVE_PAYMENT_DATA",
    );
  }

  if (input.method === "BANK_TRANSFER") {
    if (
      input.expectedReceivingAccountId &&
      input.receivingAccountId &&
      input.receivingAccountId !== input.expectedReceivingAccountId
    ) {
      throw new AppError(
        "Bank transfer receiving account does not match the authorized outlet settlement account",
        422,
        "RECEIVING_ACCOUNT_MISMATCH",
      );
    }
  }

  const fingerprintScope = [
    input.tenantId,
    input.method,
    normalizedRef,
    input.receivingAccountId ?? input.terminalId ?? "default",
  ].join("|");

  const deduplicationFingerprint = crypto
    .createHash("sha256")
    .update(fingerprintScope, "utf8")
    .digest("hex");

  return {
    normalizedReference: normalizedRef,
    deduplicationFingerprint,
    verificationSource: input.verificationSource as Exclude<
      VerificationSource,
      "CUSTOMER_SCREENSHOT"
    >,
    labelAsProviderVerified: false,
  };
}

export function assertValidEvidenceReviewTransition(
  from: EvidenceReviewStatus,
  to: EvidenceReviewStatus,
): { underlyingPaymentFailed: false } {
  const allowed = REVIEW_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `Invalid manual evidence transition from ${from} to ${to}`,
      409,
      "INVALID_PAYMENT_TRANSITION",
    );
  }
  // Even when evidence is REJECTED, the underlying external transaction is NOT assumed failed.
  return { underlyingPaymentFailed: false };
}
