import type { UserRole } from "../../generated/prisma/client.js";
import { prisma } from "@/lib/dbConnect.js";
import { slugify } from "@/utils/slug.js";

export interface RoleSeedDefinition {
  key: UserRole;
  name: string;
  permissions: string[];
}

/**
 * Roles extracted from Product & Technical Documentation (Chapter 4 & Appendix A)
 * plus platform/back-office operational roles.
 */
export const SYSTEM_ROLES: RoleSeedDefinition[] = [
  {
    key: "platform_admin",
    name: "Platform Administrator",
    permissions: [
      "platform:tenants:manage",
      "platform:plans:manage",
      "platform:billing:manage",
      "platform:support:access",
      "platform:feature_flags:manage",
    ],
  },
  {
    key: "admin",
    name: "Business Administrator",
    permissions: [
      "outlets:manage",
      "menu:manage",
      "staff:manage",
      "reports:view",
      "audit:view",
      "devices:manage",
      "settings:manage",
    ],
  },
  {
    key: "owner",
    name: "Business Owner",
    permissions: [
      "orders:take",
      "payments:accept",
      "discounts:apply",
      "discounts:override",
      "orders:void",
      "orders:refund",
      "kds:update",
      "shifts:manage",
      "menu:manage",
      "stock:manage",
      "reports:sales",
      "reports:profit",
      "staff:manage",
      "billing:manage",
      "audit:full",
      "devices:manage",
    ],
  },
  {
    key: "branch_manager",
    name: "Branch Manager",
    permissions: [
      "orders:take",
      "payments:accept",
      "discounts:apply",
      "discounts:override",
      "orders:void",
      "orders:refund",
      "kds:update",
      "shifts:manage",
      "menu:edit",
      "stock:manage",
      "reports:sales",
      "audit:branch",
      "devices:register",
    ],
  },
  {
    key: "manager",
    name: "Manager",
    permissions: [
      "orders:take",
      "payments:accept",
      "discounts:apply",
      "discounts:override",
      "orders:void",
      "orders:refund",
      "kds:update",
      "shifts:manage",
      "menu:edit",
      "stock:manage",
      "reports:sales",
      "audit:branch",
    ],
  },
  {
    key: "cashier",
    name: "Cashier",
    permissions: [
      "orders:take",
      "payments:accept",
      "discounts:apply_within_limit",
      "kds:update",
      "shifts:own",
      "reports:own_shift",
    ],
  },
  {
    key: "barista",
    name: "Barista / Kitchen",
    permissions: ["kds:view", "kds:update"],
  },
  {
    key: "waiter",
    name: "Waiter",
    permissions: ["orders:take", "tables:view"],
  },
  {
    key: "employee",
    name: "Sales Employee",
    permissions: ["orders:take", "payments:accept", "customers:view"],
  },
  {
    key: "accountant",
    name: "Accountant",
    permissions: [
      "reports:sales",
      "reports:profit",
      "exports:tally",
      "compliance:vat_register",
      "audit:view",
      "audit:export",
    ],
  },
  {
    key: "inventory_manager",
    name: "Inventory Manager",
    permissions: [
      "stock:manage",
      "stock:count",
      "stock:waste",
      "recipes:manage",
      "suppliers:manage",
      "purchases:manage",
    ],
  },
];

export async function seedRoles(): Promise<Map<UserRole, string>> {
  const roleIdByKey = new Map<UserRole, string>();

  for (const roleDef of SYSTEM_ROLES) {
    const slug = `role-${slugify(roleDef.key.replace(/_/g, "-"))}`;

    const role = await prisma.role.upsert({
      where: { slug },
      update: {
        name: roleDef.name,
        key: roleDef.key,
        permissions: roleDef.permissions,
        isSystem: true,
      },
      create: {
        slug,
        name: roleDef.name,
        key: roleDef.key,
        permissions: roleDef.permissions,
        isSystem: true,
      },
    });

    roleIdByKey.set(role.key, role.roleId);
  }

  return roleIdByKey;
}
