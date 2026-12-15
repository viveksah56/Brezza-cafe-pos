import { createHash } from "node:crypto";
import { AppError } from "@/error/app-error.js";
import type { Prisma, UserRole } from "../../../../generated/prisma/client.js";
import { prisma } from "@/lib/dbConnect.js";
import { withScopedTenantTx } from "@/lib/tenant-tx.js";
import { normalizeSearchQuery } from "@/utils/search.js";
import { generateSlug } from "@/utils/slug.js";
import { AuditAction, normalizeAuditAction } from "../enums/audit-action.enum.js";
import type {
  ExportAuditEventsBody,
  ListAuditAlertsQuery,
  ListAuditEventsQuery,
  ListExceptionsQuery,
  UpdateAuditAlertBody,
  UpsertAuditRuleBody,
} from "../schema/audit.schema.js";

const EXCEPTION_ACTIONS = [
  "order.void",
  "order.refund",
  "order.reprint",
  "drawer.open_no_sale",
  "payment.manual_qr",
  "order.price.override",
  "order.item.remove_after_send",
  "sync.price_mismatch",
  "auth.pin.lockout",
  AuditAction.REFUND_INITIATED,
  AuditAction.REFUND_COMPLETED,
  AuditAction.REFUND_FAILED,
  AuditAction.ACCOUNT_LOCKED,
  AuditAction.ACCESS_DENIED,
] as const;

export interface RecordAuditEventInput {
  tenantId: string;
  outletId?: string;
  userId?: string;
  role?: UserRole;
  deviceId?: string;
  appVersion?: string;
  action: AuditAction | (string & {});
  entity: string;
  entityId?: string;
  entitySlug?: string;
  before?: Prisma.InputJsonValue;
  after?: Prisma.InputJsonValue;
  reason?: string;
  approvedBy?: string;
  severity?: "info" | "notice" | "warning" | "critical";
  deviceCreatedAt?: Date;
}

function computeAuditHash(
  input: {
    tenantId: string;
    action: string;
    entity: string;
    entityId?: string | null;
    userId?: string | null;
    reason?: string | null;
    before?: unknown;
    after?: unknown;
  },
  prevHash: string | null,
): string {
  const payload = JSON.stringify({
    tenantId: input.tenantId,
    action: input.action,
    entity: input.entity,
    entityId: input.entityId ?? null,
    userId: input.userId ?? null,
    reason: input.reason ?? null,
    before: input.before ?? null,
    after: input.after ?? null,
    prevHash,
  });

  return createHash("sha256").update(payload).digest("hex");
}

function buildAuditWhere(
  tenantId: string,
  filters: {
    outletId?: string | undefined;
    userId?: string | undefined;
    action?: string | undefined;
    entity?: string | undefined;
    entitySlug?: string | undefined;
    severity?: "info" | "notice" | "warning" | "critical" | undefined;
    q?: string | undefined;
    from?: Date | undefined;
    to?: Date | undefined;
  },
): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = { tenantId };
  if (filters.outletId) where.outletId = filters.outletId;
  if (filters.userId) where.userId = filters.userId;
  if (filters.action) where.action = filters.action;
  if (filters.entity) where.entity = filters.entity;
  if (filters.entitySlug) where.entitySlug = filters.entitySlug;
  if (filters.severity) where.severity = filters.severity;

  const normalizedQ = normalizeSearchQuery(filters.q);
  if (normalizedQ) {
    where.OR = [
      { action: { contains: normalizedQ, mode: "insensitive" } },
      { entity: { contains: normalizedQ, mode: "insensitive" } },
      { reason: { contains: normalizedQ, mode: "insensitive" } },
      { entitySlug: { contains: normalizedQ, mode: "insensitive" } },
    ];
  }

  if (filters.from || filters.to) {
    where.createdAt = {
      ...(filters.from ? { gte: filters.from } : {}),
      ...(filters.to ? { lte: filters.to } : {}),
    };
  }

  return where;
}

function serializeAuditLog<T extends { auditId: bigint; action: string }>(row: T) {
  return {
    ...row,
    auditId: row.auditId.toString(),
    auditAction: normalizeAuditAction(row.action),
  };
}

function escapeCsvCell(value: unknown): string {
  const str = value == null ? "" : typeof value === "string" ? value : JSON.stringify(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const SENSITIVE_AUDIT_KEYS = new Set([
  "pin",
  "pinhash",
  "password",
  "passwordhash",
  "token",
  "accesstoken",
  "refreshtoken",
  "tokenhash",
  "secret",
  "devicekey",
  "devicekeyhash",
  "authorization",
  "cookie",
]);

function redactAuditValue(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.map(redactAuditValue);
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_AUDIT_KEYS.has(k.toLowerCase())) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactAuditValue(v);
      }
    }
    return out;
  }
  return value;
}

async function writeAuditEventInTx(
  tx: Prisma.TransactionClient,
  input: RecordAuditEventInput,
) {
  const safeBefore =
    input.before !== undefined
      ? (redactAuditValue(input.before) as Prisma.InputJsonValue)
      : undefined;
  const safeAfter =
    input.after !== undefined
      ? (redactAuditValue(input.after) as Prisma.InputJsonValue)
      : undefined;

  const lastEvent = await tx.auditLog.findFirst({
    where: { tenantId: input.tenantId },
    orderBy: { auditId: "desc" },
    select: { hash: true },
  });

  const prevHash = lastEvent?.hash ?? null;
  const hash = computeAuditHash(
    {
      tenantId: input.tenantId,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      userId: input.userId ?? null,
      reason: input.reason ?? null,
      before: safeBefore ?? null,
      after: safeAfter ?? null,
    },
    prevHash,
  );

  const created = await tx.auditLog.create({
    data: {
      slug: generateSlug("aud", input.action),
      tenantId: input.tenantId,
      outletId: input.outletId ?? null,
      userId: input.userId ?? null,
      role: input.role ?? null,
      deviceId: input.deviceId ?? null,
      appVersion: input.appVersion ?? null,
      action: input.action,
      entity: input.entity,
      entityId: input.entityId ?? null,
      entitySlug: input.entitySlug ?? null,
      ...(safeBefore !== undefined ? { before: safeBefore } : {}),
      ...(safeAfter !== undefined ? { after: safeAfter } : {}),
      reason: input.reason ?? null,
      approvedBy: input.approvedBy ?? null,
      severity: input.severity ?? "info",
      prevHash,
      hash,
      deviceCreatedAt: input.deviceCreatedAt ?? null,
    },
  });

  const matchingRule = await tx.auditRule.findFirst({
    where: {
      tenantId: input.tenantId,
      ruleType: input.action,
      enabled: true,
    },
  });

  if (matchingRule) {
    await tx.auditAlert.create({
      data: {
        slug: generateSlug("alert", input.action),
        tenantId: input.tenantId,
        ruleId: matchingRule.ruleId,
        auditId: created.auditId,
      },
    });
  }

  return serializeAuditLog(created);
}

export async function recordAuditEvent(
  input: RecordAuditEventInput,
  tx?: Prisma.TransactionClient,
) {
  if (tx) {
    return writeAuditEventInTx(tx, input);
  }
  return withScopedTenantTx(
    input.tenantId,
    input.userId ?? input.tenantId,
    (scopedTx) => writeAuditEventInTx(scopedTx, input),
  );
}

export async function listAuditEvents(tenantId: string, query: ListAuditEventsQuery) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const where = buildAuditWhere(tenantId, query);

    const rows = await tx.auditLog.findMany({
      where,
      orderBy: { auditId: "desc" },
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { slug: query.cursor }, skip: 1 } : {}),
      include: {
        actor: { select: { slug: true, name: true, role: true } },
        approver: { select: { slug: true, name: true, role: true } },
      },
    });

    const hasMore = rows.length > query.limit;
    const items = hasMore ? rows.slice(0, query.limit) : rows;
    const lastItem = items.at(-1);

    return {
      items: items.map(serializeAuditLog),
      nextCursor: hasMore && lastItem ? lastItem.slug : null,
    };
  });
}

export async function getAuditEventBySlug(tenantId: string, slug: string) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const event = await tx.auditLog.findFirst({
      where: { tenantId, slug },
      include: {
        actor: { select: { slug: true, name: true, role: true } },
        approver: { select: { slug: true, name: true, role: true } },
      },
    });

    if (!event) {
      throw new AppError("Audit event not found", 404);
    }

    return serializeAuditLog(event);
  });
}

export async function getOrderTimelineBySlug(tenantId: string, orderSlug: string) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const events = await tx.auditLog.findMany({
      where: {
        tenantId,
        entity: "order",
        entitySlug: orderSlug,
      },
      orderBy: { auditId: "asc" },
      include: {
        actor: { select: { slug: true, name: true, role: true } },
        approver: { select: { slug: true, name: true, role: true } },
      },
    });

    return {
      orderSlug,
      events: events.map(serializeAuditLog),
    };
  });
}

export async function getAuditExceptions(tenantId: string, query: ListExceptionsQuery) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const baseWhere = buildAuditWhere(tenantId, {
      outletId: query.outletId,
      userId: query.userId,
      from: query.from,
      to: query.to,
    });

    const where: Prisma.AuditLogWhereInput = {
      ...baseWhere,
      OR: [
        { action: { in: [...EXCEPTION_ACTIONS] } },
        { severity: { in: ["warning", "critical"] } },
      ],
    };

    const [events, summary] = await Promise.all([
      tx.auditLog.findMany({
        where,
        orderBy: { auditId: "desc" },
        take: query.limit,
        include: {
          actor: { select: { slug: true, name: true, role: true } },
        },
      }),
      tx.auditLog.groupBy({
        by: ["action"],
        where,
        _count: { auditId: true },
      }),
    ]);

    return {
      items: events.map(serializeAuditLog),
      countsByAction: summary.map((entry) => ({
        action: entry.action,
        count: entry._count.auditId,
      })),
    };
  });
}

export async function listAuditRules(tenantId: string) {
  return withScopedTenantTx(tenantId, tenantId, (tx) =>
    tx.auditRule.findMany({
      where: { tenantId },
      orderBy: { ruleType: "asc" },
    }),
  );
}

export async function upsertAuditRuleBySlug(
  tenantId: string,
  slug: string,
  body: UpsertAuditRuleBody,
) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const existing = await tx.auditRule.findFirst({
      where: { tenantId, slug },
    });

    if (existing) {
      return tx.auditRule.update({
        where: { ruleId: existing.ruleId },
        data: {
          ruleType: body.ruleType,
          threshold: body.threshold as Prisma.InputJsonValue,
          notifyRoles: body.notifyRoles,
          enabled: body.enabled,
        },
      });
    }

    return tx.auditRule.create({
      data: {
        slug,
        tenantId,
        ruleType: body.ruleType,
        threshold: body.threshold as Prisma.InputJsonValue,
        notifyRoles: body.notifyRoles,
        enabled: body.enabled,
      },
    });
  });
}

export async function listAuditAlerts(tenantId: string, query: ListAuditAlertsQuery) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const where: Prisma.AuditAlertWhereInput = { tenantId };
    if (query.status) {
      where.status = query.status;
    }

    const rows = await tx.auditAlert.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: query.limit + 1,
      ...(query.cursor ? { cursor: { slug: query.cursor }, skip: 1 } : {}),
      include: {
        rule: true,
        auditLog: true,
        acknowledger: { select: { slug: true, name: true, role: true } },
      },
    });

    const hasMore = rows.length > query.limit;
    const items = hasMore ? rows.slice(0, query.limit) : rows;
    const lastItem = items.at(-1);

    return {
      items: items.map((alert) => ({
        ...alert,
        auditId: alert.auditId.toString(),
        auditLog: serializeAuditLog(alert.auditLog),
      })),
      nextCursor: hasMore && lastItem ? lastItem.slug : null,
    };
  });
}

export async function updateAuditAlertStatusBySlug(
  tenantId: string,
  slug: string,
  actorUserId: string | undefined,
  body: UpdateAuditAlertBody,
) {
  return withScopedTenantTx(tenantId, actorUserId ?? tenantId, async (tx) => {
    const existing = await tx.auditAlert.findFirst({
      where: { tenantId, slug },
    });

    if (!existing) {
      throw new AppError("Audit alert not found", 404);
    }

    const updated = await tx.auditAlert.update({
      where: { alertId: existing.alertId },
      data: {
        status: body.status,
        acknowledgedBy: actorUserId ?? null,
        acknowledgedAt: new Date(),
        note: body.note ?? null,
      },
    });

    return {
      ...updated,
      auditId: updated.auditId.toString(),
    };
  });
}

export async function verifyAuditChain(tenantId: string) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const events = await tx.auditLog.findMany({
      where: { tenantId },
      orderBy: { auditId: "asc" },
    });

    let expectedPrevHash: string | null = null;
    let verifiedThroughSlug: string | null = null;
    let latestHash: string | null = null;

    for (const event of events) {
      const recomputedHash = computeAuditHash(
        {
          tenantId: event.tenantId,
          action: event.action,
          entity: event.entity,
          entityId: event.entityId,
          userId: event.userId,
          reason: event.reason,
          before: event.before,
          after: event.after,
        },
        expectedPrevHash,
      );

      if (event.prevHash !== expectedPrevHash || event.hash !== recomputedHash) {
        return {
          valid: false,
          checkedCount: events.length,
          verifiedThroughSlug,
          firstBrokenSlug: event.slug,
          latestHash,
          firstAuditId: events[0]?.auditId.toString() ?? null,
          lastAuditId: events[events.length - 1]?.auditId.toString() ?? null,
          verifiedAt: new Date().toISOString(),
          checkpoints: [],
        };
      }

      expectedPrevHash = event.hash;
      latestHash = event.hash;
      verifiedThroughSlug = event.slug;
    }

    // Group recent sealed events into hourly checkpoints (most recent 4 buckets)
    const bucketMap = new Map<
      string,
      { label: string; count: number; firstId: string; lastId: string; tailHash: string }
    >();
    for (const event of events) {
      const d = event.createdAt;
      const hourStart = new Date(d);
      hourStart.setMinutes(0, 0, 0);
      const key = hourStart.toISOString();
      const idStr = event.auditId.toString();
      const existing = bucketMap.get(key);
      if (!existing) {
        bucketMap.set(key, {
          label: hourStart.toISOString(),
          count: 1,
          firstId: idStr,
          lastId: idStr,
          tailHash: event.hash ?? "",
        });
      } else {
        existing.count += 1;
        existing.lastId = idStr;
        existing.tailHash = event.hash ?? "";
      }
    }
    const checkpoints = Array.from(bucketMap.values()).reverse().slice(0, 4);

    return {
      valid: true,
      checkedCount: events.length,
      verifiedThroughSlug,
      firstBrokenSlug: null,
      latestHash,
      firstAuditId: events[0]?.auditId.toString() ?? null,
      lastAuditId: events[events.length - 1]?.auditId.toString() ?? null,
      verifiedAt: new Date().toISOString(),
      checkpoints,
    };
  });
}

export async function exportAuditEventsCsv(
  tenantId: string,
  actorUserId: string | undefined,
  filters: ExportAuditEventsBody,
) {
  return withScopedTenantTx(tenantId, actorUserId ?? tenantId, async (tx) => {
    const where = buildAuditWhere(tenantId, filters);
    const events = await tx.auditLog.findMany({
      where,
      orderBy: { auditId: "desc" },
      take: 5000,
    });

    // Audit of the audit: record the export itself inside the same tx
    await recordAuditEvent(
      {
        tenantId,
        ...(actorUserId ? { userId: actorUserId } : {}),
        action: "audit.export",
        entity: "audit_log",
        after: { exportedCount: events.length, filters },
        severity: "notice",
      },
      tx,
    );

    const headers = [
      "slug",
      "createdAt",
      "outletId",
      "userId",
      "role",
      "action",
      "entity",
      "entitySlug",
      "severity",
      "reason",
      "approvedBy",
      "hash",
    ];

    const lines = [
      headers.join(","),
      ...events.map((e) =>
        [
          e.slug,
          e.createdAt.toISOString(),
          e.outletId,
          e.userId,
          e.role,
          e.action,
          e.entity,
          e.entitySlug,
          e.severity,
          e.reason,
          e.approvedBy,
          e.hash,
        ]
          .map(escapeCsvCell)
          .join(","),
      ),
    ];

    return {
      csv: lines.join("\n"),
      count: events.length,
    };
  });
}
