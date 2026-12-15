import { Role } from "@/modules/auth/enums/role.enum.js";

export const CUSTOMER_ROLES = {
  READ: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
    Role.ACCOUNTANT,
  ] as const,
  WRITE: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
  ] as const,
  CREDIT_POLICY_MANAGE: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
  ] as const,
  CREDIT_WRITE_OFF: [Role.OWNER, Role.ADMIN] as const,
} as const;
