import { z } from "zod";
import { PAGINATION_DEFAULTS } from "./pagination.constants.js";

export const sortOrderSchema = z.enum(["asc", "desc"]);

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.DEFAULT_PAGE),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_PAGE_SIZE)
    .optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_PAGE_SIZE)
    .optional(),
  search: z
    .string()
    .trim()
    .max(PAGINATION_DEFAULTS.MAX_SEARCH_LENGTH)
    .optional(),
  sortBy: z.string().trim().min(1).max(60).optional(),
  sortOrder: sortOrderSchema.optional(),
});

export const cursorPaginationQuerySchema = z.object({
  cursor: z.string().trim().min(1).max(512).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_CURSOR_LIMIT)
    .default(PAGINATION_DEFAULTS.DEFAULT_CURSOR_LIMIT),
  search: z
    .string()
    .trim()
    .max(PAGINATION_DEFAULTS.MAX_SEARCH_LENGTH)
    .optional(),
});
