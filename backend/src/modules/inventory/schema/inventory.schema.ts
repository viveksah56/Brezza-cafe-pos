import { z } from "zod";
import { BaseUnit, UnitDimension, WasteKind } from "../enums/inventory.enum.js";

const positiveMilliSchema = z
  .string()
  .regex(/^\d+$/, "Must be a non-negative integer milli-unit string")
  .refine((v) => BigInt(v) > 0n, "Quantity must be positive");

const nonNegativeMilliSchema = z
  .string()
  .regex(/^\d+$/, "Must be a non-negative integer milli-unit string");

const signedMilliSchema = z
  .string()
  .regex(/^-?\d+$/, "Must be an integer milli-unit string")
  .refine((v) => BigInt(v) !== 0n, "Delta cannot be zero");

const nonNegativePaisaSchema = z
  .string()
  .regex(/^\d+$/, "Must be a non-negative integer paisa string");

export const createIngredientSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[A-Za-z0-9_-]+$/),
  nameEn: z.string().trim().min(1).max(120),
  nameNe: z.string().trim().max(120).optional(),
  dimension: z.nativeEnum(UnitDimension),
  baseUnit: z.nativeEnum(BaseUnit),
  reorderThresholdMilli: nonNegativeMilliSchema.default("0"),
  conversions: z
    .array(
      z.object({
        packName: z.string().trim().min(1).max(60),
        toBaseMilli: positiveMilliSchema,
      }),
    )
    .default([]),
}).superRefine((val, ctx) => {
  const validPair =
    (val.dimension === "mass" && val.baseUnit === "g") ||
    (val.dimension === "volume" && val.baseUnit === "ml") ||
    (val.dimension === "count" && val.baseUnit === "piece");
  if (!validPair) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "baseUnit must match dimension (mass->g, volume->ml, count->piece)",
      path: ["baseUnit"],
    });
  }
});

export const updateIngredientSchema = z.object({
  nameEn: z.string().trim().min(1).max(120).optional(),
  nameNe: z.string().trim().max(120).nullable().optional(),
  reorderThresholdMilli: nonNegativeMilliSchema.optional(),
  isActive: z.boolean().optional(),
  isArchived: z.boolean().optional(),
});

export const createRecipeSchema = z.object({
  menuItemId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(1).max(120),
  yieldMilli: positiveMilliSchema.default("1000"),
  notes: z.string().trim().max(300).optional(),
  lines: z
    .array(
      z.object({
        ingredientId: z.string().uuid(),
        modifierId: z.string().uuid().nullable().optional(),
        quantityMilli: positiveMilliSchema,
        isAddition: z.boolean().default(true),
      }),
    )
    .min(1),
});

export const createSupplierSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email().optional(),
  address: z.string().trim().max(240).optional(),
});

export const createPurchaseOrderSchema = z.object({
  outletId: z.string().uuid(),
  supplierId: z.string().uuid(),
  taxPaisa: nonNegativePaisaSchema.default("0"),
  freightPaisa: nonNegativePaisaSchema.default("0"),
  notes: z.string().trim().max(300).optional(),
  lines: z
    .array(
      z.object({
        ingredientId: z.string().uuid(),
        orderedMilli: positiveMilliSchema,
        unitCostPaisa: nonNegativePaisaSchema,
      }),
    )
    .min(1),
});

export const receivePurchaseOrderSchema = z.object({
  idempotencyKey: z.string().trim().min(8).max(120),
  notes: z.string().trim().max(300).optional(),
  lines: z
    .array(
      z.object({
        poLineId: z.string().uuid(),
        receivedMilli: positiveMilliSchema,
      }),
    )
    .min(1),
});

export const createAdjustmentSchema = z.object({
  outletId: z.string().uuid(),
  ingredientId: z.string().uuid(),
  quantityDeltaMilli: signedMilliSchema,
  unitCostPaisa: nonNegativePaisaSchema.optional(),
  reason: z.string().trim().min(3).max(300),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const createStockCountSchema = z.object({
  outletId: z.string().uuid(),
  notes: z.string().trim().max(300).optional(),
  lines: z
    .array(
      z.object({
        ingredientId: z.string().uuid(),
        countedMilli: nonNegativeMilliSchema,
      }),
    )
    .min(1),
});

export const postStockCountSchema = z.object({
  expectedVersion: z.coerce.number().int().min(1),
});

export const createTransferSchema = z.object({
  fromOutletId: z.string().uuid(),
  toOutletId: z.string().uuid(),
  notes: z.string().trim().max(300).optional(),
  lines: z
    .array(
      z.object({
        ingredientId: z.string().uuid(),
        requestedMilli: positiveMilliSchema,
      }),
    )
    .min(1),
}).superRefine((v, ctx) => {
  if (v.fromOutletId === v.toOutletId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Source and destination outlets must differ",
      path: ["toOutletId"],
    });
  }
});

export const receiveTransferSchema = z.object({
  lines: z
    .array(
      z.object({
        transferLineId: z.string().uuid(),
        receivedMilli: positiveMilliSchema,
      }),
    )
    .min(1),
});

export const createWasteSchema = z.object({
  outletId: z.string().uuid(),
  ingredientId: z.string().uuid(),
  quantityMilli: positiveMilliSchema,
  wasteKind: z.nativeEnum(WasteKind).default(WasteKind.raw_spoilage),
  reason: z.string().trim().min(3).max(300),
  idempotencyKey: z.string().trim().min(8).max(120),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});

export const openingStockSchema = z.object({
  outletId: z.string().uuid(),
  ingredientId: z.string().uuid(),
  quantityMilli: positiveMilliSchema,
  unitCostPaisaPerUnit: nonNegativePaisaSchema.optional(),
  reason: z.string().trim().min(3).max(300).optional(),
  idempotencyKey: z.string().trim().min(8).max(120),
});
