export const SyncEventType = {
  OFFLINE_ORDER_CHECKOUT: "offline_order_checkout",
  OFFLINE_ORDER_VOID: "offline_order_void",
  OFFLINE_SHIFT_NOTE: "offline_shift_note",
} as const;
export type SyncEventType = (typeof SyncEventType)[keyof typeof SyncEventType];

export const SyncEventStatus = {
  QUEUED: "queued",
  SENDING: "sending",
  RETRY_WAIT: "retry_wait",
  APPLIED: "applied",
  DUPLICATE: "duplicate",
  CONFLICT: "conflict",
  QUARANTINED: "quarantined",
} as const;
export type SyncEventStatus =
  (typeof SyncEventStatus)[keyof typeof SyncEventStatus];

export const SyncResolutionStatus = {
  OPEN: "open",
  APPROVED_COMPENSATING: "approved_compensating",
  REJECTED_VOIDED: "rejected_voided",
  DISMISSED: "dismissed",
} as const;
export type SyncResolutionStatus =
  (typeof SyncResolutionStatus)[keyof typeof SyncResolutionStatus];
