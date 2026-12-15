import { createHash } from "node:crypto";

export const SEED_PREFIX = "brz-seed";

/**
 * Deterministic UUID v4-formatted identifier derived from SHA-256 of namespace + key.
 * Guarantees idempotent batch inserts across repeated runs without random collisions.
 */
export function deterministicUuid(namespace: string, key: string | number): string {
  const hash = createHash("sha256")
    .update(`${SEED_PREFIX}:${namespace}:${String(key)}`)
    .digest("hex");
  const p1 = hash.slice(0, 8);
  const p2 = hash.slice(8, 12);
  const p3 = `4${hash.slice(13, 16)}`;
  const v = (parseInt(hash.slice(16, 18), 16) & 0x3f) | 0x80;
  const p4 = `${v.toString(16).padStart(2, "0")}${hash.slice(18, 20)}`;
  const p5 = hash.slice(20, 32);
  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
}

export function seedSlug(kind: string, key: string | number): string {
  return `${SEED_PREFIX}-${kind}-${String(key)}`;
}

export async function insertInChunks<T>(
  items: readonly T[],
  batchSize: number,
  inserter: (chunk: T[]) => Promise<unknown>,
): Promise<void> {
  for (let i = 0; i < items.length; i += batchSize) {
    const chunk = items.slice(i, i + batchSize);
    if (chunk.length > 0) {
      await inserter(chunk);
    }
  }
}
