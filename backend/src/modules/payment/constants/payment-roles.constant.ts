import { Role } from "@/modules/auth/enums/role.enum.js";

export const PAYMENT_ROLES = {
  CONFIG_READ: [Role.OWNER, Role.ADMIN, Role.MANAGER, Role.BRANCH_MANAGER] as const,
  CONFIG_MANAGE: [Role.OWNER, Role.ADMIN] as const,
  CHECKOUT: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
  ] as const,
  BILLS_READ: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
    Role.WAITER,
  ] as const,
  RECEIPT_READ: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
    Role.ACCOUNTANT,
  ] as const,
  REFUND_APPROVE: [Role.OWNER, Role.ADMIN, Role.MANAGER, Role.BRANCH_MANAGER] as const,
  REPORTS_READ: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.ACCOUNTANT,
  ] as const,
} as const;
