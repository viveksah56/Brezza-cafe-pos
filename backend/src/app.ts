import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";
import { standardizeApiResponseMiddleware } from "@/lib/api-response.js";
import { errorHandlerMiddleware } from "@/middleware/error.middleware.js";
import { notFoundMiddleware } from "@/middleware/not-found.middleware.js";
import {
  createDurableRateLimiter,
  helmetMiddleware,
  requestContextMiddleware,
} from "@/middleware/security.middleware.js";
import routesConfig from "@/routes/routes.config.js";
import { healthRouter } from "@/routes/health.routes.js";

export const app = express();

// Explicit trust proxy setting (never unconditional true)
if (env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
} else if (env.TRUST_PROXY === "false") {
  app.set("trust proxy", false);
} else {
  const hops = Number(env.TRUST_PROXY);
  app.set("trust proxy", Number.isFinite(hops) ? hops : env.TRUST_PROXY);
}

app.disable("x-powered-by");
app.use(requestContextMiddleware);
app.use(helmetMiddleware);

const allowedOrigins = env.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0 && origin !== "*");

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowlist =
        allowedOrigins.length > 0 ? allowedOrigins : [env.FRONTEND_URL];
      if (allowlist.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError("Origin not allowed by CORS", 403, "CORS_FORBIDDEN"));
    },
    credentials: true,
  }),
);

app.use(cookieParser());
// Scoped 8MB JSON limit exclusively for Cloudinary base64 image uploads; keep 256kb globally
app.use("/api/v1/tenant/media/upload", express.json({ limit: "8mb" }));
app.use(express.json({ limit: "256kb" }));
app.use(standardizeApiResponseMiddleware);

// Durable rate limiters on sensitive auth endpoints
app.use(
  "/api/v1/auth/login",
  createDurableRateLimiter({
    keyPrefix: "auth_login",
    windowMs: 15 * 60 * 1000,
    maxHits: 20,
    identifierFromRequest: (req) =>
      typeof req.body?.email === "string" ? req.body.email : undefined,
  }),
);

app.use(
  "/api/v1/auth/pin-login",
  createDurableRateLimiter({
    keyPrefix: "auth_pin",
    windowMs: 15 * 60 * 1000,
    maxHits: 25,
    identifierFromRequest: (req) =>
      typeof req.body?.deviceSlug === "string" && typeof req.body?.userSlug === "string"
        ? `${req.body.deviceSlug}:${req.body.userSlug}`
        : undefined,
  }),
);

app.use(
  "/api/v1/auth/refresh",
  createDurableRateLimiter({
    keyPrefix: "auth_refresh",
    windowMs: 5 * 60 * 1000,
    maxHits: 60,
  }),
);

app.use("/health", healthRouter);
app.use("/api/v1", routesConfig);

app.use(notFoundMiddleware);
app.use(errorHandlerMiddleware);
