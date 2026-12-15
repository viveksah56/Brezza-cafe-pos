import crypto from "node:crypto";
import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";

export type CloudinaryMediaCategory = "logo" | "menu" | "avatar";

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

const ALLOWED_MIME_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME.trim() &&
      env.CLOUDINARY_API_KEY.trim() &&
      env.CLOUDINARY_API_SECRET.trim(),
  );
}

/**
 * Computes Cloudinary's official SHA-1 signed upload signature.
 * Parameters are sorted alphabetically, joined with '&', suffixed with apiSecret, and SHA-1 hashed.
 */
export function signCloudinaryParams(
  params: Record<string, string | number>,
  apiSecret: string,
): string {
  const canonical = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return crypto
    .createHash("sha1")
    .update(`${canonical}${apiSecret}`)
    .digest("hex");
}

export function validateImageDataUri(dataUri: string): {
  mimeType: string;
  byteLength: number;
} {
  const match = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(
    dataUri.trim(),
  );
  if (!match || !match[1] || !match[2]) {
    throw new AppError(
      "Invalid image format. Provide a base64-encoded PNG, JPEG, or WebP data URI.",
      400,
      "INVALID_IMAGE_DATA_URI",
    );
  }
  const mimeType = match[1].toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new AppError(
      `Unsupported image type "${mimeType}". Only PNG, JPEG, and WebP images are allowed.`,
      400,
      "UNSUPPORTED_IMAGE_MIME",
    );
  }
  const base64Body = match[2].replace(/\s+/g, "");
  const byteLength = Buffer.from(base64Body, "base64").byteLength;
  if (byteLength === 0 || byteLength > MAX_IMAGE_BYTES) {
    throw new AppError(
      "Image must be between 1 byte and 5 MB.",
      400,
      "IMAGE_SIZE_EXCEEDED",
    );
  }
  return { mimeType, byteLength };
}

export async function uploadTenantImageToCloudinary(params: {
  tenantSlug: string;
  category: CloudinaryMediaCategory;
  imageDataUri: string;
}): Promise<CloudinaryUploadResult> {
  validateImageDataUri(params.imageDataUri);

  if (!isCloudinaryConfigured()) {
    throw new AppError(
      "Cloudinary image storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in root .env.",
      503,
      "CLOUDINARY_NOT_CONFIGURED",
    );
  }

  const safeTenant = params.tenantSlug.replace(/[^a-z0-9_-]/gi, "").toLowerCase() || "tenant";
  const folder = `${env.CLOUDINARY_UPLOAD_FOLDER.replace(/\/+$/, "")}/${safeTenant}/${params.category}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signCloudinaryParams(
    { folder, timestamp },
    env.CLOUDINARY_API_SECRET,
  );

  const form = new FormData();
  form.append("file", params.imageDataUri);
  form.append("api_key", env.CLOUDINARY_API_KEY);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(env.CLOUDINARY_CLOUD_NAME)}/image/upload`;
  const response = await fetch(endpoint, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(20_000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new AppError(
      `Cloudinary upload failed (${response.status}): ${errText.slice(0, 200)}`,
      502,
      "CLOUDINARY_UPLOAD_FAILED",
    );
  }

  const json = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    format?: string;
    bytes?: number;
  };

  if (!json.secure_url || !json.public_id) {
    throw new AppError(
      "Cloudinary returned an incomplete upload response.",
      502,
      "CLOUDINARY_INVALID_RESPONSE",
    );
  }

  return {
    secureUrl: json.secure_url,
    publicId: json.public_id,
    width: json.width ?? 0,
    height: json.height ?? 0,
    format: json.format ?? "png",
    bytes: json.bytes ?? 0,
  };
}
