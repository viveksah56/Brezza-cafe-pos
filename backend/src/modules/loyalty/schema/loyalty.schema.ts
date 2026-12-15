import { z } from "zod";
import { paisaStringSchema } from "@/modules/menu/schema/menu.schema.js";

export const updateLoyaltyProgramSchema = z.object({
  earnRatePointsPer100: z.number().int().min(1).max(500),
  minSpendPaisa: paisaStringSchema,
  pointValuePaisa: paisaStringSchema,
  minRedeemPoints: z.coerce.number().int().min(1).max(100000),
  maxRedeemPct: z.number().int().min(1).max(100),
  expiryDays: z.number().int().min(30).max(3650),
});

export const earnLoyaltySchema = z.object({
  eligibleSpendPaisa: paisaStringSchema,
  operationKey: z.string().trim().min(4).max(100),
  sourceRef: z.string().trim().max(100).optional(),
});

export const redeemLoyaltySchema = z.object({
  points: z.coerce.number().int().min(1).max(1000000),
  orderRef: z.string().trim().min(2).max(100),
  operationKey: z.string().trim().min(4).max(100),
});

export const reverseLoyaltySchema = z.object({
  points: z.coerce.number().int().min(1).max(1000000),
  operationKey: z.string().trim().min(4).max(100),
  sourceRef: z.string().trim().max(100).optional(),
  reason: z.string().trim().min(3).max(300),
});

export const adjustLoyaltySchema = z.object({
  pointsDelta: z.coerce.number().int().refine((n) => n !== 0, "Delta must be non-zero"),
  operationKey: z.string().trim().min(4).max(100),
  reason: z.string().trim().min(3).max(300),
});

export const customerIdParamSchema = z.object({
  id: z.string().uuid(),
});
