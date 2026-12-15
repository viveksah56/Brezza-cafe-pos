/**
 * Centralized typed frontend environment configuration.
 * Only explicitly approved public `VITE_*` variables from root `.env` are exposed.
 * NEVER expose database credentials, JWT secrets, encryption keys, or merchant secrets here.
 */

export const frontendEnv = {
  apiUrl:
    (import.meta.env.VITE_API_URL as string | undefined)?.trim() ||
    "http://localhost:8000/api/v1",
  appName:
    (import.meta.env.VITE_APP_NAME as string | undefined)?.trim() ||
    "Brezza Café POS",
  sentryDsn:
    (import.meta.env.VITE_SENTRY_DSN as string | undefined)?.trim() || "",
  isProd: import.meta.env.PROD,
  isDev: import.meta.env.DEV,
} as const;
