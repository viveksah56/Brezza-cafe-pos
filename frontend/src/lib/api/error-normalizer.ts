import { type ApiFieldError, isApiError } from "./api-error";

export type NormalizedErrorKind =
  | "validation"
  | "unauthorized"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "payload_too_large"
  | "rate_limited"
  | "server"
  | "gateway"
  | "timeout"
  | "offline"
  | "network"
  | "cancelled"
  | "unknown";

export interface NormalizedAppError {
  kind: NormalizedErrorKind;
  statusCode?: number;
  title: string;
  titleNe: string;
  message: string;
  messageNe: string;
  isRetryable: boolean;
  requiresReauth: boolean;
  fieldErrors: ApiFieldError[];
  requestId?: string;
}

const SENSITIVE_PATTERNS =
  /(prisma|postgresql|syntax error|select\s+.*from|stack|at\s+\S+\s+\(|econnrefused|password|secret|token)/i;

function sanitizeMessage(raw: string | undefined, fallback: string): string {
  if (!raw || !raw.trim()) return fallback;
  if (SENSITIVE_PATTERNS.test(raw) || raw.length > 260) {
    return fallback;
  }
  return raw.trim();
}

export function normalizeAppError(error: unknown): NormalizedAppError {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      kind: "offline",
      title: "You are offline",
      titleNe: "तपाईं अफलाइन हुनुहुन्छ",
      message: "Check your internet connection. Committed cash orders remain safe in your local queue.",
      messageNe: "इन्टरनेट जडान जाँच गर्नुहोस्। सुरक्षित गरिएका नगद अर्डरहरू स्थानीय क्युमा सुरक्षित छन्।",
      isRetryable: true,
      requiresReauth: false,
      fieldErrors: [],
    };
  }

  // Request cancellation (AbortController / Axios cancel)
  if (
    error &&
    typeof error === "object" &&
    (("name" in error && (error.name === "CanceledError" || error.name === "AbortError")) ||
      ("code" in error && error.code === "ERR_CANCELED"))
  ) {
    return {
      kind: "cancelled",
      title: "Request cancelled",
      titleNe: "अनुरोध रद्द गरियो",
      message: "The previous request was superseded or cancelled.",
      messageNe: "अघिल्लो अनुरोध रद्द गरियो।",
      isRetryable: false,
      requiresReauth: false,
      fieldErrors: [],
    };
  }

  // Timeout detection
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")
  ) {
    return {
      kind: "timeout",
      title: "Request timed out",
      titleNe: "अनुरोध समय समाप्त भयो",
      message:
        "The server took too long to respond. For digital payments, verify status before retrying.",
      messageNe:
        "सर्भरबाट प्रतिक्रिया आउन ढिलो भयो। डिजिटल भुक्तानीको हकमा पुनः प्रयास गर्नुअघि स्थिति जाँच गर्नुहोस्।",
      isRetryable: true,
      requiresReauth: false,
      fieldErrors: [],
    };
  }

  // Network failure without response
  if (
    error &&
    typeof error === "object" &&
    "code" in error &&
    error.code === "ERR_NETWORK"
  ) {
    return {
      kind: "network",
      title: "Connection unavailable",
      titleNe: "जडान उपलब्ध छैन",
      message: "Unable to reach the Brezza server. Please verify connectivity and retry.",
      messageNe: "Brezza सर्भरमा जडान हुन सकेन। कृपया नेटवर्क जाँच गरी पुनः प्रयास गर्नुहोस्।",
      isRetryable: true,
      requiresReauth: false,
      fieldErrors: [],
    };
  }

  if (isApiError(error)) {
    const status = error.statusCode ?? error.status;
    const fieldErrors = error.errors ?? [];
    const reqId = error.requestId;

    switch (status) {
      case 400:
      case 422:
        return {
          kind: "validation",
          statusCode: status,
          title: status === 422 ? "Validation error" : "Invalid request",
          titleNe: "मान्यता त्रुटि",
          message: sanitizeMessage(error.message, "Please review the highlighted fields and try again."),
          messageNe: "कृपया फारमका विवरणहरू जाँच गरी पुनः प्रयास गर्नुहोस्।",
          isRetryable: false,
          requiresReauth: false,
          fieldErrors,
          requestId: reqId,
        };
      case 401:
        return {
          kind: "unauthorized",
          statusCode: 401,
          title: "Session expired",
          titleNe: "सत्र समाप्त भयो",
          message: "Please sign in again to continue.",
          messageNe: "जारी राख्न कृपया पुनः लग-इन गर्नुहोस्।",
          isRetryable: false,
          requiresReauth: true,
          fieldErrors: [],
          requestId: reqId,
        };
      case 403:
        return {
          kind: "forbidden",
          statusCode: 403,
          title: "Permission denied",
          titleNe: "अनुमति अस्वीकृत",
          message: sanitizeMessage(
            error.message,
            "Your role or subscription plan does not allow this action.",
          ),
          messageNe: "तपाईंको भूमिका वा सदस्यता योजनाले यो कार्य अनुमति दिँदैन।",
          isRetryable: false,
          requiresReauth: false,
          fieldErrors: [],
          requestId: reqId,
        };
      case 404:
        return {
          kind: "not_found",
          statusCode: 404,
          title: "Not found",
          titleNe: "फेला परेन",
          message: sanitizeMessage(error.message, "The requested record could not be found."),
          messageNe: "अनुरोध गरिएको विवरण फेला परेन।",
          isRetryable: false,
          requiresReauth: false,
          fieldErrors: [],
          requestId: reqId,
        };
      case 409:
        return {
          kind: "conflict",
          statusCode: 409,
          title: "Conflict detected",
          titleNe: "द्वन्द्व फेला पर्यो",
          message: sanitizeMessage(
            error.message,
            "This record was updated elsewhere or is in an incompatible state. Refresh and review.",
          ),
          messageNe: "यो विवरण अन्यत्र परिवर्तन भएको छ। कृपया रिफ्रेस गरी पुनः जाँच गर्नुहोस्।",
          isRetryable: true,
          requiresReauth: false,
          fieldErrors,
          requestId: reqId,
        };
      case 413:
        return {
          kind: "payload_too_large",
          statusCode: 413,
          title: "File or request too large",
          titleNe: "फाइल धेरै ठूलो छ",
          message: "Reduce the file size (maximum 5 MB for images) and try again.",
          messageNe: "फाइलको आकार घटाउनुहोस् (तस्बिर अधिकतम 5 MB) र पुनः प्रयास गर्नुहोस्।",
          isRetryable: false,
          requiresReauth: false,
          fieldErrors: [],
          requestId: reqId,
        };
      case 429:
        return {
          kind: "rate_limited",
          statusCode: 429,
          title: "Too many requests",
          titleNe: "धेरै अनुरोधहरू",
          message: "Please wait a moment before trying again.",
          messageNe: "कृपया केही क्षण पर्खेर पुनः प्रयास गर्नुहोस्।",
          isRetryable: true,
          requiresReauth: false,
          fieldErrors: [],
          requestId: reqId,
        };
      case 502:
      case 503:
      case 504:
        return {
          kind: "gateway",
          statusCode: status,
          title: "Service temporarily unavailable",
          titleNe: "सेवा अस्थायी रूपमा अनुपलब्ध",
          message:
            "Upstream service or payment gateway is temporarily unreachable. Please retry shortly.",
          messageNe: "सेवा वा भुक्तानी गेटवे अस्थायी रूपमा उपलब्ध छैन। कृपया एकछिनपछि प्रयास गर्नुहोस्।",
          isRetryable: true,
          requiresReauth: false,
          fieldErrors: [],
          requestId: reqId,
        };
      default:
        if (status && status >= 500) {
          return {
            kind: "server",
            statusCode: status,
            title: "Unexpected server error",
            titleNe: "सर्भर त्रुटि",
            message: "Something went wrong on our side. Please retry or contact support.",
            messageNe: "सर्भरमा समस्या आयो। कृपया पुनः प्रयास गर्नुहोस्।",
            isRetryable: true,
            requiresReauth: false,
            fieldErrors: [],
            requestId: reqId,
          };
        }
        return {
          kind: "unknown",
          statusCode: status,
          title: "Request could not be completed",
          titleNe: "अनुरोध पूरा हुन सकेन",
          message: sanitizeMessage(error.message, "An unexpected error occurred."),
          messageNe: "अपेक्षित नभएको त्रुटि आयो।",
          isRetryable: true,
          requiresReauth: false,
          fieldErrors,
          requestId: reqId,
        };
    }
  }

  const rawMsg =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? error.message
        : undefined;

  return {
    kind: "unknown",
    title: "Unable to complete request",
    titleNe: "अनुरोध पूरा हुन सकेन",
    message: sanitizeMessage(rawMsg, "An unexpected error occurred. Please try again."),
    messageNe: "अपेक्षित नभएको त्रुटि आयो। कृपया पुनः प्रयास गर्नुहोस्।",
    isRetryable: true,
    requiresReauth: false,
    fieldErrors: [],
  };
}
