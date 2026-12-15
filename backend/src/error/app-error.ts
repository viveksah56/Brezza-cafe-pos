import { ERROR_CODE_MAP, type ErrorCode } from "@/error/error-code.js";

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface AppErrorOptions {
  message?: string;
  details?: unknown;
  errors?: ApiFieldError[];
  cause?: unknown;
}

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly status: number;
  public readonly details?: unknown;
  public readonly errors: ApiFieldError[];

  constructor(code: ErrorCode, options?: AppErrorOptions);
  constructor(message: string, statusCode: number, code?: string, errors?: ApiFieldError[]);
  constructor(
    codeOrMessage: ErrorCode | string,
    statusOrOptions: number | AppErrorOptions = {},
    legacyCode?: string,
    legacyErrors?: ApiFieldError[],
  ) {
    if (typeof statusOrOptions === "number") {
      super(codeOrMessage);
      this.name = "AppError";
      this.statusCode = statusOrOptions;
      this.status = statusOrOptions;
      this.code = legacyCode ?? defaultCodeForStatus(statusOrOptions);
      this.errors = legacyErrors ?? [];
    } else {
      const def =
        ERROR_CODE_MAP[codeOrMessage as ErrorCode] ??
        ERROR_CODE_MAP.INTERNAL_SERVER_ERROR;
      super(statusOrOptions.message ?? def.message, {
        cause: statusOrOptions.cause,
      });
      this.name = "AppError";
      this.code = codeOrMessage;
      this.statusCode = def.statusCode;
      this.status = def.statusCode;
      this.details = statusOrOptions.details;
      this.errors = statusOrOptions.errors ?? [];
    }
    Error.captureStackTrace?.(this, AppError);
  }
}

function defaultCodeForStatus(statusCode: number): ErrorCode {
  switch (statusCode) {
    case 400:
      return "INVALID_REQUEST";
    case 401:
      return "AUTH_UNAUTHORIZED";
    case 403:
      return "AUTH_FORBIDDEN";
    case 404:
      return "RESOURCE_NOT_FOUND";
    case 409:
      return "RESOURCE_ALREADY_EXISTS";
    case 422:
      return "VALIDATION_ERROR";
    case 429:
      return "RATE_LIMIT_EXCEEDED";
    case 502:
      return "BAD_GATEWAY";
    case 503:
      return "SERVICE_UNAVAILABLE";
    default:
      return "INTERNAL_SERVER_ERROR";
  }
}

export const isAppError = (error: unknown): error is AppError =>
  error instanceof AppError;
