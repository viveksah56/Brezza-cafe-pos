import {
  fetchSyncBootstrap,
  pullSyncChangesApi,
  pushSyncEventsApi,
  sendSyncHeartbeatApi,
} from "../api/sync.api";
import { getScopedLocalDb } from "../db/local-db";
import { SyncEventStatus } from "../enums/sync.enum";

export async function bootstrapLocalCatalog(params: {
  tenantSlug: string;
  outletId?: string;
  deviceSlug: string;
  deviceId: string;
}) {
  const data = await fetchSyncBootstrap(params.outletId);
  const db = getScopedLocalDb(
    params.tenantSlug,
    data.outlet.outletId,
    params.deviceSlug,
  );

  await db.transaction(
    "rw",
    [db.deviceContext, db.categories, db.catalogItems, db.syncMetadata],
    async () => {
      const existing = await db.deviceContext.get("current");
      await db.deviceContext.put({
        id: "current",
        tenantSlug: params.tenantSlug,
        outletId: data.outlet.outletId,
        deviceId: params.deviceId,
        leaseId: existing?.leaseId ?? null,
        leaseExpiresAt: existing?.leaseExpiresAt ?? null,
        catalogVersion: data.catalogVersion,
        pricingVersion: data.pricingVersion,
        vatRateBp: data.outlet.vatRateBp,
        serviceChargeBp: data.outlet.serviceChargeBp,
        lastServerTimeIso: data.serverTimeIso,
        lastSyncAt: new Date().toISOString(),
        nextSequence: existing?.nextSequence ?? 1,
      });

      await db.categories.clear();
      await db.categories.bulkPut(data.categories);
      await db.catalogItems.clear();
      await db.catalogItems.bulkPut(data.items);
      await db.syncMetadata.put({ key: "cursor", value: data.cursor });
    },
  );

  return data;
}

function computeBackoffMs(attempts: number): number {
  const base = Math.min(60_000, 1000 * 2 ** Math.min(attempts, 6));
  const jitter = Math.floor(Math.random() * 500);
  return base + jitter;
}

export async function runOutboxSyncOnce(params: {
  tenantSlug: string;
  outletId: string;
  deviceSlug: string;
  deviceId: string;
}) {
  const exec = async () => {
    const db = getScopedLocalDb(
      params.tenantSlug,
      params.outletId,
      params.deviceSlug,
    );
    const now = Date.now();
    const pending = await db.outboxEvents
      .where("status")
      .anyOf([SyncEventStatus.QUEUED, SyncEventStatus.RETRY_WAIT])
      .filter((ev) => ev.nextAttemptAt <= now)
      .sortBy("sequence");

    if (pending.length > 0) {
      const batch = pending.slice(0, 20);
      try {
        const res = await pushSyncEventsApi(
          batch.map((ev) => ({
            eventId: ev.eventId,
            clientOrderUuid: ev.clientOrderUuid,
            deviceId: ev.deviceId,
            sequence: String(ev.sequence),
            type: ev.type,
            protocolVersion: ev.protocolVersion,
            occurredAt: ev.occurredAt,
            leaseId: ev.leaseId,
            catalogVersion: ev.catalogVersion,
            pricingVersion: ev.pricingVersion,
            payload: ev.payload,
          })),
        );

        await db.transaction(
          "rw",
          [db.outboxEvents, db.localOrders],
          async () => {
            for (const r of res.results) {
              await db.outboxEvents.update(r.eventId, {
                status: r.outcome,
                lastErrorCode: r.code ?? null,
              });
              const ev = batch.find((b) => b.eventId === r.eventId);
              if (ev) {
                await db.localOrders.update(ev.clientOrderUuid, {
                  localStatus: r.outcome,
                  serverOrderId: r.serverOrderId ?? null,
                });
              }
            }
          },
        );
      } catch {
        await db.transaction("rw", [db.outboxEvents], async () => {
          for (const ev of batch) {
            const nextAttempts = ev.attempts + 1;
            await db.outboxEvents.update(ev.eventId, {
              status: SyncEventStatus.RETRY_WAIT,
              attempts: nextAttempts,
              nextAttemptAt: Date.now() + computeBackoffMs(nextAttempts),
            });
          }
        });
      }
    }

    const cursorMeta = await db.syncMetadata.get("cursor");
    const pull = await pullSyncChangesApi(cursorMeta?.value);
    if (pull.cursor) {
      await db.syncMetadata.put({ key: "cursor", value: pull.cursor });
    }

    const remainingPending = await db.outboxEvents
      .where("status")
      .anyOf([SyncEventStatus.QUEUED, SyncEventStatus.RETRY_WAIT])
      .count();
    const conflictCount = await db.outboxEvents
      .where("status")
      .anyOf([SyncEventStatus.CONFLICT, SyncEventStatus.QUARANTINED])
      .count();

    await sendSyncHeartbeatApi({
      deviceId: params.deviceId,
      pendingCount: remainingPending,
      conflictCount,
      lastCursor: pull.cursor,
      clientTimeIso: new Date().toISOString(),
    });

    return { remainingPending, conflictCount };
  };

  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request(
      `chiyapos_sync_${params.tenantSlug}_${params.deviceSlug}`,
      { ifAvailable: true },
      async (lock) => {
        if (!lock) return { remainingPending: 0, conflictCount: 0 };
        return exec();
      },
    );
  }

  return exec();
}
