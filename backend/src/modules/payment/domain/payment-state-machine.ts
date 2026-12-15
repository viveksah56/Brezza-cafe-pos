import { AppError } from "@/error/app-error.js";

export type PaymentIntentStatusValue =
  | "created"
  | "initiating"
  | "pending"
  | "succeeded"
  | "failed"
  | "expired"
  | "cancelled"
  | "unknown";

export type RefundStatusValue =
  | "requested"
  | "approved"
  | "processing"
  | "succeeded"
  | "failed"
  | "unknown"
  | "rejected";

const INTENT_TRANSITIONS: Record<
  PaymentIntentStatusValue,
  readonly PaymentIntentStatusValue[]
> = {
  created: ["initiating", "pending", "succeeded", "failed", "expired", "cancelled", "unknown"],
  initiating: ["pending", "succeeded", "failed", "expired", "unknown"],
  pending: ["succeeded", "failed", "expired", "cancelled", "unknown"],
  unknown: ["succeeded", "failed", "expired"],
  succeeded: [],
  failed: [],
  expired: [],
  cancelled: [],
};

const REFUND_TRANSITIONS: Record<
  RefundStatusValue,
  readonly RefundStatusValue[]
> = {
  requested: ["approved", "processing", "rejected"],
  approved: ["processing", "succeeded", "failed", "unknown"],
  processing: ["succeeded", "failed", "unknown"],
  unknown: ["succeeded", "failed"],
  succeeded: [],
  failed: [],
  rejected: [],
};

export function assertValidIntentTransition(
  from: PaymentIntentStatusValue,
  to: PaymentIntentStatusValue,
): void {
  if (from === to) return;
  const allowed = INTENT_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `Cannot transition payment intent from ${from} to ${to}`,
      409,
      "INVALID_PAYMENT_TRANSITION",
    );
  }
}

export function assertValidRefundTransition(
  from: RefundStatusValue,
  to: RefundStatusValue,
): void {
  if (from === to) return;
  const allowed = REFUND_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `Cannot transition refund from ${from} to ${to}`,
      409,
      "INVALID_PAYMENT_TRANSITION",
    );
  }
}
