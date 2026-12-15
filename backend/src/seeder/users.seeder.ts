import type { UserRole } from "../../generated/prisma/client.js";
import { prisma } from "@/lib/dbConnect.js";
import { hashSecret } from "@/utils/password.js";
import { slugify } from "@/utils/slug.js";

interface SeedUserInput {
  name: string;
  email: string;
  password: string;
  role:
    | "PLATFORM_ADMIN"
    | "ADMIN"
    | "OWNER"
    | "BRANCH_MANAGER"
    | "EMPLOYEE"
    | "ACCOUNTANT"
    | "INVENTORY_MANAGER"
    | "CASHIER"
    | "BARISTA"
    | "WAITER";
  isActive: boolean;
  isVerified: boolean;
}

const ROLE_MAP: Record<SeedUserInput["role"], UserRole> = {
  PLATFORM_ADMIN: "platform_admin",
  ADMIN: "admin",
  OWNER: "owner",
  BRANCH_MANAGER: "branch_manager",
  EMPLOYEE: "employee",
  ACCOUNTANT: "accountant",
  INVENTORY_MANAGER: "inventory_manager",
  CASHIER: "cashier",
  BARISTA: "barista",
  WAITER: "waiter",
};

const SEED_USERS: SeedUserInput[] = [
  {
    name: "Platform Administrator",
    email: "platformadmin@gmail.com",
    password: "password",
    role: "PLATFORM_ADMIN",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Business Administrator",
    email: "admin@gmail.com",
    password: "password",
    role: "ADMIN",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Business Owner",
    email: "owner@gmail.com",
    password: "password",
    role: "OWNER",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Branch Manager",
    email: "manager@gmail.com",
    password: "password",
    role: "BRANCH_MANAGER",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Sales Employee",
    email: "employee@gmail.com",
    password: "password",
    role: "EMPLOYEE",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Accountant",
    email: "accountant@gmail.com",
    password: "password",
    role: "ACCOUNTANT",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Inventory Manager",
    email: "inventory@gmail.com",
    password: "password",
    role: "INVENTORY_MANAGER",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Cashier",
    email: "cashier@gmail.com",
    password: "password",
    role: "CASHIER",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Barista",
    email: "barista@gmail.com",
    password: "password",
    role: "BARISTA",
    isActive: true,
    isVerified: true,
  },
  {
    name: "Waiter",
    email: "waiter@gmail.com",
    password: "password",
    role: "WAITER",
    isActive: true,
    isVerified: true,
  },
];

export async function seedUsers(roleIdByKey: Map<UserRole, string>): Promise<number> {
  const tenant = await prisma.tenant.upsert({
    where: { slug: "brezza-demo-cafe" },
    update: {},
    create: {
      slug: "brezza-demo-cafe",
      name: "Brezza Demo Café",
      planId: "pro",
      status: "active",
    },
  });

  await prisma.outlet.upsert({
    where: { slug: "thamel-flagship" },
    update: {},
    create: {
      slug: "thamel-flagship",
      tenantId: tenant.tenantId,
      name: "Thamel Flagship",
      address: "Thamel, Kathmandu",
    },
  });

  let seededCount = 0;

  for (const item of SEED_USERS) {
    const mappedRole = ROLE_MAP[item.role];
    const roleId = roleIdByKey.get(mappedRole) ?? null;
    const passwordHash = await hashSecret(item.password);
    const pinHash = await hashSecret("1234");
    const slug = `usr-${slugify(item.role.replace(/_/g, "-"))}`;

    await prisma.user.upsert({
      where: { slug },
      update: {
        name: item.name,
        email: item.email.toLowerCase(),
        role: mappedRole,
        roleId,
        passwordHash,
        pinHash,
        isActive: item.isActive,
        isVerified: item.isVerified,
        status: item.isActive ? "active" : "inactive",
      },
      create: {
        slug,
        tenantId: tenant.tenantId,
        name: item.name,
        email: item.email.toLowerCase(),
        role: mappedRole,
        roleId,
        passwordHash,
        pinHash,
        isActive: item.isActive,
        isVerified: item.isVerified,
        status: item.isActive ? "active" : "inactive",
      },
    });

    seededCount += 1;
  }

  return seededCount;
}
