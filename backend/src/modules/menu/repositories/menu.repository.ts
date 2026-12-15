import type { Prisma } from "../../../../generated/prisma/client.js";

export async function listCategories(
  tx: Prisma.TransactionClient,
  tenantId: string,
  includeUnavailable = true,
) {
  return tx.category.findMany({
    where: {
      tenantId,
      deletedAt: null,
      ...(includeUnavailable ? {} : { isAvailable: true }),
    },
    orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
  });
}

export async function findCategoryById(
  tx: Prisma.TransactionClient,
  tenantId: string,
  categoryId: string,
) {
  return tx.category.findFirst({
    where: { tenantId, categoryId, deletedAt: null },
  });
}

export async function listMenuItems(
  tx: Prisma.TransactionClient,
  tenantId: string,
  params: {
    categoryId?: string;
    search?: string;
    includeArchived?: boolean;
    skip: number;
    take: number;
  },
) {
  const where: Prisma.MenuItemWhereInput = {
    tenantId,
    ...(params.includeArchived ? {} : { deletedAt: null }),
    ...(params.categoryId ? { categoryId: params.categoryId } : {}),
    ...(params.search
      ? {
          OR: [
            { nameEn: { contains: params.search, mode: "insensitive" } },
            { nameNe: { contains: params.search, mode: "insensitive" } },
            { sku: { contains: params.search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    tx.menuItem.findMany({
      where,
      include: {
        category: true,
        variants: {
          where: { deletedAt: null },
          orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
        },
        outletOverrides: true,
        modifierGroups: {
          orderBy: { displayOrder: "asc" },
          include: {
            group: {
              include: {
                modifiers: {
                  where: { deletedAt: null },
                  orderBy: [{ sortOrder: "asc" }, { titleEn: "asc" }],
                },
              },
            },
          },
        },
      },
      orderBy: [{ category: { sortOrder: "asc" } }, { nameEn: "asc" }],
      skip: params.skip,
      take: params.take,
    }),
    tx.menuItem.count({ where }),
  ]);

  return { items, total };
}

export async function findMenuItemById(
  tx: Prisma.TransactionClient,
  tenantId: string,
  itemId: string,
) {
  return tx.menuItem.findFirst({
    where: { tenantId, itemId },
    include: {
      category: true,
      variants: {
        where: { deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { nameEn: "asc" }],
      },
      outletOverrides: true,
      modifierGroups: {
        orderBy: { displayOrder: "asc" },
        include: {
          group: {
            include: {
              modifiers: {
                where: { deletedAt: null },
                orderBy: [{ sortOrder: "asc" }, { titleEn: "asc" }],
              },
            },
          },
        },
      },
    },
  });
}

export async function listModifierGroups(
  tx: Prisma.TransactionClient,
  tenantId: string,
) {
  return tx.modifierGroup.findMany({
    where: { tenantId, deletedAt: null },
    include: {
      modifiers: {
        where: { deletedAt: null },
        orderBy: [{ sortOrder: "asc" }, { titleEn: "asc" }],
      },
    },
    orderBy: { titleEn: "asc" },
  });
}
