import { z } from "zod";
import { paginationQuerySchema } from "@/common/pagination/index.js";

const slugSchema = z
  .string()
  .min(3)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format");

export const deviceSyncStatusSchema = z.enum([
  "online",
  "delayed",
  "offline",
  "error",
  "revoked",
]);

export const tenantStatusSchema = z.enum([
  "trial",
  "active",
  "past_due",
  "suspended",
  "cancelled",
]);

export const planIdSchema = z.enum(["starter", "growth", "pro", "enterprise"]);

export const paymentMethodSchema = z.enum([
  "cash",
  "fonepay",
  "bank_transfer",
  "card",
]);

export const auditSeveritySchema = z.enum([
  "info",
  "notice",
  "warning",
  "critical",
]);

export const listAdminDevicesQuerySchema = paginationQuerySchema.extend({
  tenantSlug: slugSchema.optional(),
  outletSlug: slugSchema.optional(),
  status: deviceSyncStatusSchema.optional(),
});

export const adminDeviceSlugParamsSchema = z.object({
  slug: slugSchema,
});

export const adminRevokeDeviceBodySchema = z.object({
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a reason for revoking this terminal")
    .max(500),
});

export const listAdminCafesQuerySchema = paginationQuerySchema.extend({
  status: tenantStatusSchema.optional(),
  planId: planIdSchema.optional(),
});

export const onboardCafeBodySchema = z.object({
  businessName: z.string().trim().min(2).max(120),
  panVatNo: z.string().trim().max(30).optional(),
  planId: planIdSchema.default("starter"),
  branchName: z.string().trim().min(2).max(120),
  branchAddress: z.string().trim().max(255).optional(),
  ownerName: z.string().trim().min(2).max(120),
  ownerEmail: z.string().trim().email(),
  ownerPhone: z.string().trim().min(7).max(20).optional(),
  ownerPassword: z.string().min(8).max(128),
});

export const updateSubscriptionBodySchema = z.object({
  planId: planIdSchema,
  status: tenantStatusSchema,
  trialEndsAt: z.string().datetime().nullable().optional(),
  subscriptionEndsAt: z.string().datetime().nullable().optional(),
  reason: z.string().trim().min(3, "Please provide a reason").max(500),
});

export const recordPaymentBodySchema = z.object({
  planId: planIdSchema,
  amountNpr: z.coerce.number().int().min(1).max(10_000_000),
  paymentMethod: paymentMethodSchema,
  referenceNo: z.string().trim().max(100).optional(),
  periodMonths: z.coerce.number().int().min(1).max(36).default(1),
  notes: z.string().trim().max(500).optional(),
});

export const listAdminActivityQuerySchema = z.object({
  severity: auditSeveritySchema.optional(),
  search: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const addCafeBranchBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().max(255).optional(),
});

export const createPlanBodySchema = z.object({
  planId: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Plan ID must be lowercase alphanumeric"),
  name: z.string().trim().min(2).max(60),
  priceNpr: z.coerce.number().int().min(0).max(1_000_000),
  maxBranches: z.coerce.number().int().min(1).max(500),
  maxStaff: z.coerce.number().int().min(1).max(5000),
  features: z.array(z.string().trim().min(1).max(120)).default([]),
});

export const updatePlanBodySchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  priceNpr: z.coerce.number().int().min(0).max(1_000_000).optional(),
  maxBranches: z.coerce.number().int().min(1).max(500).optional(),
  maxStaff: z.coerce.number().int().min(1).max(5000).optional(),
  features: z.array(z.string().trim().min(1).max(120)).optional(),
});

export const planIdParamsSchema = z.object({
  planId: z.string().min(2).max(40),
});

export const createSupportCaseBodySchema = z.object({
  tenantSlug: slugSchema,
  branchName: z.string().trim().max(120).optional(),
  deviceSlug: z.string().trim().max(120).optional(),
  issue: z.string().trim().min(3).max(500),
  notes: z.string().trim().max(1000).optional(),
});

export const startSupportSessionBodySchema = z.object({
  reason: z.string().trim().min(3).max(500),
  durationMinutes: z.coerce.number().int().min(5).max(240).default(30),
});

export const inviteAdminUserBodySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  role: z.enum(["platform_admin", "admin"]).default("admin"),
  password: z.string().min(8).max(128),
});

export const updateAdminUserStatusBodySchema = z.object({
  isActive: z.boolean(),
});

export const updatePlatformSettingsBodySchema = z.object({
  supportEmail: z.string().trim().email().optional(),
  supportPhone: z.string().trim().min(5).max(30).optional(),
  maintenanceNotice: z.string().trim().max(500).optional(),
  minSupportedAppVersion: z.string().trim().min(1).max(30).optional(),
  gracePeriodDays: z.coerce.number().int().min(0).max(60).optional(),
});

export const idSlugParamsSchema = z.object({
  id: z.string().trim().min(1).max(80),
});

export const createPromotionBodySchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, "Code must be alphanumeric"),
  discountType: z.enum(["percentage_bps", "fixed_paisa"]),
  value: z.coerce.number().int().min(1).max(10000000),
  billingInterval: z.enum(["all", "monthly", "yearly"]).default("all"),
  maxRedemptions: z.coerce.number().int().min(1).max(100000).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const togglePromotionBodySchema = z.object({
  isActive: z.boolean(),
});

export const createAnnouncementBodySchema = z.object({
  title: z.string().trim().min(3).max(140),
  message: z.string().trim().min(5).max(1000),
  audience: z.enum(["all", "trial", "active", "past_due"]).default("all"),
  severity: z.enum(["info", "warning", "maintenance"]).default("info"),
  expiresAt: z.string().datetime().nullable().optional(),
});

export const updateEmailConfigBodySchema = z.object({
  provider: z.enum(["none", "smtp", "google_smtp", "mailtrap"]),
  host: z.string().trim().max(200).optional().default(""),
  port: z.coerce.number().int().min(1).max(65535).default(587),
  fromName: z.string().trim().max(120).optional().default("Brezza ChiyaPOS"),
  fromEmail: z.string().trim().max(200).optional().default(""),
  username: z.string().trim().max(200).optional().default(""),
  secret: z.string().max(300).optional(),
  templates: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(60),
        name: z.string().trim().min(1).max(120),
        subject: z.string().trim().min(1).max(200),
        enabled: z.boolean(),
      }),
    )
    .optional(),
});

export type ListAdminDevicesQuery = z.infer<typeof listAdminDevicesQuerySchema>;
export type AdminRevokeDeviceBody = z.infer<typeof adminRevokeDeviceBodySchema>;
export type ListAdminCafesQuery = z.infer<typeof listAdminCafesQuerySchema>;
export type OnboardCafeBody = z.infer<typeof onboardCafeBodySchema>;
export type UpdateSubscriptionBody = z.infer<
  typeof updateSubscriptionBodySchema
>;
export type RecordPaymentBody = z.infer<typeof recordPaymentBodySchema>;
export type ListAdminActivityQuery = z.infer<
  typeof listAdminActivityQuerySchema
>;
