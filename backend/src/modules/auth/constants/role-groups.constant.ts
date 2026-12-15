import { Role } from "../enums/role.enum.js";

export const ROLE_GROUPS = {
  PLATFORM_ONLY: [Role.PLATFORM_ADMIN] as const,
  OWNER_ONLY: [Role.OWNER] as const,
  OWNER_AND_ADMIN: [Role.OWNER, Role.ADMIN] as const,
  MANAGEMENT: [Role.OWNER, Role.ADMIN, Role.MANAGER, Role.BRANCH_MANAGER] as const,
  MANAGEMENT_CANONICAL: [Role.OWNER, Role.MANAGER] as const,
  DASHBOARD_ACCESS: [
    Role.OWNER,
    Role.MANAGER,
    Role.CASHIER,
    Role.BARISTA,
    Role.WAITER,
    Role.ACCOUNTANT,
    Role.INVENTORY_MANAGER,
  ] as const,
  AUDIT_READ: [Role.OWNER, Role.MANAGER, Role.CASHIER, Role.ACCOUNTANT] as const,
  AUDIT_EXPORT: [Role.OWNER, Role.ACCOUNTANT] as const,
  DEVICE_MANAGE: [Role.OWNER, Role.MANAGER] as const,
} as const;
