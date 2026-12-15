import crypto from "node:crypto";
import { AppError } from "@/error/app-error.js";

export type PaymentDisputeStatus =
  | "OPEN"
  | "UNDER_REVIEW"
  | "WON"
  | "LOST"
  | "WITHDRAWN"
  | "CLOSED";

const DISPUTE_TRANSITIONS: Record<PaymentDisputeStatus, readonly PaymentDisputeStatus[]> = {
  OPEN: ["UNDER_REVIEW", "WITHDRAWN", "CLOSED"],
  UNDER_REVIEW: ["WON", "LOST", "WITHDRAWN"],
  WON: ["CLOSED"],
  LOST: ["CLOSED"],
  WITHDRAWN: ["CLOSED"],
  CLOSED: [],
};

/**
 * Authoritative Refundable Balance Formula (BREZZA-PAY-PHASE-06 §4).
 * Prevents concurrent refunds from overlapping active reservations or open dispute exposure.
 */
export function calculateRefundableAmountPaisa(input: {
  originalConfirmedPaisa: bigint;
  confirmedRefundsPaisa: bigint;
  activeRefundReservationsPaisa: bigint;
  activeDisputeExposurePaisa: bigint;
}): bigint {
  const remaining =
    input.originalConfirmedPaisa -
    input.confirmedRefundsPaisa -
    input.activeRefundReservationsPaisa -
    input.activeDisputeExposurePaisa;
  return remaining > 0n ? remaining : 0n;
}

export function assertValidDisputeTransition(
  from: PaymentDisputeStatus,
  to: PaymentDisputeStatus,
): void {
  const allowed = DISPUTE_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `Invalid dispute transition from ${from} to ${to}`,
      409,
      "INVALID_PAYMENT_TRANSITION",
    );
  }
}

/**
 * Computes exact bank ledger impact for a chargeback/dispute event (RF-12..RF-15).
 * - Notification alone never debits the bank.
 * - LOST dispute never debits a second time if funds were already debited on acquirer hold.
 * - WON dispute credits back only the previously debited amount.
 */
export function computeDisputeBankImpact(input: {
  status: PaymentDisputeStatus;
  disputedAmountPaisa: bigint;
  acquirerDebitedConfirmed: boolean;
  alreadyRecordedDebitPaisa: bigint;
}): { bankDeltaPaisa: bigint; chargebackLossPaisa: bigint; recoveryCreditPaisa: bigint } {
  if (input.status === "OPEN" || input.status === "UNDER_REVIEW") {
    if (!input.acquirerDebitedConfirmed) {
      return { bankDeltaPaisa: 0n, chargebackLossPaisa: 0n, recoveryCreditPaisa: 0n };
    }
    const additionalDebit =
      input.disputedAmountPaisa > input.alreadyRecordedDebitPaisa
        ? input.disputedAmountPaisa - input.alreadyRecordedDebitPaisa
        : 0n;
    return {
      bankDeltaPaisa: -additionalDebit,
      chargebackLossPaisa: 0n,
      recoveryCreditPaisa: 0n,
    };
  }

  if (input.status === "LOST") {
    const remainingDebit =
      input.disputedAmountPaisa > input.alreadyRecordedDebitPaisa
        ? input.disputedAmountPaisa - input.alreadyRecordedDebitPaisa
        : 0n;
    return {
      bankDeltaPaisa: -remainingDebit,
      chargebackLossPaisa: input.disputedAmountPaisa,
      recoveryCreditPaisa: 0n,
    };
  }

  if (input.status === "WON" || input.status === "WITHDRAWN") {
    return {
      bankDeltaPaisa: input.alreadyRecordedDebitPaisa,
      chargebackLossPaisa: 0n,
      recoveryCreditPaisa: input.alreadyRecordedDebitPaisa,
    };
  }

  return { bankDeltaPaisa: 0n, chargebackLossPaisa: 0n, recoveryCreditPaisa: 0n };
}

export interface SettlementBatchInput {
  grossCollectionsPaisa: bigint;
  refundsDeductedPaisa: bigint;
  processingFeePaisa: bigint;
  feeTaxPaisa: bigint;
  adjustmentsPaisa?: bigint;
  observedBankDepositPaisa: bigint;
}

export interface SettlementBatchResult {
  netExpectedDepositPaisa: bigint;
  variancePaisa: bigint;
  status: "RECONCILED" | "DISCREPANCY";
  newSalesRevenuePaisa: 0n;
}

/**
 * Exact integer-paisa settlement batch & fee reconciliation (RF-17, RF-18).
 * Never recognizes bank settlement deposits as new sales revenue.
 */
export function reconcileSettlementBatch(input: SettlementBatchInput): SettlementBatchResult {
  const adjustments = input.adjustmentsPaisa ?? 0n;
  const netExpectedDepositPaisa =
    input.grossCollectionsPaisa -
    input.refundsDeductedPaisa -
    input.processingFeePaisa -
    input.feeTaxPaisa +
    adjustments;
  const variancePaisa = input.observedBankDepositPaisa - netExpectedDepositPaisa;

  return {
    netExpectedDepositPaisa,
    variancePaisa,
    status: variancePaisa === 0n ? "RECONCILED" : "DISCREPANCY",
    newSalesRevenuePaisa: 0n,
  };
}

/**
 * Deterministic bank statement line fingerprint to prevent duplicate statement imports (RF-19).
 */
export function computeStatementLineFingerprint(input: {
  tenantId: string;
  bankAccountId: string;
  currency: string;
  bankReference: string;
  amountPaisa: bigint;
  valueDate: string;
}): string {
  const raw = [
    input.tenantId,
    input.bankAccountId,
    input.currency.toUpperCase(),
    input.bankReference.trim().toUpperCase(),
    input.amountPaisa.toString(),
    input.valueDate.trim(),
  ].join("|");
  return crypto.createHash("sha256").update(raw, "utf8").digest("hex");
}

/**
 * Evaluates authoritative bank statement match against a settlement batch (RF-20).
 * Rejects auto-matching on amount+date alone when settlement/bank identity is missing.
 */
export function evaluateBankMatch(input: {
  expectedBankAccountId: string;
  observedBankAccountId: string;
  expectedCurrency: string;
  observedCurrency: string;
  expectedAmountPaisa: bigint;
  observedAmountPaisa: bigint;
  settlementReference?: string | null;
  bankReference?: string | null;
}): { matched: boolean; reason?: string } {
  if (input.expectedBankAccountId !== input.observedBankAccountId) {
    return { matched: false, reason: "BANK_ACCOUNT_MISMATCH" };
  }
  if (input.expectedCurrency.toUpperCase() !== input.observedCurrency.toUpperCase()) {
    return { matched: false, reason: "CURRENCY_MISMATCH" };
  }
  if (!input.settlementReference?.trim() || !input.bankReference?.trim()) {
    return { matched: false, reason: "INSUFFICIENT_MATCH_IDENTITY" };
  }
  if (input.expectedAmountPaisa !== input.observedAmountPaisa) {
    return { matched: false, reason: "AMOUNT_MISMATCH" };
  }
  return { matched: true };
}
