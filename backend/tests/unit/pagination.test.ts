import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../src/utils/pagination.js";

describe("REF-002 Shared Backend Pagination Utility", () => {
  it("normalizes invalid, negative, and oversized inputs safely", () => {
    assert.deepEqual(parsePagination({ page: "-3", limit: "500" }), {
      page: 1,
      limit: 100,
      skip: 0,
      take: 100,
    });
  });

  it("computes skip/take and pagination metadata accurately", () => {
    const parsed = parsePagination({ page: "3", limit: "15" });
    assert.deepEqual(parsed, { page: 3, limit: 15, skip: 30, take: 15 });
    assert.deepEqual(buildPaginationMeta(47, parsed.page, parsed.limit), {
      page: 3,
      pageSize: 15,
      totalItems: 47,
      totalPages: 4,
      hasNextPage: true,
      hasPreviousPage: true,
      limit: 15,
      total: 47,
    });
  });
});
