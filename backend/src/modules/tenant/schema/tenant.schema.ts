import { z } from "zod";

const slugSchema = z
  .string()
  .min(3)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format");

export const staffRoleSchema = z.enum([
  "branch_manager",
  "manager",
  "cashier",
  "barista",
  "waiter",
  "employee",
  "accountant",
  "inventory_manager",
]);

export const updateTenantSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  panVatNo: z.string().max(30).nullable().optional(),
});

export const staffSlugParamsSchema = z.object({
  slug: slugSchema,
});

export const createStaffSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().min(7).max(20).optional(),
  role: staffRoleSchema,
  pin: z
    .string()
    .regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits")
    .optional(),
});

export const resetStaffPinSchema = z.object({
  pin: z.string().regex(/^\d{4,6}$/, "PIN must be 4 to 6 digits"),
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a reason for resetting this PIN")
    .max(300),
});

export const updateStaffStatusSchema = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().min(3).max(300).optional(),
});

export const assignStaffOutletSchema = z.object({
  outletSlug: slugSchema.nullable(),
});

export type UpdateTenantInput = z.infer<typeof updateTenantSchema>;
export type CreateStaffInput = z.infer<typeof createStaffSchema>;
export type ResetStaffPinInput = z.infer<typeof resetStaffPinSchema>;
export type UpdateStaffStatusInput = z.infer<typeof updateStaffStatusSchema>;
export type AssignStaffOutletInput = z.infer<typeof assignStaffOutletSchema>;
