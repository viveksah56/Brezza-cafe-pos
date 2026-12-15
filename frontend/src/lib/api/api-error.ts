export interface ApiFieldError {
  field: string;
  message: string;
}

export interface PaginationMeta {
  page?: number;
  limit: number;
  total?: number;
  totalPages?: number;
  nextCursor?: string | null;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  statusCode: number;
  message: string;
  data: T;
  errorCode: string | null;
  errors: ApiFieldError[];
  meta: PaginationMeta | null;
  timestamp: string;
  path: string;
  requestId?: string;
}

export class ApiError extends Error {
  readonly status?: number;
  readonly statusCode?: number;
  readonly errorCode?: string | null;
  readonly errors: ApiFieldError[];
  readonly timestamp?: string;
  readonly path?: string;
  readonly requestId?: string;
  readonly data?: unknown;

  constructor(
    message: string,
    statusCode?: number,
    data?: unknown,
    options?: {
      errorCode?: string | null;
      errors?: ApiFieldError[];
      timestamp?: string;
      path?: string;
      requestId?: string;
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = statusCode;
    this.statusCode = statusCode;
    this.data = data;
    this.errorCode = options?.errorCode ?? null;
    this.errors = options?.errors ?? [];
    this.timestamp = options?.timestamp;
    this.path = options?.path;
    this.requestId = options?.requestId;
  }

  getFieldError(field: string): string | undefined {
    return this.errors.find((err) => err.field === field)?.message;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
