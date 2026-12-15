import { Role } from "@/modules/auth/enums/role.enum.js";

export const SYNC_ROLES = {
  DEVICE_SYNC: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
    Role.BARISTA,
    Role.WAITER,
    Role.EMPLOYEE,
  ] as const,
  STATUS_READ: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
    Role.CASHIER,
  ] as const,
  CONFLICT_RESOLVE: [
    Role.OWNER,
    Role.ADMIN,
    Role.MANAGER,
    Role.BRANCH_MANAGER,
  ] as const,
} as const;

export const SYNC_POLICY = {
  MAX_BATCH_SIZE: 50,
  PROTOCOL_VERSION: 1,
  DEFAULT_LEASE_HOURS: 8,
  MAX_CLOCK_SKEW_MS: 5 * 60 * 1000,
} as const;
