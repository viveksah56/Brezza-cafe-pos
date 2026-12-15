import type { CanonicalRole } from "@/context";
import { UserRole } from "@/lib/enums/domain.enum";

export function normalizeClientRole(role?: string | null): CanonicalRole {
  switch (role?.trim().toLowerCase()) {
    case UserRole.PLATFORM_ADMIN:
      return UserRole.PLATFORM_ADMIN;
    case UserRole.OWNER:
    case UserRole.ADMIN:
      return UserRole.OWNER;
    case UserRole.BRANCH_MANAGER:
    case UserRole.MANAGER:
      return UserRole.MANAGER;
    case UserRole.BARISTA:
      return UserRole.BARISTA;
    case UserRole.WAITER:
      return UserRole.WAITER;
    case UserRole.ACCOUNTANT:
      return UserRole.ACCOUNTANT;
    case UserRole.INVENTORY_MANAGER:
      return UserRole.INVENTORY_MANAGER;
    case UserRole.CASHIER:
    case UserRole.EMPLOYEE:
    default:
      return UserRole.CASHIER;
  }
}

export function getDefaultRouteForRole(role?: string | null): string {
  switch (role?.trim().toLowerCase()) {
    case UserRole.PLATFORM_ADMIN:
      return "/admin";
    case UserRole.OWNER:
      return "/dashboard/owner";
    case UserRole.ADMIN:
      return "/dashboard/administration";
    case UserRole.BRANCH_MANAGER:
    case UserRole.MANAGER:
      return "/dashboard/manager";
    case UserRole.CASHIER:
      return "/dashboard/cashier";
    case UserRole.BARISTA:
      return "/dashboard/barista";
    case UserRole.WAITER:
      return "/dashboard/waiter";
    case UserRole.EMPLOYEE:
      return "/dashboard/staff";
    case UserRole.ACCOUNTANT:
      return "/dashboard/accounting";
    case UserRole.INVENTORY_MANAGER:
      return "/dashboard/inventory";
    default:
      return "/access-unavailable";
  }
}
