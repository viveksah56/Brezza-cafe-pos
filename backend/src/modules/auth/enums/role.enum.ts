export { UserRole } from "../../../../generated/prisma/client.js";

/**
 * Canonical application role enum matching persisted `UserRole` values.
 * Single source of truth for backend role checks.
 */
export enum Role {
  PLATFORM_ADMIN = "platform_admin",
  ADMIN = "admin",
  OWNER = "owner",
  BRANCH_MANAGER = "branch_manager",
  MANAGER = "manager",
  CASHIER = "cashier",
  BARISTA = "barista",
  WAITER = "waiter",
  EMPLOYEE = "employee",
  ACCOUNTANT = "accountant",
  INVENTORY_MANAGER = "inventory_manager",
}
