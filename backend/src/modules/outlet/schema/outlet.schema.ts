import { z } from "zod";

const slugSchema = z
  .string()
  .min(3)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format");

export const outletSlugParamsSchema = z.object({
  slug: slugSchema,
});

export const createOutletSchema = z.object({
  name: z.string().min(2).max(120),
  address: z.string().max(255).optional(),
  vatRateBp: z.coerce.number().int().min(0).max(5000).default(1300),
  serviceChargeBp: z.coerce.number().int().min(0).max(5000).default(0),
  timezone: z.string().min(2).max(64).default("Asia/Kathmandu"),
});

export const updateOutletSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  address: z.string().max(255).nullable().optional(),
  vatRateBp: z.coerce.number().int().min(0).max(5000).optional(),
  serviceChargeBp: z.coerce.number().int().min(0).max(5000).optional(),
  timezone: z.string().min(2).max(64).optional(),
});

export type CreateOutletInput = z.infer<typeof createOutletSchema>;
export type UpdateOutletInput = z.infer<typeof updateOutletSchema>;
