import { AppError } from "@/error/app-error.js";

export type OrderLifecycle =
  | "draft"
  | "held"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "voided";

export type FulfillmentStage = "queued" | "preparing" | "ready" | "served";

const ALLOWED_LIFECYCLE_TRANSITIONS: Record<OrderLifecycle, readonly OrderLifecycle[]> = {
  draft: ["held", "confirmed", "cancelled"],
  held: ["draft", "confirmed", "cancelled"],
  confirmed: ["completed", "voided", "cancelled"],
  completed: [],
  cancelled: [],
  voided: [],
};

export function assertValidLifecycleTransition(
  from: OrderLifecycle,
  to: OrderLifecycle,
): void {
  const allowed = ALLOWED_LIFECYCLE_TRANSITIONS[from] ?? [];
  if (!allowed.includes(to)) {
    throw new AppError(
      `Cannot transition order from ${from} to ${to}`,
      409,
      "INVALID_ORDER_TRANSITION",
    );
  }
}

export function assertOrderEditable(
  lifecycleStatus: OrderLifecycle,
  paymentStatus: "unpaid" | "paid" | "refunded",
): void {
  if (paymentStatus !== "unpaid") {
    throw new AppError(
      "Paid or refunded orders cannot be edited",
      409,
      "ORDER_ALREADY_FINALIZED",
    );
  }
  if (lifecycleStatus !== "draft" && lifecycleStatus !== "held") {
    throw new AppError(
      `Order in status ${lifecycleStatus} cannot be edited`,
      409,
      "INVALID_ORDER_TRANSITION",
    );
  }
}
