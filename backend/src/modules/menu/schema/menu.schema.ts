import { z } from "zod";
import { PG_BIGINT_MAX } from "@/modules/pricing/domain/money.js";

const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format");

const codeSchema = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[A-Za-z0-9_-]+$/, "Invalid code format");

const NON_NEG_PAISA_RE = /^(0|[1-9][0-9]{0,18})$/;
const SIGNED_PAISA_RE = /^(0|-?[1-9][0-9]{0,18})$/;

export const paisaStringSchema = z
  .string()
  .regex(NON_NEG_PAISA_RE, "Must be a non-negative integer paisa string")
  .refine(
    (v) => NON_NEG_PAISA_RE.test(v) && BigInt(v) <= PG_BIGINT_MAX,
    "Exceeds BIGINT max",
  );

export const signedPaisaStringSchema = z
  .string()
  .regex(SIGNED_PAISA_RE, "Must be a valid integer paisa string")
  .refine((v) => {
    if (!SIGNED_PAISA_RE.test(v)) return false;
    const n = BigInt(v);
    return n >= -PG_BIGINT_MAX && n <= PG_BIGINT_MAX;
  }, "Exceeds BIGINT bounds");

export const uuidParamSchema = z.object({
  id: z.string().uuid(),
});

export const itemOutletParamSchema = z.object({
  id: z.string().uuid(),
  outletId: z.string().uuid(),
});

export const itemVariantParamSchema = z.object({
  id: z.string().uuid(),
  variantId: z.string().uuid(),
});

export const createCategorySchema = z
  .object({
    code: codeSchema,
    slug: slugSchema.optional(),
    nameEn: z.string().trim().min(1).max(120),
    nameNe: z.string().trim().max(120).optional().nullable(),
    sortOrder: z.number().int().min(0).max(10_000).default(0),
    isAvailable: z.boolean().default(true),
  })
  .strict();

export const updateCategorySchema = z
  .object({
    nameEn: z.string().trim().min(1).max(120).optional(),
    nameNe: z.string().trim().max(120).optional().nullable(),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
    isAvailable: z.boolean().optional(),
    expectedVersion: z.string().regex(/^[1-9][0-9]*$/).optional(),
  })
  .strict();

export const createMenuItemSchema = z
  .object({
    categoryId: z.string().uuid(),
    sku: codeSchema,
    slug: slugSchema.optional(),
    nameEn: z.string().trim().min(1).max(140),
    nameNe: z.string().trim().max(140).optional().nullable(),
    description: z.string().trim().max(500).optional().nullable(),
    basePricePaisa: paisaStringSchema,
    taxCategory: z.enum(["taxable", "exempt"]).default("taxable"),
    isActive: z.boolean().default(true),
    isAvailable: z.boolean().default(true),
    imageUrl: z.string().trim().max(500).optional().nullable(),
  })
  .strict();

export const updateMenuItemSchema = z
  .object({
    categoryId: z.string().uuid().optional(),
    nameEn: z.string().trim().min(1).max(140).optional(),
    nameNe: z.string().trim().max(140).optional().nullable(),
    description: z.string().trim().max(500).optional().nullable(),
    basePricePaisa: paisaStringSchema.optional(),
    taxCategory: z.enum(["taxable", "exempt"]).optional(),
    isActive: z.boolean().optional(),
    isAvailable: z.boolean().optional(),
    imageUrl: z.string().trim().max(500).optional().nullable(),
    expectedVersion: z.string().regex(/^[1-9][0-9]*$/).optional(),
  })
  .strict();

export const createVariantSchema = z
  .object({
    code: codeSchema,
    nameEn: z.string().trim().min(1).max(100),
    nameNe: z.string().trim().max(100).optional().nullable(),
    priceAdjustmentPaisa: signedPaisaStringSchema.default("0"),
    explicitPricePaisa: paisaStringSchema.optional().nullable(),
    isAvailable: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10_000).default(0),
  })
  .strict();

export const updateVariantSchema = z
  .object({
    nameEn: z.string().trim().min(1).max(100).optional(),
    nameNe: z.string().trim().max(100).optional().nullable(),
    priceAdjustmentPaisa: signedPaisaStringSchema.optional(),
    explicitPricePaisa: paisaStringSchema.optional().nullable(),
    isAvailable: z.boolean().optional(),
    sortOrder: z.number().int().min(0).max(10_000).optional(),
  })
  .strict();

export const upsertOutletOverrideSchema = z
  .object({
    variantId: z.string().uuid().optional().nullable(),
    priceOverridePaisa: paisaStringSchema.optional().nullable(),
    isAvailable: z.boolean().default(true),
  })
  .strict();

export const createModifierGroupSchema = z
  .object({
    slug: slugSchema.optional(),
    titleEn: z.string().trim().min(1).max(120),
    titleNe: z.string().trim().max(120).optional().nullable(),
    minSelections: z.number().int().min(0).max(50).default(0),
    maxSelections: z.number().int().min(1).max(50).default(1),
  })
  .strict()
  .refine((d) => d.maxSelections >= d.minSelections, {
    message: "maxSelections must be >= minSelections",
    path: ["maxSelections"],
  });

export const updateModifierGroupSchema = z
  .object({
    titleEn: z.string().trim().min(1).max(120).optional(),
    titleNe: z.string().trim().max(120).optional().nullable(),
    minSelections: z.number().int().min(0).max(50).optional(),
    maxSelections: z.number().int().min(1).max(50).optional(),
  })
  .strict();

export const createModifierSchema = z
  .object({
    code: codeSchema,
    titleEn: z.string().trim().min(1).max(120),
    titleNe: z.string().trim().max(120).optional().nullable(),
    priceDeltaPaisa: paisaStringSchema.default("0"),
    isAvailable: z.boolean().default(true),
    sortOrder: z.number().int().min(0).max(10_000).default(0),
  })
  .strict();

export const assignModifierGroupsSchema = z
  .object({
    groups: z
      .array(
        z
          .object({
            groupId: z.string().uuid(),
            displayOrder: z.number().int().min(0).max(1000).default(0),
          })
          .strict(),
      )
      .max(30),
  })
  .strict();

export const listMenuItemsQuerySchema = z.object({
  categoryId: z.string().uuid().optional(),
  search: z.string().trim().max(100).optional(),
  includeArchived: z.coerce.boolean().optional().default(false),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
