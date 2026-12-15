export interface ErrorCodeDefinition {
  readonly statusCode: number;
  readonly status: number;
  readonly message: string;
  readonly severity: "info" | "notice" | "warning" | "error";
}

export const ERROR_CODE_MAP = {
  // 400 / 422 Request & Validation
  BAD_REQUEST: { statusCode: 400, status: 400, message: "Bad request", severity: "notice" },
  INVALID_REQUEST: { statusCode: 400, status: 400, message: "Invalid request", severity: "notice" },
  INVALID_JSON: { statusCode: 400, status: 400, message: "Request body is not valid JSON", severity: "notice" },
  VALIDATION_ERROR: { statusCode: 422, status: 422, message: "Validation failed", severity: "notice" },
  VALIDATION_FAILED: { statusCode: 422, status: 422, message: "Validation failed", severity: "notice" },

  // 401 / 403 Authentication & Authorization
  AUTH_UNAUTHORIZED: { statusCode: 401, status: 401, message: "Authentication required", severity: "notice" },
  UNAUTHORIZED: { statusCode: 401, status: 401, message: "Authentication required", severity: "notice" },
  AUTH_REQUIRED: { statusCode: 401, status: 401, message: "Authentication required", severity: "notice" },
  AUTH_INVALID_CREDENTIALS: { statusCode: 401, status: 401, message: "Invalid email or password", severity: "notice" },
  INVALID_CREDENTIALS: { statusCode: 401, status: 401, message: "Invalid email or password", severity: "notice" },
  AUTH_INVALID: { statusCode: 401, status: 401, message: "Invalid authentication credentials", severity: "notice" },
  AUTH_TOKEN_EXPIRED: { statusCode: 401, status: 401, message: "Your session has expired", severity: "notice" },
  TOKEN_EXPIRED: { statusCode: 401, status: 401, message: "Your session has expired", severity: "notice" },
  TOKEN_INVALID: { statusCode: 401, status: 401, message: "Token is invalid", severity: "notice" },
  REFRESH_TOKEN_REUSED: { statusCode: 401, status: 401, message: "Session revoked due to token reuse", severity: "warning" },
  DEVICE_REVOKED: { statusCode: 401, status: 401, message: "Device is not registered or has been revoked", severity: "warning" },
  DEVICE_CREDENTIALS_INVALID: { statusCode: 401, status: 401, message: "Invalid device credentials", severity: "warning" },
  DEVICE_CREDENTIALS_REQUIRED: { statusCode: 401, status: 401, message: "Device key is required", severity: "notice" },

  AUTH_FORBIDDEN: { statusCode: 403, status: 403, message: "You do not have permission", severity: "warning" },
  FORBIDDEN: { statusCode: 403, status: 403, message: "You do not have permission to do this", severity: "warning" },
  FORBIDDEN_ROLE: { statusCode: 403, status: 403, message: "Insufficient role permissions", severity: "warning" },
  FORBIDDEN_TENANT_SCOPE: { statusCode: 403, status: 403, message: "Conflicting tenant scope rejected", severity: "warning" },
  TENANT_ACCESS_DENIED: { statusCode: 403, status: 403, message: "Access to this café is not allowed", severity: "warning" },
  TENANT_CANCELLED: { statusCode: 403, status: 403, message: "Tenant subscription is cancelled", severity: "notice" },
  ACCOUNT_INACTIVE: { statusCode: 403, status: 403, message: "User account is not active", severity: "notice" },
  PLAN_READ_ONLY: { statusCode: 403, status: 403, message: "Subscription is currently read-only", severity: "notice" },
  PLAN_LIMIT_REACHED: { statusCode: 403, status: 403, message: "Plan limit reached", severity: "notice" },
  CLIENT_PRICING_DISABLED_IN_PRODUCTION: { statusCode: 403, status: 403, message: "Client-supplied pricing is disabled in production", severity: "warning" },
  UNVERIFIED_DIGITAL_SETTLEMENT_BLOCKED: { statusCode: 403, status: 403, message: "Unverified digital settlement is blocked in production", severity: "warning" },
  CORS_FORBIDDEN: { statusCode: 403, status: 403, message: "Origin not allowed by CORS", severity: "warning" },
  SUBSCRIPTION_INACTIVE: { statusCode: 402, status: 402, message: "Subscription is inactive", severity: "notice" },

  // 404 Not Found
  RESOURCE_NOT_FOUND: { statusCode: 404, status: 404, message: "Resource not found", severity: "info" },
  NOT_FOUND: { statusCode: 404, status: 404, message: "Resource not found", severity: "info" },
  ROUTE_NOT_FOUND: { statusCode: 404, status: 404, message: "Route not found", severity: "info" },
  USER_NOT_FOUND: { statusCode: 404, status: 404, message: "User not found", severity: "info" },
  TENANT_NOT_FOUND: { statusCode: 404, status: 404, message: "Café not found", severity: "info" },
  OUTLET_NOT_FOUND: { statusCode: 404, status: 404, message: "Outlet not found", severity: "info" },
  STAFF_NOT_FOUND: { statusCode: 404, status: 404, message: "Staff member not found", severity: "info" },
  DEVICE_NOT_FOUND: { statusCode: 404, status: 404, message: "Device not found", severity: "info" },
  MENU_ITEM_NOT_FOUND: { statusCode: 404, status: 404, message: "Menu item not found", severity: "info" },
  CATEGORY_NOT_FOUND: { statusCode: 404, status: 404, message: "Menu category not found", severity: "info" },
  MODIFIER_GROUP_NOT_FOUND: { statusCode: 404, status: 404, message: "Modifier group not found", severity: "info" },
  QUOTE_NOT_FOUND: { statusCode: 404, status: 404, message: "Price quote not found", severity: "info" },
  ORDER_NOT_FOUND: { statusCode: 404, status: 404, message: "Order not found", severity: "info" },
  TABLE_NOT_FOUND: { statusCode: 404, status: 404, message: "Table not found", severity: "info" },
  SHIFT_NOT_FOUND: { statusCode: 404, status: 404, message: "No open shift found", severity: "info" },

  // 409 Conflict
  RESOURCE_ALREADY_EXISTS: { statusCode: 409, status: 409, message: "Resource already exists", severity: "notice" },
  CONFLICT: { statusCode: 409, status: 409, message: "Resource already exists", severity: "notice" },
  USER_ALREADY_EXISTS: { statusCode: 409, status: 409, message: "User already exists", severity: "notice" },
  EMAIL_ALREADY_EXISTS: { statusCode: 409, status: 409, message: "Email is already registered", severity: "notice" },
  EMAIL_CONFLICT: { statusCode: 409, status: 409, message: "A user with this email already exists", severity: "notice" },
  SLUG_ALREADY_EXISTS: { statusCode: 409, status: 409, message: "Slug is already in use", severity: "notice" },
  TABLE_OCCUPIED: { statusCode: 409, status: 409, message: "Table is already occupied", severity: "notice" },
  ORDER_ALREADY_CLOSED: { statusCode: 409, status: 409, message: "Order is already closed", severity: "notice" },
  ORDER_ALREADY_FINALIZED: { statusCode: 409, status: 409, message: "Order is already finalized", severity: "notice" },
  SHIFT_ALREADY_OPEN: { statusCode: 409, status: 409, message: "You already have an open shift", severity: "notice" },
  DUPLICATE_REQUEST: { statusCode: 409, status: 409, message: "Duplicate request", severity: "notice" },
  IDEMPOTENCY_CONFLICT: { statusCode: 409, status: 409, message: "Idempotency key reused with different payload", severity: "warning" },
  CATALOG_VERSION_CONFLICT: { statusCode: 409, status: 409, message: "Catalog version conflict; please refresh", severity: "notice" },
  PRICE_MISMATCH: { statusCode: 409, status: 409, message: "Item pricing changed since quote; please reconfirm", severity: "notice" },
  QUOTE_EXPIRED: { statusCode: 409, status: 409, message: "Price quote has expired; please refresh quote", severity: "notice" },
  VERSION_CONFLICT: { statusCode: 409, status: 409, message: "Order was modified concurrently; please refresh", severity: "notice" },
  INVALID_ORDER_TRANSITION: { statusCode: 409, status: 409, message: "Invalid order state transition", severity: "notice" },
  SERIALIZATION_CONFLICT: { statusCode: 409, status: 409, message: "Concurrent transaction conflict; please retry", severity: "warning" },
  SYNC_CONFLICT: { statusCode: 409, status: 409, message: "Sync conflict detected", severity: "warning" },

  // 422 Business Rules & Domain Validation
  PAYMENT_FAILED: { statusCode: 402, status: 402, message: "Payment failed", severity: "warning" },
  PAYMENT_AMOUNT_MISMATCH: { statusCode: 422, status: 422, message: "Payment amount does not match order total", severity: "warning" },
  PAYMENT_ALREADY_RECORDED: { statusCode: 409, status: 409, message: "Payment is already recorded", severity: "notice" },
  PAYMENT_ALREADY_SETTLED: { statusCode: 409, status: 409, message: "Payment or bill is already settled", severity: "notice" },
  PAYMENT_PENDING: { statusCode: 409, status: 409, message: "Payment verification is pending", severity: "notice" },
  INVALID_PAYMENT_TRANSITION: { statusCode: 409, status: 409, message: "Invalid payment state transition", severity: "notice" },
  BILL_VERSION_CONFLICT: { statusCode: 409, status: 409, message: "Bill was modified concurrently", severity: "notice" },
  DUPLICATE_MANUAL_REFERENCE: { statusCode: 409, status: 409, message: "Manual terminal reference already recorded", severity: "warning" },
  SHIFT_CLOSED: { statusCode: 409, status: 409, message: "Shift is already closed", severity: "notice" },
  INSUFFICIENT_CASH_TENDERED: { statusCode: 422, status: 422, message: "Tendered cash is less than payable amount", severity: "notice" },
  REFUND_LIMIT_EXCEEDED: { statusCode: 422, status: 422, message: "Refund exceeds remaining refundable amount", severity: "warning" },
  PROVIDER_NOT_CONFIGURED: { statusCode: 422, status: 422, message: "Payment provider is not configured for this outlet", severity: "notice" },
  PROVIDER_NOT_QUALIFIED: { statusCode: 403, status: 403, message: "Payment provider capability is not qualified", severity: "warning" },
  MANAGER_APPROVAL_REQUIRED: { statusCode: 403, status: 403, message: "Manager approval is required for this operation", severity: "warning" },
  PLAN_FEATURE_LOCKED: { statusCode: 403, status: 403, message: "Feature is locked by current subscription plan", severity: "notice" },
  BLOCKED_EXTERNAL: { statusCode: 503, status: 503, message: "External provider integration requires official enrollment/sandbox", severity: "warning" },
  INSUFFICIENT_STOCK: { statusCode: 422, status: 422, message: "Insufficient stock", severity: "notice" },
  ITEM_UNAVAILABLE: { statusCode: 422, status: 422, message: "Menu item is unavailable", severity: "notice" },
  INVALID_VARIANT: { statusCode: 422, status: 422, message: "Invalid or unavailable item variant", severity: "notice" },
  INVALID_MODIFIER: { statusCode: 422, status: 422, message: "Invalid or unavailable modifier option", severity: "notice" },
  MODIFIER_LIMIT_EXCEEDED: { statusCode: 422, status: 422, message: "Modifier selection violates min/max rules", severity: "notice" },
  INVALID_MONEY_FORMAT: { statusCode: 422, status: 422, message: "Invalid monetary paisa string", severity: "notice" },
  UNSUPPORTED_TAX_MODE: { statusCode: 422, status: 422, message: "Unsupported tax mode", severity: "notice" },
  DISCOUNT_LIMIT_EXCEEDED: { statusCode: 403, status: 403, message: "Discount exceeds authorized role limit", severity: "warning" },
  SHIFT_REQUIRED: { statusCode: 403, status: 403, message: "An open shift is required for POS order operations", severity: "notice" },

  // 429 Rate Limit
  RATE_LIMIT_EXCEEDED: { statusCode: 429, status: 429, message: "Too many requests", severity: "warning" },
  RATE_LIMITED: { statusCode: 429, status: 429, message: "Too many requests, try again later", severity: "warning" },
  PIN_LOCKED: { statusCode: 429, status: 429, message: "PIN login temporarily locked due to failed attempts", severity: "warning" },

  // 5xx Server & Database
  INTERNAL_SERVER_ERROR: { statusCode: 500, status: 500, message: "Something went wrong", severity: "error" },
  INTERNAL_ERROR: { statusCode: 500, status: 500, message: "Something went wrong", severity: "error" },
  DATABASE_ERROR: { statusCode: 500, status: 500, message: "Database operation failed", severity: "error" },
  BAD_GATEWAY: { statusCode: 502, status: 502, message: "Upstream gateway error", severity: "error" },
  SERVICE_UNAVAILABLE: { statusCode: 503, status: 503, message: "Service temporarily unavailable", severity: "error" },
  RATE_LIMITER_UNAVAILABLE: { statusCode: 503, status: 503, message: "Rate limiting service unavailable", severity: "error" },
} as const satisfies Record<string, ErrorCodeDefinition>;

export type ErrorCode = keyof typeof ERROR_CODE_MAP;

export const ERROR_CODES = ERROR_CODE_MAP;

export function getErrorCodeDefinition(code: string): ErrorCodeDefinition {
  if (code in ERROR_CODE_MAP) {
    return ERROR_CODE_MAP[code as ErrorCode];
  }
  return ERROR_CODE_MAP.INTERNAL_SERVER_ERROR;
}
