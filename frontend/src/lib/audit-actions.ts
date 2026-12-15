export const AuditAction = {
  CREATE: "CREATE",
  UPDATE: "UPDATE",
  DELETE: "DELETE",
  VIEW: "VIEW",
  LOGIN: "LOGIN",
  LOGOUT: "LOGOUT",
  LOGOUT_ALL: "LOGOUT_ALL",
  LOGIN_SUCCESS: "LOGIN_SUCCESS",
  LOGIN_FAILED: "LOGIN_FAILED",
  LOGIN_ATTEMPT_FAILED: "LOGIN_ATTEMPT_FAILED",
  LOGIN_RATE_LIMITED: "LOGIN_RATE_LIMITED",
  LOGIN_BLOCKED: "LOGIN_BLOCKED",
  ACCESS_DENIED: "ACCESS_DENIED",
  TOKEN_REFRESH: "TOKEN_REFRESH",
  REFRESH_TOKEN_REUSED: "REFRESH_TOKEN_REUSED",
  SESSION_REVOKED: "SESSION_REVOKED",
  ACCOUNT_LOCKED: "ACCOUNT_LOCKED",
  ACCOUNT_UNLOCKED: "ACCOUNT_UNLOCKED",
  PASSWORD_CHANGED: "PASSWORD_CHANGED",
  PASSWORD_RESET: "PASSWORD_RESET",
  EMAIL_VERIFIED: "EMAIL_VERIFIED",
  USER_CREATED: "USER_CREATED",
  USER_UPDATED: "USER_UPDATED",
  USER_DELETED: "USER_DELETED",
  USER_ENABLED: "USER_ENABLED",
  USER_DISABLED: "USER_DISABLED",
  USER_ROLE_CHANGED: "USER_ROLE_CHANGED",
  ROLE_CREATED: "ROLE_CREATED",
  ROLE_UPDATED: "ROLE_UPDATED",
  ROLE_DELETED: "ROLE_DELETED",
  ROLE_ASSIGNED: "ROLE_ASSIGNED",
  ROLE_REMOVED: "ROLE_REMOVED",
  PAYMENT_CREATED: "PAYMENT_CREATED",
  PAYMENT_INITIATED: "PAYMENT_INITIATED",
  PAYMENT_VERIFIED: "PAYMENT_VERIFIED",
  PAYMENT_SUCCEEDED: "PAYMENT_SUCCEEDED",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  PAYMENT_CANCELLED: "PAYMENT_CANCELLED",
  PAYMENT_EXPIRED: "PAYMENT_EXPIRED",
  PAYMENT_STATUS_CHANGED: "PAYMENT_STATUS_CHANGED",
  GATEWAY_REQUEST: "GATEWAY_REQUEST",
  GATEWAY_RESPONSE: "GATEWAY_RESPONSE",
  GATEWAY_ERROR: "GATEWAY_ERROR",
  GATEWAY_ENABLED: "GATEWAY_ENABLED",
  GATEWAY_DISABLED: "GATEWAY_DISABLED",
  GATEWAY_CONFIGURATION_UPDATED: "GATEWAY_CONFIGURATION_UPDATED",
  CALLBACK_RECEIVED: "CALLBACK_RECEIVED",
  CALLBACK_VERIFIED: "CALLBACK_VERIFIED",
  CALLBACK_REJECTED: "CALLBACK_REJECTED",
  TRANSACTION_CREATED: "TRANSACTION_CREATED",
  TRANSACTION_VERIFIED: "TRANSACTION_VERIFIED",
  REFUND_INITIATED: "REFUND_INITIATED",
  REFUND_COMPLETED: "REFUND_COMPLETED",
  REFUND_FAILED: "REFUND_FAILED",
  RECONCILIATION_STARTED: "RECONCILIATION_STARTED",
  RECONCILIATION_COMPLETED: "RECONCILIATION_COMPLETED",
  RECONCILIATION_FAILED: "RECONCILIATION_FAILED",
  CREDENTIAL_CREATED: "CREDENTIAL_CREATED",
  CREDENTIAL_UPDATED: "CREDENTIAL_UPDATED",
  CREDENTIAL_DELETED: "CREDENTIAL_DELETED",
  CONFIGURATION_UPDATED: "CONFIGURATION_UPDATED",
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

const LEGACY_ACTION_MAP: Record<string, AuditAction> = {
  "auth.login": AuditAction.LOGIN_SUCCESS,
  "auth.pin_login": AuditAction.LOGIN_SUCCESS,
  "auth.logout": AuditAction.LOGOUT,
  "auth.logout_all": AuditAction.LOGOUT_ALL,
  "auth.login_failed": AuditAction.LOGIN_FAILED,
  "auth.pin.lockout": AuditAction.ACCOUNT_LOCKED,
  "auth.token_refresh": AuditAction.TOKEN_REFRESH,
  "auth.password_changed": AuditAction.PASSWORD_CHANGED,
  "auth.password_reset": AuditAction.PASSWORD_RESET,
  "auth.email_verified": AuditAction.EMAIL_VERIFIED,
  "staff.created": AuditAction.USER_CREATED,
  "staff.pin_reset": AuditAction.PASSWORD_RESET,
  "staff.status_updated": AuditAction.USER_UPDATED,
  "staff.outlet_assigned": AuditAction.ROLE_ASSIGNED,
  "staff.outlet_unassigned": AuditAction.ROLE_REMOVED,
  "order.refund": AuditAction.REFUND_COMPLETED,
  "payment.manual_qr": AuditAction.PAYMENT_VERIFIED,
  "payment.recorded": AuditAction.PAYMENT_SUCCEEDED,
  "tenant.created": AuditAction.CREATE,
  "tenant.updated": AuditAction.UPDATE,
  "platform.config_updated": AuditAction.CONFIGURATION_UPDATED,
  "device.revoked": AuditAction.SESSION_REVOKED,
};

const AUDIT_ACTION_SET = new Set<string>(Object.values(AuditAction));

export function normalizeAuditAction(action: string): AuditAction | string {
  const trimmed = action.trim();
  if (AUDIT_ACTION_SET.has(trimmed)) {
    return trimmed as AuditAction;
  }
  const upper = trimmed.toUpperCase();
  if (AUDIT_ACTION_SET.has(upper)) {
    return upper as AuditAction;
  }
  const mapped = LEGACY_ACTION_MAP[trimmed.toLowerCase()];
  if (mapped) {
    return mapped;
  }
  return trimmed.replace(/[.\-\s]+/g, "_").toUpperCase();
}

export const AUDIT_ACTION_OPTIONS = [
  { value: "all", label: "All actions" },
  ...Object.values(AuditAction).map((action) => ({
    value: action,
    label: action,
  })),
];
