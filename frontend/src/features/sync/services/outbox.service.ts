import {
  getScopedLocalDb,
  type LocalOrderRecord,
  type LocalReceiptSnapshot,
  type OutboxEventRecord,
} from "../db/local-db";
import { SyncEventStatus, SyncEventType } from "../enums/sync.enum";

export interface OfflineCheckoutInput {
  tenantSlug: string;
  outletId: string;
  outletName: string;
  deviceSlug: string;
  deviceId: string;
  orderType: "dine_in" | "takeaway";
  shiftId?: string | null;
  items: Array<{
    itemId: string;
    variantId?: string | null;
    quantity: number;
    unitPricePaisa: string;
    nameEn: string;
  }>;
  cashTenderedPaisa: string;
}

export interface OfflineCheckoutResult {
  order: LocalOrderRecord;
  receipt: LocalReceiptSnapshot;
  event: OutboxEventRecord;
}

export async function commitOfflineCashSale(
  input: OfflineCheckoutInput,
): Promise<OfflineCheckoutResult> {
  const db = getScopedLocalDb(
    input.tenantSlug,
    input.outletId,
    input.deviceSlug,
  );

  return db.transaction(
    "rw",
    [db.deviceContext, db.localOrders, db.outboxEvents, db.receiptSnapshots],
    async () => {
      const ctx = await db.deviceContext.get("current");
      if (!ctx) {
        throw new Error(
          "Offline catalog not bootstrapped yet. Connect online once before offline checkout.",
        );
      }
      if (
        ctx.leaseExpiresAt &&
        new Date(ctx.leaseExpiresAt).getTime() <= Date.now()
      ) {
        throw new Error(
          "Offline authorization lease expired. Reconnect online to renew.",
        );
      }

      // Deterministic BigInt paisa arithmetic (no floating point)
      let subtotal = 0n;
      for (const line of input.items) {
        subtotal += BigInt(line.unitPricePaisa) * BigInt(line.quantity);
      }
      const vatBp = BigInt(ctx.vatRateBp ?? 1300);
      const tax = (subtotal * vatBp + 5000n) / 10000n;
      const total = subtotal + tax;
      const tendered = BigInt(input.cashTenderedPaisa);
      if (tendered < total) {
        throw new Error("Cash tendered is less than order total.");
      }
      const changeDue = tendered - total;

      const seq = ctx.nextSequence ?? 1;
      const clientOrderUuid = crypto.randomUUID();
      const eventId = crypto.randomUUID();
      const nowIso = new Date().toISOString();
      const localOrderNumber = `${seq}`.padStart(4, "0");

      const payload = {
        orderType: input.orderType,
        outletId: input.outletId,
        shiftId: input.shiftId ?? null,
        localOrderNumber,
        items: input.items,
        subtotalPaisa: subtotal.toString(),
        taxPaisa: tax.toString(),
        totalPaisa: total.toString(),
        cashTenderedPaisa: tendered.toString(),
        changeDuePaisa: changeDue.toString(),
      };

      const order: LocalOrderRecord = {
        clientOrderUuid,
        localOrderNumber,
        outletId: input.outletId,
        orderType: input.orderType,
        subtotalPaisa: subtotal.toString(),
        taxPaisa: tax.toString(),
        totalPaisa: total.toString(),
        cashTenderedPaisa: tendered.toString(),
        changeDuePaisa: changeDue.toString(),
        localStatus: SyncEventStatus.QUEUED,
        serverOrderId: null,
        createdAt: nowIso,
      };

      const receipt: LocalReceiptSnapshot = {
        clientOrderUuid,
        localOrderNumber,
        isProvisional: true,
        outletName: input.outletName,
        totalPaisa: total.toString(),
        cashTenderedPaisa: tendered.toString(),
        changeDuePaisa: changeDue.toString(),
        items: input.items.map((i) => ({
          nameEn: i.nameEn,
          quantity: i.quantity,
          unitPricePaisa: i.unitPricePaisa,
        })),
        createdAt: nowIso,
      };

      const event: OutboxEventRecord = {
        eventId,
        clientOrderUuid,
        deviceId: input.deviceId,
        sequence: seq,
        type: SyncEventType.OFFLINE_ORDER_CHECKOUT,
        protocolVersion: 1,
        occurredAt: nowIso,
        leaseId: ctx.leaseId,
        catalogVersion: ctx.catalogVersion,
        pricingVersion: ctx.pricingVersion,
        payload,
        status: SyncEventStatus.QUEUED,
        attempts: 0,
        lastErrorCode: null,
        nextAttemptAt: Date.now(),
        createdAt: nowIso,
      };

      await db.deviceContext.put({
        ...ctx,
        nextSequence: seq + 1,
      });
      await db.localOrders.put(order);
      await db.receiptSnapshots.put(receipt);
      await db.outboxEvents.put(event);

      return { order, receipt, event };
    },
  );
}
