import { z } from "zod";
import { AuditAction } from "../enums/audit-action.enum.js";

export const auditActionSchema = z.nativeEnum(AuditAction);
export const auditSeveritySchema = z.enum(["info", "notice", "warning", "critical"]);
export const userRoleSchema = z.enum([
  "platform_admin",
  "admin",
  "owner",
  "branch_manager",
  "manager",
  "cashier",
  "barista",
  "waiter",
  "employee",
  "accountant",
  "inventory_manager",
]);
export const auditAlertStatusSchema = z.enum(["open", "acknowledged", "dismissed"]);

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugSchema = z
  .string()
  .min(3)
  .max(120)
  .regex(slugRegex, "Invalid slug format");

export const listAuditEventsQuerySchema = z.object({
  outletId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  action: z.string().min(1).optional(),
  entity: z.string().min(1).optional(),
  entitySlug: slugSchema.optional(),
  severity: auditSeveritySchema.optional(),
  q: z.string().trim().max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  cursor: slugSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const auditSlugParamsSchema = z.object({
  slug: slugSchema,
});

export const orderTimelineParamsSchema = z.object({
  orderSlug: slugSchema,
});

export const listExceptionsQuerySchema = z.object({
  outletId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const upsertAuditRuleParamsSchema = z.object({
  slug: slugSchema,
});

export const upsertAuditRuleBodySchema = z.object({
  ruleType: z.string().min(1).max(100),
  threshold: z.record(z.string(), z.unknown()),
  notifyRoles: z.array(userRoleSchema).min(1).default(["owner"]),
  enabled: z.boolean().default(true),
});

export const listAuditAlertsQuerySchema = z.object({
  status: auditAlertStatusSchema.optional(),
  cursor: slugSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const updateAuditAlertParamsSchema = z.object({
  slug: slugSchema,
});

export const updateAuditAlertBodySchema = z.object({
  status: z.enum(["acknowledged", "dismissed"]),
  note: z.string().max(500).optional(),
});

export const exportAuditEventsBodySchema = z.object({
  outletId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  action: z.string().min(1).optional(),
  entity: z.string().min(1).optional(),
  severity: auditSeveritySchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type ListAuditEventsQuery = z.infer<typeof listAuditEventsQuerySchema>;
export type ListExceptionsQuery = z.infer<typeof listExceptionsQuerySchema>;
export type UpsertAuditRuleBody = z.infer<typeof upsertAuditRuleBodySchema>;
export type ListAuditAlertsQuery = z.infer<typeof listAuditAlertsQuerySchema>;
export type UpdateAuditAlertBody = z.infer<typeof updateAuditAlertBodySchema>;
export type ExportAuditEventsBody = z.infer<typeof exportAuditEventsBodySchema>;
