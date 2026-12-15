import Dexie, { type Table } from "dexie";
import type { SyncEventStatus, SyncEventType } from "../enums/sync.enum";

export interface LocalDeviceContext {
  id: string; // "current"
  tenantSlug: string;
  outletId: string;
  deviceId: string;
  leaseId: string | null;
  leaseExpiresAt: string | null;
  catalogVersion: string;
  pricingVersion: string;
  vatRateBp: number;
  serviceChargeBp: number;
  lastServerTimeIso: string | null;
  lastSyncAt: string | null;
  nextSequence: number;
}

export interface LocalCategory {
  categoryId: string;
  slug: string;
  nameEn: string;
  nameNe: string | null;
  sortOrder: number;
}

export interface LocalCatalogItem {
  itemId: string;
  slug: string;
  sku: string;
  categoryId: string;
  nameEn: string;
  nameNe: string | null;
  effectivePricePaisa: string;
  taxMode: string;
}

export interface LocalOrderRecord {
  clientOrderUuid: string;
  localOrderNumber: string;
  outletId: string;
  orderType: "dine_in" | "takeaway";
  subtotalPaisa: string;
  taxPaisa: string;
  totalPaisa: string;
  cashTenderedPaisa: string;
  changeDuePaisa: string;
  localStatus: SyncEventStatus;
  serverOrderId: string | null;
  createdAt: string;
}

export interface OutboxEventRecord {
  eventId: string;
  clientOrderUuid: string;
  deviceId: string;
  sequence: number;
  type: SyncEventType;
  protocolVersion: number;
  occurredAt: string;
  leaseId: string | null;
  catalogVersion: string;
  pricingVersion: string;
  payload: unknown;
  status: SyncEventStatus;
  attempts: number;
  lastErrorCode: string | null;
  nextAttemptAt: number;
  createdAt: string;
}

export interface LocalReceiptSnapshot {
  clientOrderUuid: string;
  localOrderNumber: string;
  isProvisional: boolean;
  outletName: string;
  totalPaisa: string;
  cashTenderedPaisa: string;
  changeDuePaisa: string;
  items: Array<{
    nameEn: string;
    quantity: number;
    unitPricePaisa: string;
  }>;
  createdAt: string;
}

export interface SyncMetadataRecord {
  key: string;
  value: string;
}

export class ChiyaPosLocalDb extends Dexie {
  deviceContext!: Table<LocalDeviceContext, string>;
  categories!: Table<LocalCategory, string>;
  catalogItems!: Table<LocalCatalogItem, string>;
  localOrders!: Table<LocalOrderRecord, string>;
  outboxEvents!: Table<OutboxEventRecord, string>;
  receiptSnapshots!: Table<LocalReceiptSnapshot, string>;
  syncMetadata!: Table<SyncMetadataRecord, string>;

  constructor(scopeKey: string) {
    super(`chiyapos_${scopeKey}`);
    this.version(1).stores({
      deviceContext: "id",
      categories: "categoryId, sortOrder",
      catalogItems: "itemId, categoryId, sku",
      localOrders: "clientOrderUuid, localOrderNumber, localStatus, createdAt",
      outboxEvents: "eventId, clientOrderUuid, sequence, status, nextAttemptAt",
      receiptSnapshots: "clientOrderUuid, localOrderNumber, createdAt",
      syncMetadata: "key",
    });
  }
}

const dbInstances = new Map<string, ChiyaPosLocalDb>();

export function getScopedLocalDb(
  tenantSlug: string,
  outletId: string,
  deviceSlug: string,
): ChiyaPosLocalDb {
  const scopeKey = `${tenantSlug}_${outletId}_${deviceSlug}`.replace(
    /[^a-zA-Z0-9_-]/g,
    "_",
  );
  let db = dbInstances.get(scopeKey);
  if (!db) {
    db = new ChiyaPosLocalDb(scopeKey);
    dbInstances.set(scopeKey, db);
  }
  return db;
}
