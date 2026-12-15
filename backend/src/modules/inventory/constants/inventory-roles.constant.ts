import { Role } from "@/modules/auth/enums/role.enum.js";

export const INVENTORY_ROLES = {
  CATALOG_READ: [
    Role.OWNER,
    Role.MANAGER,
    Role.INVENTORY_MANAGER,
    Role.ACCOUNTANT,
    Role.BARISTA,
    Role.CASHIER,
  ] as const,
  RECIPE_READ: [
    Role.OWNER,
    Role.MANAGER,
    Role.INVENTORY_MANAGER,
    Role.BARISTA,
    Role.CASHIER,
  ] as const,
  STOCK_WRITE: [Role.OWNER, Role.MANAGER, Role.INVENTORY_MANAGER] as const,
  STOCK_READ: [
    Role.OWNER,
    Role.MANAGER,
    Role.INVENTORY_MANAGER,
    Role.ACCOUNTANT,
  ] as const,
  APPROVE: [Role.OWNER, Role.MANAGER] as const,
  WASTE_RECORD: [
    Role.OWNER,
    Role.MANAGER,
    Role.INVENTORY_MANAGER,
    Role.BARISTA,
  ] as const,
  PROFITABILITY_READ: [Role.OWNER, Role.MANAGER, Role.ACCOUNTANT] as const,
} as const;
