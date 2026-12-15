import { z } from "zod";
import { paisaStringSchema } from "@/modules/menu/schema/menu.schema.js";

export const uuidIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const providerNotificationParamsSchema = z.object({
  provider: z.enum(["fonepay", "khalti", "esewa", "nepalpay"]),
  correlation: z.string().min(16).max(128),
});

export const upsertGatewayConfigSchema = z
  .object({
    outletId: z.string().uuid().optional().nullable(),
    provider: z.enum(["cash", "manual_card", "fonepay", "khalti", "esewa", "nepalpay"]),
    environment: z.enum(["sandbox", "live"]).default("sandbox"),
    alias: z.string().trim().min(1).max(120),
    publicMetadata: z.record(z.string(), z.string()).optional(),
    secrets: z.record(z.string(), z.string()).optional(),
    identifierToMask: z.string().trim().max(120).optional(),
    isEnabled: z.boolean().optional(),
  })
  .strict();

export const activateGatewayConfigSchema = z
  .object({
    active: z.boolean(),
  })
  .strict();

export const splitBillSchema = z.discriminatedUnion("splitType", [
  z
    .object({
      splitType: z.literal("equal"),
      parts: z.number().int().min(2).max(20),
    })
    .strict(),
  z
    .object({
      splitType: z.literal("custom"),
      amountsPaisa: z.array(paisaStringSchema).min(2).max(20),
    })
    .strict(),
  z
    .object({
      splitType: z.literal("percentage"),
      percentagesBps: z.array(z.number().int().min(1).max(9999)).min(2).max(20),
    })
    .strict(),
]);

export const createPaymentIntentSchema = z
  .object({
    provider: z.enum(["cash", "manual_card", "fonepay", "khalti", "esewa", "nepalpay"]),
    amountPaisa: paisaStringSchema,
    tenderedPaisa: paisaStringSchema.optional(),
    manualRef: z.string().trim().max(120).optional(),
    returnUrl: z.string().url().max(500).optional(),
  })
  .strict();

export const verifyPaymentIntentSchema = z
  .object({
    extraPayload: z.record(z.string(), z.string()).optional(),
  })
  .strict();

export const requestRefundSchema = z
  .object({
    amountPaisa: paisaStringSchema,
    reason: z.string().trim().min(3).max(300),
  })
  .strict();

export const approveRefundSchema = z
  .object({
    decision: z.enum(["approve", "reject"]).default("approve"),
    managerPin: z.string().regex(/^\d{4,6}$/).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const createReconciliationRunSchema = z
  .object({
    outletId: z.string().uuid(),
    provider: z.enum(["cash", "manual_card", "fonepay", "khalti", "esewa", "nepalpay"]),
    environment: z.enum(["sandbox", "live"]).default("sandbox"),
    businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .strict();

export const resolveReconciliationItemSchema = z
  .object({
    status: z.enum(["resolved", "ignored"]),
    note: z.string().trim().min(3).max(300),
  })
  .strict();
