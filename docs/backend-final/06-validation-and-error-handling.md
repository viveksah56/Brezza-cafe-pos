# 06 — Validation & Error Handling

- **Runtime Validation:** Strict Zod v4 schemas across request bodies, path params, query params, pagination bounds, enums, BigInt monetary strings, and environment config (`backend/src/config/env.ts`).
- **Centralized Error Middleware:** `notFoundMiddleware` + `errorHandlerMiddleware` in `backend/src/app.ts` map `AppError`, Zod validation errors (`422`), authentication (`401`), authorization (`403`), and unexpected errors (`500`) into safe client responses without leaking stack traces, SQL details, or secrets.
- **Financial Uncertainty:** Uncertain provider outcomes route to `UNKNOWN` / `PENDING_VERIFICATION` rather than false failure or false success (`tests/unit/payment/payment-orchestration.test.ts` — PASS).
