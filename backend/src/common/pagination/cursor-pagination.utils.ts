import { AppError } from "@/error/app-error.js";
import type { CursorPaginationMeta } from "./pagination.types.js";

export interface CursorPayload {
  id: string;
  ts?: string;
}

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

export function decodeCursor(cursor: string): CursorPayload {
  try {
    const raw = Buffer.from(cursor, "base64url").toString("utf8");
    const parsed = JSON.parse(raw) as Partial<CursorPayload>;
    if (!parsed || typeof parsed.id !== "string" || parsed.id.length === 0) {
      throw new Error("Invalid cursor id");
    }
    return {
      id: parsed.id,
      ...(typeof parsed.ts === "string" ? { ts: parsed.ts } : {}),
    };
  } catch {
    throw new AppError("Invalid pagination cursor", 400, "INVALID_CURSOR");
  }
}

/**
 * Slices a `take: limit + 1` result set and returns `{ items, meta }`.
 */
export function buildCursorPage<T>(
  rows: T[],
  limit: number,
  getCursorPayload: (row: T) => CursorPayload,
): { items: T[]; meta: CursorPaginationMeta } {
  const hasNextPage = rows.length > limit;
  const items = hasNextPage ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  return {
    items,
    meta: {
      limit,
      nextCursor: hasNextPage && last ? encodeCursor(getCursorPayload(last)) : null,
      hasNextPage,
    },
  };
}
