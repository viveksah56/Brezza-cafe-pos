export const ERROR_CODE_MESSAGES: Record<string, string> = {
  BAD_REQUEST: "The request could not be processed. Please check your input.",
  INVALID_REQUEST: "The request parameters are invalid.",
  INVALID_JSON: "Malformed request payload.",
  VALIDATION_ERROR: "Please check the highlighted fields and try again.",
  VALIDATION_FAILED: "Please check the highlighted fields and try again.",

  AUTH_UNAUTHORIZED: "Please sign in to continue.",
  UNAUTHORIZED: "Please sign in to continue.",
  AUTH_REQUIRED: "Please sign in to continue.",
  AUTH_INVALID_CREDENTIALS: "Invalid email or password.",
  INVALID_CREDENTIALS: "Invalid email or password.",
  AUTH_INVALID: "Invalid authentication credentials.",
  AUTH_TOKEN_EXPIRED: "Your session has expired. Please sign in again.",
  TOKEN_EXPIRED: "Your session has expired. Please sign in again.",
  TOKEN_INVALID: "Your session is invalid. Please sign in again.",
  REFRESH_TOKEN_REUSED: "Session revoked for security. Please sign in again.",
  DEVICE_REVOKED: "This terminal has been revoked. Contact your owner.",
  DEVICE_CREDENTIALS_INVALID: "Invalid terminal credentials.",
  DEVICE_CREDENTIALS_REQUIRED: "Terminal registration key is required.",

  AUTH_FORBIDDEN: "You do not have permission to perform this action.",
  FORBIDDEN: "You do not have permission to perform this action.",
  FORBIDDEN_ROLE: "Your role does not allow this action.",
  FORBIDDEN_TENANT_SCOPE: "Cross-café access is not allowed.",
  TENANT_ACCESS_DENIED: "Access to this café is not allowed.",
  TENANT_CANCELLED: "This café subscription has been cancelled.",
  ACCOUNT_INACTIVE: "This account is inactive. Contact your administrator.",
  PLAN_READ_ONLY: "Your subscription is currently read-only.",
  PLAN_LIMIT_REACHED: "You have reached your current plan limit.",

  RESOURCE_NOT_FOUND: "The requested resource was not found.",
  NOT_FOUND: "The requested resource was not found.",
  ROUTE_NOT_FOUND: "Endpoint not found.",
  USER_NOT_FOUND: "User account not found.",
  TENANT_NOT_FOUND: "Café account not found.",
  OUTLET_NOT_FOUND: "Branch not found.",
  STAFF_NOT_FOUND: "Staff member not found.",
  DEVICE_NOT_FOUND: "Terminal device not found.",
  ORDER_NOT_FOUND: "Order not found.",
  TABLE_NOT_FOUND: "Table not found.",
  SHIFT_NOT_FOUND: "No open shift found.",

  RESOURCE_ALREADY_EXISTS: "This record already exists.",
  CONFLICT: "This record already exists.",
  USER_ALREADY_EXISTS: "A user with these details already exists.",
  EMAIL_ALREADY_EXISTS: "This email address is already registered.",
  EMAIL_CONFLICT: "A user with this email already exists.",
  TABLE_OCCUPIED: "This table is currently occupied.",
  ORDER_ALREADY_FINALIZED: "This order has already been finalized.",
  SHIFT_ALREADY_OPEN: "You already have an open shift.",

  RATE_LIMIT_EXCEEDED: "Too many attempts. Please wait a moment and try again.",
  RATE_LIMITED: "Too many attempts. Please wait a moment and try again.",
  PIN_LOCKED: "PIN login is temporarily locked due to too many failed attempts.",

  INTERNAL_SERVER_ERROR: "Something went wrong on our end. Please try again.",
  INTERNAL_ERROR: "Something went wrong on our end. Please try again.",
  DATABASE_ERROR: "A database error occurred. Please try again.",
  BAD_GATEWAY: "Upstream service error. Please try again.",
  SERVICE_UNAVAILABLE: "Service temporarily unavailable. Please try again.",
};

export function getFriendlyErrorMessage(
  errorCode?: string | null,
  serverMessage?: string | null,
  fallback = "An unexpected error occurred.",
): string {
  if (serverMessage && serverMessage.trim().length > 0) {
    return serverMessage;
  }
  if (errorCode && errorCode in ERROR_CODE_MESSAGES) {
    return ERROR_CODE_MESSAGES[errorCode];
  }
  return fallback;
}
