export {
  SyncChangeOperation,
  SyncConflictType,
  SyncEventStatus,
  SyncEventType,
  SyncResolutionStatus,
} from "../../../../generated/prisma/client.js";

export enum OfflineCapability {
  OFFLINE_CASH_CHECKOUT = "offline_cash_checkout",
  OFFLINE_PROVISIONAL_RECEIPT = "offline_provisional_receipt",
  OFFLINE_LOCAL_KOT = "offline_local_kot",
}
