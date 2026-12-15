import { z } from "zod";
import { paisaStringSchema } from "@/modules/menu/schema/menu.schema.js";
import { SyncEventType, SyncResolutionStatus } from "../enums/sync.enum.js";

export const issueOfflineLeaseSchema = z.object({
  outletId: z.string().uuid(),
  shiftId: z.string().uuid().optional(),
  catalogVersion: z.string().trim().min(1).max(64).default("v1"),
  durationHours: z.coerce.number().int().min(1).max(12).default(8),
});

export const offlineOrderItemSchema = z.object({
  itemId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  quantity: z.number().int().min(1).max(100),
  unitPricePaisa: paisaStringSchema,
  nameEn: z.string().trim().min(1).max(150),
});

export const offlineCheckoutPayloadSchema = z.object({
  orderType: z.enum(["dine_in", "takeaway"]),
  outletId: z.string().uuid(),
  shiftId: z.string().uuid().optional().nullable(),
  localOrderNumber: z.string().trim().min(1).max(64),
  items: z.array(offlineOrderItemSchema).min(1),
  subtotalPaisa: paisaStringSchema,
  taxPaisa: paisaStringSchema,
  totalPaisa: paisaStringSchema,
  cashTenderedPaisa: paisaStringSchema,
  changeDuePaisa: paisaStringSchema,
});

export const syncEventSchema = z.object({
  eventId: z.string().uuid(),
  clientOrderUuid: z.string().uuid(),
  deviceId: z.string().uuid(),
  sequence: z.string().regex(/^\d+$/),
  type: z.nativeEnum(SyncEventType),
  protocolVersion: z.number().int().min(1).max(10),
  occurredAt: z.string().datetime(),
  leaseId: z.string().uuid().optional().nullable(),
  catalogVersion: z.string().trim().min(1).max(64),
  pricingVersion: z.string().trim().min(1).max(64).default("v2"),
  payload: offlineCheckoutPayloadSchema,
});

export const syncPushSchema = z.object({
  events: z.array(syncEventSchema).min(1).max(50),
});

export const syncPullQuerySchema = z.object({
  since: z.string().regex(/^\d+$/).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export const syncHeartbeatSchema = z.object({
  deviceId: z.string().uuid(),
  appVersion: z.string().trim().max(40).optional(),
  protocolVersion: z.number().int().min(1).default(1),
  lastCursor: z.string().max(64).optional(),
  pendingCount: z.number().int().min(0).default(0),
  conflictCount: z.number().int().min(0).default(0),
  storageWarn: z.boolean().default(false),
  clientTimeIso: z.string().datetime().optional(),
});

export const resolveConflictSchema = z.object({
  status: z.enum([
    SyncResolutionStatus.approved_compensating,
    SyncResolutionStatus.rejected_voided,
    SyncResolutionStatus.dismissed,
  ]),
  note: z.string().trim().min(3).max(300),
});

export const idParamSchema = z.object({
  id: z.string().uuid(),
});
