import axios, { type AxiosRequestConfig, isAxiosError } from "axios";
import { UNAUTHORIZED_EVENT } from "@/context";
import { frontendEnv } from "@/lib/config/env";
import { ApiError, type ApiResponse } from "./api-error";
import { getFriendlyErrorMessage } from "./error-codes";

export const httpClient = axios.create({
  baseURL: frontendEnv.apiUrl,
  timeout: 15_000,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

httpClient.interceptors.request.use((config) => {
  const method = (config.method ?? "get").toUpperCase();
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const csrf = readCookie("brezza_csrf_token");
    if (csrf) {
      config.headers.set("X-CSRF-Token", csrf);
    }
  }
  return config;
});

interface RetryableRequestConfig extends AxiosRequestConfig {
  _retriedAfterRefresh?: boolean;
}

let refreshPromise: Promise<void> | null = null;

async function refreshSessionSingleFlight(): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = httpClient
      .post("/auth/refresh")
      .then(() => undefined)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

function shouldAttemptRefresh(url: string, status?: number): boolean {
  if (status !== 401) return false;
  return (
    !url.includes("/auth/login") &&
    !url.includes("/auth/pin-login") &&
    !url.includes("/auth/refresh") &&
    !url.includes("/auth/logout")
  );
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (!isAxiosError(error)) {
      return Promise.reject(error);
    }

    const status = error.response?.status;
    const config = (error.config ?? {}) as RetryableRequestConfig;
    const requestUrl = config.url ?? "";

    // Single-flight refresh attempt on expired access token
    if (shouldAttemptRefresh(requestUrl, status) && !config._retriedAfterRefresh) {
      config._retriedAfterRefresh = true;
      try {
        await refreshSessionSingleFlight();
        return httpClient.request(config);
      } catch {
        // Refresh failed; fall through to unauthorized event & ApiError rejection
      }
    }

    if (
      status === 401 &&
      !requestUrl.includes("/auth/login") &&
      !requestUrl.includes("/auth/pin-login") &&
      !requestUrl.includes("/auth/me") &&
      !requestUrl.includes("/auth/refresh") &&
      typeof window !== "undefined"
    ) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    const envelope = error.response?.data as Partial<ApiResponse<unknown>> | undefined;
    const errorCode = envelope?.errorCode ?? null;
    const message = getFriendlyErrorMessage(
      errorCode,
      envelope?.message ?? error.message,
    );

    return Promise.reject(
      new ApiError(message, status, envelope, {
        errorCode,
        errors: Array.isArray(envelope?.errors) ? envelope.errors : [],
        timestamp: envelope?.timestamp,
        path: envelope?.path,
        requestId: envelope?.requestId,
      }),
    );
  },
);
