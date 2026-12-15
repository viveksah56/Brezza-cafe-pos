import crypto from "node:crypto";
import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";

function getEncryptionKey(): Buffer {
  const raw = env.MERCHANT_SECRET_KEY;
  if (raw && raw.length >= 32) {
    return crypto.createHash("sha256").update(raw, "utf8").digest();
  }
  if (env.NODE_ENV === "production") {
    throw new AppError(
      "MERCHANT_SECRET_KEY is not configured in production",
      500,
      "INTERNAL_SERVER_ERROR",
    );
  }
  // Non-production dev/test deterministic key derivation from JWT_ACCESS_SECRET
  return crypto
    .createHash("sha256")
    .update(`dev-merchant-key:${env.JWT_ACCESS_SECRET}`, "utf8")
    .digest();
}

export interface SecretAadContext {
  tenantId: string;
  configId: string;
  provider: string;
  environment: string;
  secretVersion: number;
}

function buildAad(ctx: SecretAadContext): Buffer {
  return Buffer.from(
    `${ctx.tenantId}:${ctx.configId}:${ctx.provider}:${ctx.environment}:v${ctx.secretVersion}`,
    "utf8",
  );
}

export function encryptMerchantSecrets(
  secrets: Record<string, string>,
  ctx: SecretAadContext,
): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(buildAad(ctx));
  const plaintext = Buffer.from(JSON.stringify(secrets), "utf8");
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

export function decryptMerchantSecrets(
  payload: string,
  ctx: SecretAadContext,
): Record<string, string> {
  const parts = payload.split(":");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new AppError("Malformed encrypted merchant secret", 500, "INTERNAL_SERVER_ERROR");
  }
  const iv = Buffer.from(parts[1]!, "base64");
  const tag = Buffer.from(parts[2]!, "base64");
  const ciphertext = Buffer.from(parts[3]!, "base64");
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(buildAad(ctx));
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return JSON.parse(decrypted.toString("utf8")) as Record<string, string>;
}

export function maskSecretIdentifier(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed.length <= 4) return "****";
  return `${"*".repeat(Math.min(8, trimmed.length - 4))}${trimmed.slice(-4)}`;
}
