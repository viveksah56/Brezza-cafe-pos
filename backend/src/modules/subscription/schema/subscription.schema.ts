import { z } from "zod";
import {
  BillingInterval,
  PricingBasis,
  SupportAccessScope,
} from "../enums/subscription.enum.js";

const paisaStringSchema = z
  .string()
  .regex(/^\d+$/, "Must be a non-negative integer paisa string")
  .refine((v) => {
    try {
      const n = BigInt(v);
      return n >= 0n && n <= 9_000_000_000_000_000n;
    } catch {
      return false;
    }
  }, "Paisa amount out of range");

export const createPlanDraftSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9_-]+$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(400).optional(),
  visibility: z.enum(["public", "private"]).default("public"),
  displayOrder: z.coerce.number().int().min(0).max(1000).default(0),
  billingInterval: z.nativeEnum(BillingInterval).default(BillingInterval.monthly),
  pricingBasis: z.nativeEnum(PricingBasis).default(PricingBasis.flat_plus_outlet),
  basePricePaisa: paisaStringSchema,
  outletUnitPricePaisa: paisaStringSchema.default("0"),
  includedOutlets: z.coerce.number().int().min(1).max(100).default(1),
  maxOutlets: z.coerce.number().int().min(1).max(10000).nullable().optional(),
  maxStaff: z.coerce.number().int().min(1).max(100000).nullable().optional(),
  trialDays: z.coerce.number().int().min(0).max(90).default(14),
  graceDays: z.coerce.number().int().min(0).max(60).default(7),
  auditWindowDays: z.coerce.number().int().min(7).max(3650).default(30),
  features: z
    .array(
      z.object({
        featureKey: z.string().min(1).max(80),
        value: z.union([z.boolean(), z.number().int().min(0), z.string()]),
        isUnlimited: z.boolean().default(false),
      }),
    )
    .default([]),
});

export const updatePlanDraftSchema = createPlanDraftSchema.partial();

export const quotePlanChangeSchema = z.object({
  toPlanVersionId: z.string().uuid(),
  timing: z.enum(["immediate", "period_end"]).optional(),
});

export const applyPlanChangeSchema = z.object({
  toPlanVersionId: z.string().uuid(),
  timing: z.enum(["immediate", "period_end"]).default("immediate"),
  idempotencyKey: z.string().trim().min(8).max(120),
  reason: z.string().trim().max(300).optional(),
});

export const cancelSubscriptionSchema = z.object({
  immediate: z.boolean().default(false),
  reason: z.string().trim().min(3).max(300),
});

export const suspendSubscriptionSchema = z.object({
  reason: z.string().trim().min(3).max(300),
  manualSecurityHold: z.boolean().default(true),
});

export const reactivateSubscriptionSchema = z.object({
  reason: z.string().trim().min(3).max(300),
  liftSecurityHold: z.boolean().default(false),
});

export const verifyInvoicePaymentSchema = z.object({
  method: z.enum(["bank_transfer", "cash", "fonepay", "khalti", "esewa"]),
  amountPaisa: paisaStringSchema,
  referenceNo: z.string().trim().min(2).max(120),
  idempotencyKey: z.string().trim().min(8).max(120),
  notes: z.string().trim().max(300).optional(),
});

export const assignSubscriptionSchema = z.object({
  tenantId: z.string().uuid(),
  planVersionId: z.string().uuid(),
  billingInterval: z.enum(["monthly", "yearly"]).optional(),
  startTrial: z.boolean().optional(),
  reason: z.string().trim().min(3).max(300),
});

export const grantFeatureOverrideSchema = z.object({
  featureKey: z.string().trim().min(1).max(60),
  value: z.union([z.boolean(), z.number().int().min(0).max(1_000_000), z.string()]).nullable().optional(),
  isUnlimited: z.boolean().optional(),
  reason: z.string().trim().min(3).max(300),
  startsAt: z.string().datetime().optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export const tenantOverrideParamSchema = z.object({
  tenantId: z.string().uuid(),
  overrideId: z.string().uuid().optional(),
});

export const createSupportGrantSchema = z.object({
  tenantId: z.string().uuid(),
  actorId: z.string().uuid().optional(),
  scope: z.nativeEnum(SupportAccessScope).default(SupportAccessScope.read_only),
  reason: z.string().trim().min(5).max(300),
  ticketRef: z.string().trim().max(80).optional(),
  durationMinutes: z.coerce.number().int().min(5).max(480).default(60),
});

export const createTenantSupportGrantSchema = createSupportGrantSchema.omit({
  tenantId: true,
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});
