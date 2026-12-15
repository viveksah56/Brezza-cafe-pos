import { z } from "zod";
import { paisaStringSchema } from "@/modules/menu/schema/menu.schema.js";

const slugSchema = z
  .string()
  .min(3)
  .max(120)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid slug format");

export const orderItemInputSchema = z
  .object({
    itemId: z.string().uuid(),
    variantId: z.string().uuid().optional().nullable(),
    quantity: z.number().int().min(1).max(1000),
    expectedCatalogVersion: z.string().regex(/^[1-9][0-9]*$/).optional(),
    modifiers: z
      .array(
        z
          .object({
            modifierId: z.string().uuid(),
            quantity: z.number().int().min(1).max(50).default(1),
          })
          .strict(),
      )
      .max(50)
      .optional(),
  })
  .strict();

export const quoteOrderSchema = z
  .object({
    outletId: z.string().uuid().optional(),
    items: z.array(orderItemInputSchema).min(1).max(100),
    discountPercent: z.number().int().min(0).max(100).default(0),
    discountPaisa: paisaStringSchema.optional(),
    managerPin: z.string().regex(/^\d{4,6}$/).optional(),
  })
  .strict();

export const createOrderSchema = z
  .object({
    outletId: z.string().uuid().optional(),
    outletSlug: slugSchema.optional(),
    clientUuid: z.string().uuid().optional(),
    tableId: z.string().uuid().optional().nullable(),
    tableSlug: slugSchema.optional(),
    orderType: z
      .enum(["dine_in", "takeaway", "delivery", "DINE_IN", "TAKEAWAY", "DELIVERY"])
      .default("dine_in"),
    mode: z.enum(["draft", "held", "confirmed"]).default("confirmed"),
    items: z.array(orderItemInputSchema).min(1).max(100),
    expectedQuoteId: z.string().uuid().optional(),
    discountPercent: z.number().int().min(0).max(100).default(0),
    discountPaisa: paisaStringSchema.optional(),
    managerPin: z.string().regex(/^\d{4,6}$/).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const updateOrderSchema = z
  .object({
    expectedVersion: z.string().regex(/^[1-9][0-9]*$/),
    tableId: z.string().uuid().optional().nullable(),
    orderType: z
      .enum(["dine_in", "takeaway", "delivery", "DINE_IN", "TAKEAWAY", "DELIVERY"])
      .optional(),
    items: z.array(orderItemInputSchema).min(1).max(100),
    discountPercent: z.number().int().min(0).max(100).default(0),
    discountPaisa: paisaStringSchema.optional(),
    managerPin: z.string().regex(/^\d{4,6}$/).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const transitionOrderSchema = z
  .object({
    expectedVersion: z.string().regex(/^[1-9][0-9]*$/).optional(),
    expectedQuoteId: z.string().uuid().optional(),
    reason: z.string().trim().max(300).optional(),
    managerPin: z.string().regex(/^\d{4,6}$/).optional(),
  })
  .strict();

export const listOrdersQuerySchema = z.object({
  outletId: z.string().uuid().optional(),
  outletSlug: slugSchema.optional(),
  lifecycleStatus: z
    .enum(["draft", "held", "confirmed", "completed", "cancelled", "voided"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const payOrderSchema = z.object({
  paymentMethod: z.enum(["cash", "fonepay", "card", "esewa", "khalti"]),
});

export const voidOrderSchema = z.object({
  reason: z.string().trim().min(3, "Reason is required").max(300),
  managerPin: z.string().regex(/^\d{4,6}$/).optional(),
  expectedVersion: z.string().regex(/^[1-9][0-9]*$/).optional(),
});

export const refundOrderSchema = z.object({
  reason: z.string().trim().min(3, "Refund reason is required").max(300),
});

export const updateKdsStatusSchema = z.object({
  status: z.enum(["open", "preparing", "ready"]),
});

export const createTableSchema = z.object({
  outletSlug: slugSchema.optional(),
  name: z.string().trim().min(1).max(60),
  capacity: z.coerce.number().int().min(1).max(30).default(4),
});

export const openShiftSchema = z.object({
  outletSlug: slugSchema.optional(),
  openingFloat: z.coerce.number().int().min(0).max(10_000_000).optional(),
  openingFloatPaisa: paisaStringSchema.optional(),
});

export const closeShiftSchema = z.object({
  countedCash: z.coerce.number().int().min(0).max(10_000_000).optional(),
  countedCashPaisa: paisaStringSchema.optional(),
});

export const slugParamSchema = z.object({
  slug: slugSchema,
});

export const orderIdParamSchema = z.object({
  id: z.string().uuid(),
});
