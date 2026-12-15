import { randomBytes } from "node:crypto";

/**
 * Converts arbitrary text into a URL-safe lowercase kebab-case slug.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Generates a unique, URL-safe slug with an optional human-readable label.
 * Example: generateSlug("aud", "order.void") -> "aud-order-void-k9x2m8p1"
 */
export function generateSlug(prefix: string, label?: string): string {
  const token = randomBytes(4).toString("hex");
  const basePrefix = slugify(prefix);
  const baseLabel = label ? slugify(label) : "";

  if (baseLabel) {
    return `${basePrefix}-${baseLabel}-${token}`;
  }
  return `${basePrefix}-${token}`;
}
