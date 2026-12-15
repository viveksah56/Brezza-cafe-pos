import { z } from "zod";
import { paisaStringSchema } from "@/modules/menu/schema/menu.schema.js";
import { ConsentPurpose, CustomerStatus } from "../enums/customer.enum.js";

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  nameNe: z.string().trim().max(120).optional().nullable(),
  phone: z.string().trim().min(7).max(20).optional().nullable(),
  email: z.string().trim().email().optional().nullable(),
  notes: z.string().trim().max(300).optional().nullable(),
});

export const updateCustomerSchema = createCustomerSchema.partial().extend({
  status: z.nativeEnum(CustomerStatus).optional(),
});

export const updateConsentSchema = z.object({
  purpose: z.nativeEnum(ConsentPurpose),
  granted: z.boolean(),
  noticeVersion: z.string().trim().max(32).default("v1"),
  source: z.string().trim().max(40).default("pos_web"),
});

export const createFeedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional().nullable(),
  outletId: z.string().uuid().optional(),
  orderId: z.string().uuid().optional(),
});

export const updateCreditPolicySchema = z.object({
  creditLimitPaisa: paisaStringSchema,
  isFrozen: z.boolean().optional(),
  reason: z.string().trim().min(3).max(300),
});

export const createCreditChargeSchema = z.object({
  outletId: z.string().uuid().optional(),
  amountPaisa: paisaStringSchema,
  operationKey: z.string().trim().min(4).max(100),
  sourceRef: z.string().trim().max(100).optional(),
  reason: z.string().trim().max(300).optional(),
});

export const createCreditRepaymentSchema = z.object({
  outletId: z.string().uuid().optional(),
  amountPaisa: paisaStringSchema,
  operationKey: z.string().trim().min(4).max(100),
  paymentMethod: z.enum(["cash", "manual_card", "khalti", "esewa", "fonepay", "nepalpay"]).default("cash"),
  reason: z.string().trim().max(300).optional(),
});

export const writeOffCreditSchema = z.object({
  amountPaisa: paisaStringSchema,
  operationKey: z.string().trim().min(4).max(100),
  reason: z.string().trim().min(5).max(300),
});

export const customerIdParamSchema = z.object({
  id: z.string().uuid(),
});
