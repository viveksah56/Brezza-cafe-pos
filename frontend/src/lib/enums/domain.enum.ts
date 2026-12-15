/**
 * Frontend-safe canonical domain enums synchronized with backend Prisma enums.
 * Uses readonly `as const` objects + union types for TypeScript `erasableSyntaxOnly`
 * compatibility and zero server-side Prisma runtime imports in browser bundles.
 * Verified automatically by `backend/tests/unit/enum-contract-sync.test.ts`.
 */

export const UserRole = {
  PLATFORM_ADMIN: "platform_admin",
  ADMIN: "admin",
  OWNER: "owner",
  BRANCH_MANAGER: "branch_manager",
  MANAGER: "manager",
  CASHIER: "cashier",
  BARISTA: "barista",
  WAITER: "waiter",
  EMPLOYEE: "employee",
  ACCOUNTANT: "accountant",
  INVENTORY_MANAGER: "inventory_manager",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const UserStatus = {
  ACTIVE: "active",
  INACTIVE: "inactive",
  SUSPENDED: "suspended",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const TenantStatus = {
  TRIAL: "trial",
  ACTIVE: "active",
  PAST_DUE: "past_due",
  SUSPENDED: "suspended",
  CANCELLED: "cancelled",
} as const;
export type TenantStatus = (typeof TenantStatus)[keyof typeof TenantStatus];

export const OrderType = {
  DINE_IN: "dine_in",
  TAKEAWAY: "takeaway",
  DELIVERY: "delivery",
} as const;
export type OrderType = (typeof OrderType)[keyof typeof OrderType];

export const OrderStatus = {
  OPEN: "open",
  PREPARING: "preparing",
  READY: "ready",
  PAID: "paid",
  VOIDED: "voided",
  REFUNDED: "refunded",
} as const;
export type OrderStatus = (typeof OrderStatus)[keyof typeof OrderStatus];

export const OrderLifecycleStatus = {
  DRAFT: "draft",
  HELD: "held",
  CONFIRMED: "confirmed",
  COMPLETED: "completed",
  CANCELLED: "cancelled",
  VOIDED: "voided",
} as const;
export type OrderLifecycleStatus =
  (typeof OrderLifecycleStatus)[keyof typeof OrderLifecycleStatus];

export const KitchenTicketStatus = {
  QUEUED: "queued",
  PREPARING: "preparing",
  READY: "ready",
  SERVED: "served",
  VOIDED: "voided",
} as const;
export type KitchenTicketStatus =
  (typeof KitchenTicketStatus)[keyof typeof KitchenTicketStatus];

export const FulfillmentStatus = {
  QUEUED: "queued",
  PREPARING: "preparing",
  READY: "ready",
  SERVED: "served",
} as const;
export type FulfillmentStatus =
  (typeof FulfillmentStatus)[keyof typeof FulfillmentStatus];

export const TableStatus = {
  AVAILABLE: "available",
  OCCUPIED: "occupied",
  RESERVED: "reserved",
} as const;
export type TableStatus = (typeof TableStatus)[keyof typeof TableStatus];

export const PosPaymentMethod = {
  CASH: "cash",
  FONEPAY: "fonepay",
  CARD: "card",
  ESEWA: "esewa",
  KHALTI: "khalti",
} as const;
export type PosPaymentMethod =
  (typeof PosPaymentMethod)[keyof typeof PosPaymentMethod];

export const PaymentProvider = {
  CASH: "cash",
  MANUAL_CARD: "manual_card",
  FONEPAY: "fonepay",
  KHALTI: "khalti",
  ESEWA: "esewa",
  NEPALPAY: "nepalpay",
} as const;
export type PaymentProvider =
  (typeof PaymentProvider)[keyof typeof PaymentProvider];

export const GatewayEnvironment = {
  SANDBOX: "sandbox",
  LIVE: "live",
} as const;
export type GatewayEnvironment =
  (typeof GatewayEnvironment)[keyof typeof GatewayEnvironment];

export const GatewayQualificationStatus = {
  UNVERIFIED: "unverified",
  SANDBOX_QUALIFIED: "sandbox_qualified",
  LIVE_QUALIFIED: "live_qualified",
  BLOCKED_EXTERNAL: "blocked_external",
} as const;
export type GatewayQualificationStatus =
  (typeof GatewayQualificationStatus)[keyof typeof GatewayQualificationStatus];

export const PaymentIntentStatus = {
  CREATED: "created",
  INITIATING: "initiating",
  PENDING: "pending",
  SUCCEEDED: "succeeded",
  FAILED: "failed",
  EXPIRED: "expired",
  CANCELLED: "cancelled",
  UNKNOWN: "unknown",
} as const;
export type PaymentIntentStatus =
  (typeof PaymentIntentStatus)[keyof typeof PaymentIntentStatus];

export const RefundStatus = {
  REQUESTED: "requested",
  APPROVED: "approved",
  PROCESSING: "processing",
  SUCCEEDED: "succeeded",
  FAILED: "failed",
  UNKNOWN: "unknown",
  REJECTED: "rejected",
} as const;
export type RefundStatus = (typeof RefundStatus)[keyof typeof RefundStatus];

export const ReconciliationRunStatus = {
  RUNNING: "running",
  COMPLETED: "completed",
  FAILED: "failed",
} as const;
export type ReconciliationRunStatus =
  (typeof ReconciliationRunStatus)[keyof typeof ReconciliationRunStatus];

export const StockMovementType = {
  OPENING: "opening",
  RECEIVE: "receive",
  CONSUMPTION: "consumption",
  ADJUSTMENT: "adjustment",
  COUNT_VARIANCE: "count_variance",
  WASTE: "waste",
  TRANSFER_OUT: "transfer_out",
  TRANSFER_IN: "transfer_in",
  SUPPLIER_RETURN: "supplier_return",
  REVERSAL: "reversal",
} as const;
export type StockMovementType =
  (typeof StockMovementType)[keyof typeof StockMovementType];

export const PurchaseOrderStatus = {
  DRAFT: "draft",
  APPROVED: "approved",
  PARTIALLY_RECEIVED: "partially_received",
  RECEIVED: "received",
  CANCELLED: "cancelled",
} as const;
export type PurchaseOrderStatus =
  (typeof PurchaseOrderStatus)[keyof typeof PurchaseOrderStatus];

export const StockTransferStatus = {
  DRAFT: "draft",
  APPROVED: "approved",
  DISPATCHED: "dispatched",
  PARTIALLY_RECEIVED: "partially_received",
  RECEIVED: "received",
  CANCELLED: "cancelled",
} as const;
export type StockTransferStatus =
  (typeof StockTransferStatus)[keyof typeof StockTransferStatus];

export const UnitDimension = {
  MASS: "mass",
  VOLUME: "volume",
  COUNT: "count",
} as const;
export type UnitDimension = (typeof UnitDimension)[keyof typeof UnitDimension];

export const BaseUnit = {
  G: "g",
  ML: "ml",
  PIECE: "piece",
} as const;
export type BaseUnit = (typeof BaseUnit)[keyof typeof BaseUnit];

export const ExpenseStatus = {
  DRAFT: "draft",
  APPROVED: "approved",
  REJECTED: "rejected",
  PAID: "paid",
  REVERSED: "reversed",
} as const;
export type ExpenseStatus = (typeof ExpenseStatus)[keyof typeof ExpenseStatus];

export const CashMovementType = {
  OPENING_FLOAT: "opening_float",
  CASH_SALE: "cash_sale",
  CASH_REFUND: "cash_refund",
  CASH_IN: "cash_in",
  CASH_OUT: "cash_out",
  SAFE_DROP: "safe_drop",
  CLOSING_ADJUSTMENT: "closing_adjustment",
} as const;
export type CashMovementType =
  (typeof CashMovementType)[keyof typeof CashMovementType];

export const LoyaltyEntryType = {
  EARNED: "earned",
  REDEEMED: "redeemed",
  EXPIRED: "expired",
  REVERSED: "reversed",
  ADJUSTED: "adjusted",
} as const;
export type LoyaltyEntryType =
  (typeof LoyaltyEntryType)[keyof typeof LoyaltyEntryType];

export const CreditEntryType = {
  CHARGE: "charge",
  REPAYMENT: "repayment",
  REFUND: "refund",
  WRITE_OFF: "write_off",
  ADJUSTMENT: "adjustment",
} as const;
export type CreditEntryType =
  (typeof CreditEntryType)[keyof typeof CreditEntryType];

export const SubscriptionStatus = {
  TRIALING: "trialing",
  ACTIVE: "active",
  PAST_DUE: "past_due",
  SUSPENDED: "suspended",
  CANCELLED: "cancelled",
  EXPIRED: "expired",
} as const;
export type SubscriptionStatus =
  (typeof SubscriptionStatus)[keyof typeof SubscriptionStatus];

export const BillingInterval = {
  MONTHLY: "monthly",
  YEARLY: "yearly",
} as const;
export type BillingInterval =
  (typeof BillingInterval)[keyof typeof BillingInterval];

export const AuditSeverity = {
  INFO: "info",
  NOTICE: "notice",
  WARNING: "warning",
  CRITICAL: "critical",
} as const;
export type AuditSeverity = (typeof AuditSeverity)[keyof typeof AuditSeverity];

/* Frontend UI & Qualification Enums */
export const SortDirection = {
  ASC: "asc",
  DESC: "desc",
} as const;
export type SortDirection = (typeof SortDirection)[keyof typeof SortDirection];

export const ViewMode = {
  TABLE: "table",
  CARDS: "cards",
  LIST: "list",
} as const;
export type ViewMode = (typeof ViewMode)[keyof typeof ViewMode];

export const ThemeMode = {
  LIGHT: "light",
  DARK: "dark",
  SYSTEM: "system",
} as const;
export type ThemeMode = (typeof ThemeMode)[keyof typeof ThemeMode];

export const Locale = {
  EN: "en",
  NE: "ne",
} as const;
export type Locale = (typeof Locale)[keyof typeof Locale];

export const ReleaseDecision = {
  GO: "GO",
  CONDITIONAL_GO: "CONDITIONAL_GO",
  NO_GO: "NO_GO",
  NOT_VERIFIED: "NOT_VERIFIED",
} as const;
export type ReleaseDecision =
  (typeof ReleaseDecision)[keyof typeof ReleaseDecision];

export const LifecycleState = {
  ACTIVE: "ACTIVE",
  RESTRICTED: "RESTRICTED",
  SUSPENDED: "SUSPENDED",
  BLOCKED: "BLOCKED",
  ARCHIVED: "ARCHIVED",
} as const;
export type LifecycleState =
  (typeof LifecycleState)[keyof typeof LifecycleState];

export const LifecycleTargetType = {
  TENANT: "TENANT",
  OUTLET: "OUTLET",
  USER: "USER",
  MEMBERSHIP: "MEMBERSHIP",
  DEVICE: "DEVICE",
  FEATURE: "FEATURE",
  PAYMENT_PROVIDER: "PAYMENT_PROVIDER",
} as const;
export type LifecycleTargetType =
  (typeof LifecycleTargetType)[keyof typeof LifecycleTargetType];

export const SuspensionReason = {
  NONPAYMENT: "NONPAYMENT",
  SECURITY_INCIDENT: "SECURITY_INCIDENT",
  SUSPECTED_FRAUD: "SUSPECTED_FRAUD",
  MERCHANT_CLOSURE: "MERCHANT_CLOSURE",
  POLICY_VIOLATION: "POLICY_VIOLATION",
  LEGAL_RESTRICTION: "LEGAL_RESTRICTION",
  MAINTENANCE: "MAINTENANCE",
  BRANCH_CLOSURE: "BRANCH_CLOSURE",
} as const;
export type SuspensionReason =
  (typeof SuspensionReason)[keyof typeof SuspensionReason];

export const PublicRestrictionCode = {
  NONE: "NONE",
  ACCOUNT_SUSPENDED: "ACCOUNT_SUSPENDED",
  BRANCH_SUSPENDED: "BRANCH_SUSPENDED",
  SUBSCRIPTION_EXPIRED: "SUBSCRIPTION_EXPIRED",
  FEATURE_RESTRICTED: "FEATURE_RESTRICTED",
  PAYMENT_PROVIDER_UNAVAILABLE: "PAYMENT_PROVIDER_UNAVAILABLE",
  SECURITY_REVIEW_REQUIRED: "SECURITY_REVIEW_REQUIRED",
  ACCOUNT_ARCHIVED: "ACCOUNT_ARCHIVED",
  MEMBERSHIP_RESTRICTED: "MEMBERSHIP_RESTRICTED",
} as const;
export type PublicRestrictionCode =
  (typeof PublicRestrictionCode)[keyof typeof PublicRestrictionCode];
