export {
  OrderStatus,
  OrderType,
  PosPaymentMethod,
  TableStatus,
} from "../../../../generated/prisma/client.js";

export enum OrderLifecycleStatus {
  DRAFT = "draft",
  HELD = "held",
  CONFIRMED = "confirmed",
  CANCELLED = "cancelled",
  VOIDED = "voided",
  COMPLETED = "completed",
}
