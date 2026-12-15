import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  normalizeNepaliDigits,
  normalizeSearchIdentifier,
  normalizeSearchQuery,
  resolveSortDirection,
  resolveSortField,
  SEARCH_LIMITS,
} from "../../src/utils/search.js";

describe("REF-003 Search Normalization & Sort Allowlist", () => {
  it("normalizes whitespace and converts Nepali Devanagari digits while preserving vowel marks", () => {
    assert.equal(normalizeNepaliDigits("९८४१२३४५६७"), "9841234567");
    assert.equal(
      normalizeSearchQuery("  मसला   चिया  १२ "),
      "मसला चिया 12",
    );
  });

  it("enforces MAX_QUERY_LENGTH and handles non-string inputs safely", () => {
    const longInput = "a".repeat(200);
    assert.equal(
      normalizeSearchQuery(longInput).length,
      SEARCH_LIMITS.MAX_QUERY_LENGTH,
    );
    assert.equal(normalizeSearchQuery(null), "");
    assert.equal(normalizeSearchQuery(123), "");
  });

  it("normalizes exact identifiers without fuzzy stripping", () => {
    assert.equal(normalizeSearchIdentifier("  ORD-२०८३-1001 "), "ORD-2083-1001");
  });

  it("rejects arbitrary or SQL-injection sort fields using strict allowlist", () => {
    const allowed = ["createdAt", "name", "totalPaisa"] as const;
    assert.equal(resolveSortField("name", allowed, "createdAt"), "name");
    assert.equal(
      resolveSortField("createdAt; DROP TABLE users;--", allowed, "createdAt"),
      "createdAt",
    );
    assert.equal(resolveSortDirection("asc"), "asc");
    assert.equal(resolveSortDirection("invalid"), "desc");
  });
});
