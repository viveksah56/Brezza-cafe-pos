import { Role } from "@/modules/auth/enums/role.enum.js";

export const ORDER_ROLES = {
  DASHBOARD: [
    Role.OWNER,
    Role.MANAGER,
    Role.CASHIER,
    Role.BARISTA,
    Role.WAITER,
    Role.ACCOUNTANT,
    Role.INVENTORY_MANAGER,
  ] as const,
  POS_ORDER: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
    Role.WAITER,
  ] as const,
  POS_SETTLE: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
  ] as const,
  POS_LEGACY_PAY: [Role.OWNER, Role.MANAGER, Role.CASHIER] as const,
  POS_REFUND: [Role.OWNER, Role.MANAGER] as const,
  KDS: [Role.OWNER, Role.MANAGER, Role.CASHIER, Role.BARISTA] as const,
  TABLE_READ: [Role.OWNER, Role.MANAGER, Role.CASHIER, Role.WAITER] as const,
  TABLE_MANAGE: [Role.OWNER, Role.MANAGER] as const,
  SHIFT: [Role.OWNER, Role.MANAGER, Role.CASHIER] as const,
} as const;
