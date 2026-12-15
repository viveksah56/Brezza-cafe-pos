import "./load-root-env.js";
import { z } from "zod";

const booleanFlag = z
  .enum(["true", "false", "1", "0"])
  .optional()
  .transform((val) => val === "true" || val === "1");

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    TRUST_PROXY: z.string().default("false"),
    CORS_ORIGIN: z.string().default("http://localhost:5173"),
    FRONTEND_URL: z.string().default("http://localhost:5173"),
    DATABASE_URL: z.string().url(),
    DATABASE_POOL_MAX: z.coerce.number().int().min(2).max(200).default(20),
    DATABASE_CONNECT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(5000),
    DATABASE_IDLE_TIMEOUT_MS: z.coerce.number().int().min(5000).max(300000).default(30000),
    DATABASE_STATEMENT_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(15000),
    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_REFRESH_SECRET: z.string().min(32),
    JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
    JWT_REFRESH_EXPIRES_IN: z.string().default("30d"),
    JWT_ISSUER: z.string().min(1).default("chiyapos-api"),
    JWT_AUDIENCE: z.string().min(1).default("chiyapos-clients"),
    PIN_PEPPER: z.string().optional().default(""),
    MERCHANT_SECRET_KEY: z.string().optional().default(""),
    APP_VERSION: z.string().default("1.0.0"),
    APP_TIMEZONE: z.string().default("Asia/Kathmandu"),
    LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
    SENTRY_DSN: z.string().url().optional().or(z.literal("")).default(""),
    SENTRY_ENVIRONMENT: z.string().optional().default(""),
    SENTRY_RELEASE: z.string().optional().default(""),
    CLOUDINARY_CLOUD_NAME: z.string().optional().default(""),
    CLOUDINARY_API_KEY: z.string().optional().default(""),
    CLOUDINARY_API_SECRET: z.string().optional().default(""),
    CLOUDINARY_UPLOAD_FOLDER: z.string().default("brezza-cafe-pos"),
    SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(10000),
    RATE_LIMIT_FAIL_CLOSED_IN_PROD: booleanFlag.default(true),
    ALLOW_UNSAFE_LOCAL_PRICING: booleanFlag.default(false),
    ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT: booleanFlag.default(false),
    FEATURE_LOYALTY_ENABLED: booleanFlag.default(true),
    FEATURE_OFFLINE_SYNC_ENABLED: booleanFlag.default(true),
    FEATURE_DIGITAL_PAYMENTS_ENABLED: booleanFlag.default(true),
    FEATURE_MULTI_OUTLET_ENABLED: booleanFlag.default(true),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === "production") {
      if (data.CORS_ORIGIN.includes("*")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["CORS_ORIGIN"],
          message: "Wildcard CORS_ORIGIN is forbidden in production",
        });
      }
      if (data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["JWT_REFRESH_SECRET"],
          message: "JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be distinct in production",
        });
      }
      if (data.ALLOW_UNSAFE_LOCAL_PRICING || data.ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["ALLOW_UNSAFE_LOCAL_PRICING"],
          message: "Unsafe local pricing and unverified digital settlement bypasses are forbidden in production",
        });
      }
      if (!data.MERCHANT_SECRET_KEY || data.MERCHANT_SECRET_KEY.length < 32) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["MERCHANT_SECRET_KEY"],
          message: "MERCHANT_SECRET_KEY (>= 32 chars) is required in production",
        });
      }
      if (
        data.DATABASE_URL.includes("chiyapos_runtime_local_pw") ||
        data.DATABASE_URL.includes("postgres_ci_password") ||
        data.DATABASE_URL.includes("changeme")
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["DATABASE_URL"],
          message: "Default/placeholder database credentials are forbidden in production",
        });
      }
    }
  });

export const env = envSchema.parse(process.env);
