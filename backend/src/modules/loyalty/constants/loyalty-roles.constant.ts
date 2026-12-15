import { Role } from "@/modules/auth/enums/role.enum.js";

export const LOYALTY_ROLES = {
  READ: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
    Role.ACCOUNTANT,
  ] as const,
  REDEEM: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
  ] as const,
  PROGRAM_MANAGE: [Role.OWNER, Role.ADMIN] as const,
  ADJUST: [Role.OWNER, Role.ADMIN, Role.MANAGER, Role.BRANCH_MANAGER] as const,
} as const;
