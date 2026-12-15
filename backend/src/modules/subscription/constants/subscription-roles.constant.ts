import { Role } from "@/modules/auth/enums/role.enum.js";

export const SUBSCRIPTION_ROLES = {
  READ: [Role.OWNER, Role.MANAGER, Role.ACCOUNTANT] as const,
  MANAGE: [Role.OWNER] as const,
  INVOICES: [Role.OWNER, Role.ACCOUNTANT] as const,
  PLATFORM: [Role.PLATFORM_ADMIN] as const,
} as const;
