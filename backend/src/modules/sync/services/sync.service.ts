import crypto from "node:crypto";
import { AppError } from "@/error/app-error.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { generateSlug } from "@/utils/slug.js";
import { SYNC_POLICY } from "../constants/sync-roles.constant.js";
import {
  OfflineCapability,
  SyncChangeOperation,
  SyncConflictType,
  SyncEventStatus,
  SyncResolutionStatus,
} from "../enums/sync.enum.js";

function computeEventDigest(ev: {
  eventId: string;
  clientOrderUuid: string;
  type: string;
  occurredAt: string;
  payload: unknown;
}): string {
  const canonical = JSON.stringify({
    eventId: ev.eventId,
    clientOrderUuid: ev.clientOrderUuid,
    type: ev.type,
    occurredAt: ev.occurredAt,
    payload: ev.payload,
  });
  return crypto.createHash("sha256").update(canonical).digest("hex");
}

function signLeasePayload(payload: string): string {
  const secret = process.env.JWT_SECRET || "chiyapos-dev-lease-key";
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export async function issueOfflineLease(
  auth: AuthContext,
  deviceId: string,
  input: {
    outletId: string;
    shiftId?: string | undefined;
    catalogVersion: string;
    durationHours: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const device = await tx.device.findFirst({
      where: { tenantId: auth.tenantId, deviceId, revokedAt: null },
    });
    if (!device) {
      throw new AppError("Active device not found", 404, "DEVICE_NOT_FOUND");
    }
    const outlet = await tx.outlet.findFirst({
      where: { tenantId: auth.tenantId, outletId: input.outletId },
    });
    if (!outlet) {
      throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    }

    const expiresAt = new Date(
      Date.now() + input.durationHours * 60 * 60 * 1000,
    );
    const capabilities = [
      OfflineCapability.OFFLINE_CASH_CHECKOUT,
      OfflineCapability.OFFLINE_PROVISIONAL_RECEIPT,
      OfflineCapability.OFFLINE_LOCAL_KOT,
    ];
    const sigInput = `${auth.tenantId}:${input.outletId}:${deviceId}:${auth.userId}:${expiresAt.toISOString()}`;
    const signature = signLeasePayload(sigInput);

    const lease = await tx.deviceOfflineLease.create({
      data: {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        deviceId,
        actorUserId: auth.userId,
        shiftId: input.shiftId ?? null,
        catalogVersion: input.catalogVersion,
        capabilities,
        signature,
        expiresAt,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "sync.lease_issued",
        entity: "device_offline_lease",
        entityId: lease.leaseId,
        after: {
          deviceId,
          expiresAt: expiresAt.toISOString(),
          capabilities,
        },
        severity: "info",
      },
      tx,
    );

    return {
      leaseId: lease.leaseId,
      tenantId: lease.tenantId,
      outletId: lease.outletId,
      deviceId: lease.deviceId,
      actorUserId: lease.actorUserId,
      catalogVersion: lease.catalogVersion,
      capabilities,
      signature: lease.signature,
      serverTimeIso: new Date().toISOString(),
      issuedAt: lease.issuedAt.toISOString(),
      expiresAt: lease.expiresAt.toISOString(),
    };
  });
}

export async function getSyncBootstrap(auth: AuthContext, outletId?: string) {
  return withTenantTx(auth, async (tx) => {
    const targetOutlet = await tx.outlet.findFirst({
      where: {
        tenantId: auth.tenantId,
        ...(outletId ? { outletId } : {}),
      },
      orderBy: { createdAt: "asc" },
    });
    if (!targetOutlet) {
      throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    }

    const [categories, items, latestChange] = await Promise.all([
      tx.category.findMany({
        where: { tenantId: auth.tenantId, isAvailable: true },
        orderBy: { sortOrder: "asc" },
        select: {
          categoryId: true,
          slug: true,
          nameEn: true,
          nameNe: true,
          sortOrder: true,
        },
      }),
      tx.menuItem.findMany({
        where: { tenantId: auth.tenantId, isAvailable: true },
        select: {
          itemId: true,
          slug: true,
          sku: true,
          categoryId: true,
          nameEn: true,
          nameNe: true,
          basePricePaisa: true,
          taxCategory: true,
          outletOverrides: {
            where: { outletId: targetOutlet.outletId },
            select: { priceOverridePaisa: true, isAvailable: true },
          },
        },
      }),
      tx.syncChange.findFirst({
        where: { tenantId: auth.tenantId },
        orderBy: { revision: "desc" },
        select: { revision: true },
      }),
    ]);

    return {
      catalogVersion: `rev-${latestChange?.revision?.toString() ?? "0"}`,
      pricingVersion: "v2",
      protocolVersion: SYNC_POLICY.PROTOCOL_VERSION,
      serverTimeIso: new Date().toISOString(),
      cursor: latestChange?.revision?.toString() ?? "0",
      outlet: {
        outletId: targetOutlet.outletId,
        slug: targetOutlet.slug,
        name: targetOutlet.name,
        vatRateBp: targetOutlet.vatRateBp,
        serviceChargeBp: targetOutlet.serviceChargeBp,
        timezone: targetOutlet.timezone,
      },
      categories,
      items: items
        .filter((i) => i.outletOverrides[0]?.isAvailable ?? true)
        .map((i) => ({
          itemId: i.itemId,
          slug: i.slug,
          sku: i.sku,
          categoryId: i.categoryId,
          nameEn: i.nameEn,
          nameNe: i.nameNe,
          effectivePricePaisa: (
            i.outletOverrides[0]?.priceOverridePaisa ?? i.basePricePaisa
          ).toString(),
          taxMode: i.taxCategory,
        })),
    };
  });
}

export async function pushSyncEvents(
  auth: AuthContext,
  events: Array<{
    eventId: string;
    clientOrderUuid: string;
    deviceId: string;
    sequence: string;
    type: string;
    protocolVersion: number;
    occurredAt: string;
    leaseId?: string | null | undefined;
    catalogVersion: string;
    pricingVersion: string;
    payload: {
      orderType: "dine_in" | "takeaway";
      outletId: string;
      shiftId?: string | null | undefined;
      localOrderNumber: string;
      items: Array<{
        itemId: string;
        variantId?: string | null | undefined;
        quantity: number;
        unitPricePaisa: string;
        nameEn: string;
      }>;
      subtotalPaisa: string;
      taxPaisa: string;
      totalPaisa: string;
      cashTenderedPaisa: string;
      changeDuePaisa: string;
    };
  }>,
) {
  const results: Array<{
    eventId: string;
    outcome: SyncEventStatus;
    serverOrderId?: string | null;
    conflictId?: string | null;
    code?: string;
    version?: number;
  }> = [];

  for (const ev of events) {
    const digest = computeEventDigest({
      eventId: ev.eventId,
      clientOrderUuid: ev.clientOrderUuid,
      type: ev.type,
      occurredAt: ev.occurredAt,
      payload: ev.payload,
    });

    const outcome = await withTenantTx(auth, async (tx) => {
      // 1. Check durable idempotency receipt
      const existingReceipt = await tx.syncReceipt.findFirst({
        where: {
          tenantId: auth.tenantId,
          OR: [
            { deviceId: ev.deviceId, eventId: ev.eventId },
            { clientOrderUuid: ev.clientOrderUuid },
          ],
        },
      });

      if (existingReceipt) {
        if (existingReceipt.payloadDigest === digest) {
          return {
            eventId: ev.eventId,
            outcome: SyncEventStatus.duplicate,
            serverOrderId: existingReceipt.serverOrderId,
            version: existingReceipt.serverVersion,
          };
        }

        const conflict = await tx.syncConflict.create({
          data: {
            tenantId: auth.tenantId,
            outletId: ev.payload.outletId,
            deviceId: ev.deviceId,
            eventId: ev.eventId,
            clientOrderUuid: ev.clientOrderUuid,
            conflictType: SyncConflictType.digest_mismatch,
            reason: "Same event/client UUID submitted with different payload digest",
            localSnapshot: ev.payload,
            serverSnapshot: { existingDigest: existingReceipt.payloadDigest },
            capturedPaisa: BigInt(ev.payload.totalPaisa),
          },
        });
        return {
          eventId: ev.eventId,
          outcome: SyncEventStatus.conflict,
          conflictId: conflict.conflictId,
          code: "DIGEST_MISMATCH",
        };
      }

      // 2. Verify device registration & revocation status
      const device = await tx.device.findFirst({
        where: { tenantId: auth.tenantId, deviceId: ev.deviceId },
      });
      if (!device || device.revokedAt) {
        const conflict = await tx.syncConflict.create({
          data: {
            tenantId: auth.tenantId,
            outletId: ev.payload.outletId,
            deviceId: ev.deviceId,
            eventId: ev.eventId,
            clientOrderUuid: ev.clientOrderUuid,
            conflictType: SyncConflictType.device_revoked,
            reason: "Device unregistered or revoked; captured cash evidence preserved for recovery",
            localSnapshot: ev.payload,
            capturedPaisa: BigInt(ev.payload.totalPaisa),
          },
        });
        return {
          eventId: ev.eventId,
          outcome: SyncEventStatus.quarantined,
          conflictId: conflict.conflictId,
          code: "DEVICE_REVOKED",
        };
      }

      // 3. Recompute authoritative subtotal from catalog items
      const itemIds = ev.payload.items.map((i) => i.itemId);
      const dbItems = await tx.menuItem.findMany({
        where: { tenantId: auth.tenantId, itemId: { in: itemIds } },
        include: {
          outletOverrides: { where: { outletId: ev.payload.outletId } },
        },
      });
      const itemMap = new Map(dbItems.map((i) => [i.itemId, i]));

      let serverSubtotal = 0n;
      for (const line of ev.payload.items) {
        const dbItem = itemMap.get(line.itemId);
        if (!dbItem) {
          const conflict = await tx.syncConflict.create({
            data: {
              tenantId: auth.tenantId,
              outletId: ev.payload.outletId,
              deviceId: ev.deviceId,
              eventId: ev.eventId,
              clientOrderUuid: ev.clientOrderUuid,
              conflictType: SyncConflictType.catalog_missing,
              reason: `Menu item ${line.nameEn} missing from server catalog`,
              localSnapshot: ev.payload,
              capturedPaisa: BigInt(ev.payload.totalPaisa),
            },
          });
          return {
            eventId: ev.eventId,
            outcome: SyncEventStatus.conflict,
            conflictId: conflict.conflictId,
            code: "CATALOG_MISSING",
          };
        }
        const effectivePrice =
          dbItem.outletOverrides[0]?.priceOverridePaisa ?? dbItem.basePricePaisa;
        serverSubtotal += effectivePrice * BigInt(line.quantity);
      }

      const claimedSubtotal = BigInt(ev.payload.subtotalPaisa);
      if (serverSubtotal !== claimedSubtotal) {
        const conflict = await tx.syncConflict.create({
          data: {
            tenantId: auth.tenantId,
            outletId: ev.payload.outletId,
            deviceId: ev.deviceId,
            eventId: ev.eventId,
            clientOrderUuid: ev.clientOrderUuid,
            conflictType: SyncConflictType.price_mismatch,
            reason: `Offline subtotal ${claimedSubtotal.toString()} differs from authoritative ${serverSubtotal.toString()}`,
            localSnapshot: ev.payload,
            serverSnapshot: { serverSubtotalPaisa: serverSubtotal.toString() },
            capturedPaisa: BigInt(ev.payload.totalPaisa),
          },
        });
        return {
          eventId: ev.eventId,
          outcome: SyncEventStatus.conflict,
          conflictId: conflict.conflictId,
          code: "PRICE_MISMATCH",
        };
      }

      // 4. Create authoritative CafeOrder + OrderItems + SyncReceipt + SyncChange
      const orderNumber = `OFF-${ev.payload.localOrderNumber}`;
      const order = await tx.cafeOrder.create({
        data: {
          tenantId: auth.tenantId,
          outletId: ev.payload.outletId,
          slug: generateSlug(orderNumber),
          orderNumber,
          orderType: ev.payload.orderType,
          status: "paid",
          subtotalPaisa: BigInt(ev.payload.subtotalPaisa),
          vatPaisa: BigInt(ev.payload.taxPaisa),
          totalPaisa: BigInt(ev.payload.totalPaisa),
          paymentMethod: "cash",
          paymentStatus: "paid",
          paidAt: new Date(ev.occurredAt),
          createdById: auth.userId,
          items: ev.payload.items,
          orderItems: {
            create: ev.payload.items.map((line) => ({
              tenant: { connect: { tenantId: auth.tenantId } },
              menuItemId: line.itemId,
              variantId: line.variantId ?? null,
              itemNameSnapshot: line.nameEn,
              quantity: line.quantity,
              unitPricePaisa: BigInt(line.unitPricePaisa),
              lineSubtotalPaisa: BigInt(line.unitPricePaisa) * BigInt(line.quantity),
              lineTotalPaisa: BigInt(line.unitPricePaisa) * BigInt(line.quantity),
            })),
          },
        },
      });

      await tx.syncReceipt.create({
        data: {
          tenantId: auth.tenantId,
          outletId: ev.payload.outletId,
          deviceId: ev.deviceId,
          eventId: ev.eventId,
          clientOrderUuid: ev.clientOrderUuid,
          eventType: "offline_order_checkout",
          payloadDigest: digest,
          outcome: SyncEventStatus.applied,
          serverOrderId: order.orderId,
          serverVersion: 1,
          resultJson: { orderNumber: order.orderNumber },
        },
      });

      await tx.syncChange.create({
        data: {
          tenantId: auth.tenantId,
          outletId: ev.payload.outletId,
          entityType: "cafe_order",
          entityId: order.orderId,
          operation: SyncChangeOperation.upsert,
          version: 1,
          payload: {
            orderId: order.orderId,
            orderNumber: order.orderNumber,
            totalPaisa: order.totalPaisa.toString(),
          },
        },
      });

      await auditService.recordAuditEvent(
        {
          tenantId: auth.tenantId,
          outletId: ev.payload.outletId,
          userId: auth.userId,
          role: auth.role,
          action: "sync.offline_order_applied",
          entity: "cafe_order",
          entityId: order.orderId,
          after: {
            orderNumber: order.orderNumber,
            totalPaisa: order.totalPaisa.toString(),
            clientOrderUuid: ev.clientOrderUuid,
          },
          severity: "info",
        },
        tx,
      );

      return {
        eventId: ev.eventId,
        outcome: SyncEventStatus.applied,
        serverOrderId: order.orderId,
        version: 1,
      };
    });

    results.push(outcome);
  }

  return { results };
}

export async function pullSyncChanges(
  auth: AuthContext,
  sinceCursor?: string,
  limit = 50,
) {
  return withTenantTx(auth, async (tx) => {
    const sinceRev = sinceCursor ? BigInt(sinceCursor) : 0n;
    const rows = await tx.syncChange.findMany({
      where: {
        tenantId: auth.tenantId,
        revision: { gt: sinceRev },
      },
      orderBy: { revision: "asc" },
      take: limit,
    });

    const nextCursor =
      rows.length > 0
        ? rows[rows.length - 1]!.revision.toString()
        : sinceRev.toString();

    return {
      cursor: nextCursor,
      hasMore: rows.length === limit,
      changes: rows.map((r) => ({
        changeId: r.changeId,
        revision: r.revision.toString(),
        outletId: r.outletId,
        entityType: r.entityType,
        entityId: r.entityId,
        operation: r.operation,
        version: r.version,
        payload: r.payload,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  });
}

export async function recordDeviceHeartbeat(
  auth: AuthContext,
  input: {
    deviceId: string;
    appVersion?: string | undefined;
    protocolVersion: number;
    lastCursor?: string | undefined;
    pendingCount: number;
    conflictCount: number;
    storageWarn: boolean;
    clientTimeIso?: string | undefined;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const serverNow = new Date();
    const skewMs = input.clientTimeIso
      ? Math.abs(serverNow.getTime() - new Date(input.clientTimeIso).getTime())
      : 0;

    const state = await tx.deviceSyncState.upsert({
      where: { deviceId: input.deviceId },
      create: {
        tenantId: auth.tenantId,
        outletId: auth.assignedOutletId ?? null,
        deviceId: input.deviceId,
        appVersion: input.appVersion ?? null,
        protocolVer: input.protocolVersion,
        lastCursor: input.lastCursor ?? null,
        pendingCount: input.pendingCount,
        conflictCount: input.conflictCount,
        storageWarn: input.storageWarn,
        clockSkewMs: skewMs,
        lastContactAt: serverNow,
      },
      update: {
        appVersion: input.appVersion ?? null,
        protocolVer: input.protocolVersion,
        lastCursor: input.lastCursor ?? null,
        pendingCount: input.pendingCount,
        conflictCount: input.conflictCount,
        storageWarn: input.storageWarn,
        clockSkewMs: skewMs,
        lastContactAt: serverNow,
      },
    });

    await tx.device.updateMany({
      where: { tenantId: auth.tenantId, deviceId: input.deviceId },
      data: {
        lastSeenAt: serverNow,
        pendingOrdersCount: input.pendingCount,
        syncStatus: input.conflictCount > 0 ? "error" : "online",
      },
    });

    return {
      deviceId: state.deviceId,
      serverTimeIso: serverNow.toISOString(),
      clockSkewMs: skewMs,
      clockSkewAlert: skewMs > SYNC_POLICY.MAX_CLOCK_SKEW_MS,
    };
  });
}

export async function getSyncStatus(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const [states, openConflicts] = await Promise.all([
      tx.deviceSyncState.findMany({
        where: { tenantId: auth.tenantId },
        orderBy: { lastContactAt: "desc" },
      }),
      tx.syncConflict.count({
        where: { tenantId: auth.tenantId, status: SyncResolutionStatus.open },
      }),
    ]);
    return {
      openConflicts,
      devices: states.map((s) => ({
        deviceId: s.deviceId,
        outletId: s.outletId,
        appVersion: s.appVersion,
        lastCursor: s.lastCursor,
        pendingCount: s.pendingCount,
        conflictCount: s.conflictCount,
        storageWarn: s.storageWarn,
        clockSkewMs: s.clockSkewMs,
        lastContactAt: s.lastContactAt.toISOString(),
      })),
    };
  });
}

export async function listSyncConflicts(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const rows = await tx.syncConflict.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return rows.map((c) => ({
      conflictId: c.conflictId,
      outletId: c.outletId,
      deviceId: c.deviceId,
      eventId: c.eventId,
      clientOrderUuid: c.clientOrderUuid,
      conflictType: c.conflictType,
      status: c.status,
      reason: c.reason,
      localSnapshot: c.localSnapshot,
      serverSnapshot: c.serverSnapshot,
      capturedPaisa: c.capturedPaisa.toString(),
      resolutionNote: c.resolutionNote,
      resolvedAt: c.resolvedAt?.toISOString() ?? null,
      createdAt: c.createdAt.toISOString(),
    }));
  });
}

export async function resolveSyncConflict(
  auth: AuthContext,
  conflictId: string,
  input: {
    status: "approved_compensating" | "rejected_voided" | "dismissed";
    note: string;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.syncConflict.findFirst({
      where: { tenantId: auth.tenantId, conflictId },
    });
    if (!existing) {
      throw new AppError("Sync conflict not found", 404, "CONFLICT_NOT_FOUND");
    }
    if (existing.status !== SyncResolutionStatus.open) {
      throw new AppError("Sync conflict already resolved", 409, "CONFLICT_ALREADY_RESOLVED");
    }

    const updated = await tx.syncConflict.update({
      where: { conflictId },
      data: {
        status: input.status,
        resolvedById: auth.userId,
        resolutionNote: input.note,
        resolvedAt: new Date(),
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: existing.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "sync.conflict_resolved",
        entity: "sync_conflict",
        entityId: conflictId,
        after: { status: input.status, note: input.note },
        reason: input.note,
        severity: "notice",
      },
      tx,
    );

    return {
      conflictId: updated.conflictId,
      status: updated.status,
      resolvedAt: updated.resolvedAt?.toISOString() ?? null,
    };
  });
}
