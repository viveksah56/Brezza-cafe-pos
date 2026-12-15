import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { formatPaisaString, parsePaisaString } from "@/modules/pricing/domain/money.js";
import type { PricingLineInput } from "@/modules/pricing/domain/pricing.types.js";
import { generateSlug } from "@/utils/slug.js";
import type { Prisma } from "../../../../generated/prisma/client.js";
import * as menuRepo from "../repositories/menu.repository.js";

function serializeCategory(c: {
  categoryId: string;
  tenantId: string;
  slug: string;
  code: string;
  nameEn: string;
  nameNe: string | null;
  sortOrder: number;
  isAvailable: boolean;
  version: bigint;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    categoryId: c.categoryId,
    tenantId: c.tenantId,
    slug: c.slug,
    code: c.code,
    nameEn: c.nameEn,
    nameNe: c.nameNe,
    sortOrder: c.sortOrder,
    isAvailable: c.isAvailable,
    version: c.version.toString(),
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

function serializeModifier(m: {
  modifierId: string;
  groupId: string;
  code: string;
  titleEn: string;
  titleNe: string | null;
  priceDeltaPaisa: bigint;
  isAvailable: boolean;
  sortOrder: number;
  version: bigint;
}) {
  return {
    modifierId: m.modifierId,
    groupId: m.groupId,
    code: m.code,
    titleEn: m.titleEn,
    titleNe: m.titleNe,
    priceDeltaPaisa: formatPaisaString(m.priceDeltaPaisa),
    isAvailable: m.isAvailable,
    sortOrder: m.sortOrder,
    version: m.version.toString(),
  };
}

function serializeModifierGroup(g: {
  groupId: string;
  slug: string;
  titleEn: string;
  titleNe: string | null;
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
  version: bigint;
  modifiers?: Array<{
    modifierId: string;
    groupId: string;
    code: string;
    titleEn: string;
    titleNe: string | null;
    priceDeltaPaisa: bigint;
    isAvailable: boolean;
    sortOrder: number;
    version: bigint;
  }>;
}) {
  return {
    groupId: g.groupId,
    slug: g.slug,
    titleEn: g.titleEn,
    titleNe: g.titleNe,
    minSelections: g.minSelections,
    maxSelections: g.maxSelections,
    isRequired: g.isRequired,
    version: g.version.toString(),
    modifiers: (g.modifiers ?? []).map(serializeModifier),
  };
}

function serializeMenuItem(
  item: NonNullable<Awaited<ReturnType<typeof menuRepo.findMenuItemById>>>,
  outletId?: string,
) {
  const itemLevelOverride = outletId
    ? item.outletOverrides.find((o) => o.outletId === outletId && o.variantId === null)
    : undefined;

  const baseEffectivePricePaisa =
    itemLevelOverride?.priceOverridePaisa ?? item.basePricePaisa;

  const globalAvailable =
    item.deletedAt === null &&
    item.isActive &&
    item.isAvailable &&
    item.category.deletedAt === null &&
    item.category.isAvailable;

  const outletAvailable = outletId
    ? globalAvailable && (itemLevelOverride ? itemLevelOverride.isAvailable : true)
    : globalAvailable;

  return {
    itemId: item.itemId,
    tenantId: item.tenantId,
    categoryId: item.categoryId,
    category: serializeCategory(item.category),
    slug: item.slug,
    sku: item.sku,
    nameEn: item.nameEn,
    nameNe: item.nameNe,
    description: item.description,
    basePricePaisa: formatPaisaString(item.basePricePaisa),
    effectivePricePaisa: formatPaisaString(baseEffectivePricePaisa),
    currency: item.currency,
    taxCategory: item.taxCategory,
    isActive: item.isActive,
    isAvailable: item.isAvailable,
    effectiveAvailable: outletAvailable,
    isArchived: item.deletedAt !== null,
    imageUrl: item.imageUrl,
    version: item.version.toString(),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    variants: item.variants.map((v) => {
      const variantOverride = outletId
        ? item.outletOverrides.find(
            (o) => o.outletId === outletId && o.variantId === v.variantId,
          )
        : undefined;
      let resolvedVariantPrice =
        variantOverride?.priceOverridePaisa ??
        v.explicitPricePaisa ??
        baseEffectivePricePaisa + v.priceAdjustmentPaisa;
      if (resolvedVariantPrice < 0n) resolvedVariantPrice = 0n;
      return {
        variantId: v.variantId,
        code: v.code,
        nameEn: v.nameEn,
        nameNe: v.nameNe,
        priceAdjustmentPaisa: v.priceAdjustmentPaisa.toString(),
        explicitPricePaisa:
          v.explicitPricePaisa !== null ? formatPaisaString(v.explicitPricePaisa) : null,
        effectivePricePaisa: formatPaisaString(resolvedVariantPrice),
        isAvailable:
          v.isAvailable && (variantOverride ? variantOverride.isAvailable : true),
        sortOrder: v.sortOrder,
        version: v.version.toString(),
      };
    }),
    modifierGroups: item.modifierGroups
      .filter((img) => img.group.deletedAt === null)
      .map((img) => ({
        displayOrder: img.displayOrder,
        ...serializeModifierGroup(img.group),
      })),
  };
}

export async function listCategories(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const rows = await menuRepo.listCategories(tx, auth.tenantId, true);
    return rows.map(serializeCategory);
  });
}

export async function createCategory(
  auth: AuthContext,
  input: {
    code: string;
    slug?: string;
    nameEn: string;
    nameNe?: string | null;
    sortOrder: number;
    isAvailable: boolean;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const slug = input.slug ?? generateSlug(input.nameEn);
    const created = await tx.category.create({
      data: {
        tenantId: auth.tenantId,
        code: input.code,
        slug,
        nameEn: input.nameEn,
        nameNe: input.nameNe ?? null,
        sortOrder: input.sortOrder,
        isAvailable: input.isAvailable,
      },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.category.created",
        entity: "Category",
        entityId: created.categoryId,
        after: { code: created.code, nameEn: created.nameEn },
        severity: "info",
      },
      tx,
    );
    return serializeCategory(created);
  });
}

export async function updateCategory(
  auth: AuthContext,
  categoryId: string,
  input: {
    nameEn?: string;
    nameNe?: string | null;
    sortOrder?: number;
    isAvailable?: boolean;
    expectedVersion?: string;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await menuRepo.findCategoryById(tx, auth.tenantId, categoryId);
    if (!existing) throw new AppError("Menu category not found", 404, "CATEGORY_NOT_FOUND");
    if (input.expectedVersion && existing.version.toString() !== input.expectedVersion) {
      throw new AppError("Category version conflict", 409, "CATALOG_VERSION_CONFLICT");
    }
    const updated = await tx.category.update({
      where: { categoryId: existing.categoryId },
      data: {
        ...(input.nameEn !== undefined ? { nameEn: input.nameEn } : {}),
        ...(input.nameNe !== undefined ? { nameNe: input.nameNe } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
        version: { increment: 1n },
      },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.category.updated",
        entity: "Category",
        entityId: updated.categoryId,
        after: { nameEn: updated.nameEn, isAvailable: updated.isAvailable },
        severity: "info",
      },
      tx,
    );
    return serializeCategory(updated);
  });
}

export async function listMenuItems(
  auth: AuthContext,
  query: {
    categoryId?: string;
    search?: string;
    includeArchived?: boolean;
    page: number;
    limit: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await menuRepo.listMenuItems(tx, auth.tenantId, {
      ...(query.categoryId !== undefined ? { categoryId: query.categoryId } : {}),
      ...(query.search !== undefined ? { search: query.search } : {}),
      ...(query.includeArchived !== undefined
        ? { includeArchived: query.includeArchived }
        : {}),
      skip,
      take: query.limit,
    });
    return {
      items: items.map((i) => serializeMenuItem(i)),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  });
}

export async function getMenuItem(auth: AuthContext, itemId: string) {
  return withTenantTx(auth, async (tx) => {
    const item = await menuRepo.findMenuItemById(tx, auth.tenantId, itemId);
    if (!item) throw new AppError("Menu item not found", 404, "MENU_ITEM_NOT_FOUND");
    return serializeMenuItem(item);
  });
}

export async function createMenuItem(
  auth: AuthContext,
  input: {
    categoryId: string;
    sku: string;
    slug?: string;
    nameEn: string;
    nameNe?: string | null;
    description?: string | null;
    basePricePaisa: string;
    taxCategory: "taxable" | "exempt";
    isActive: boolean;
    isAvailable: boolean;
    imageUrl?: string | null;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const category = await menuRepo.findCategoryById(tx, auth.tenantId, input.categoryId);
    if (!category) throw new AppError("Menu category not found", 404, "CATEGORY_NOT_FOUND");

    const basePricePaisa = parsePaisaString(input.basePricePaisa);
    const slug = input.slug ?? generateSlug(input.nameEn);

    const created = await tx.menuItem.create({
      data: {
        tenantId: auth.tenantId,
        categoryId: category.categoryId,
        sku: input.sku,
        slug,
        nameEn: input.nameEn,
        nameNe: input.nameNe ?? null,
        description: input.description ?? null,
        basePricePaisa,
        currency: "NPR",
        taxCategory: input.taxCategory,
        isActive: input.isActive,
        isAvailable: input.isAvailable,
        imageUrl: input.imageUrl ?? null,
      },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.item.created",
        entity: "MenuItem",
        entityId: created.itemId,
        after: {
          sku: created.sku,
          nameEn: created.nameEn,
          basePricePaisa: formatPaisaString(created.basePricePaisa),
        },
        severity: "info",
      },
      tx,
    );
    const full = await menuRepo.findMenuItemById(tx, auth.tenantId, created.itemId);
    return serializeMenuItem(full!);
  });
}

export async function updateMenuItem(
  auth: AuthContext,
  itemId: string,
  input: {
    categoryId?: string;
    nameEn?: string;
    nameNe?: string | null;
    description?: string | null;
    basePricePaisa?: string;
    taxCategory?: "taxable" | "exempt";
    isActive?: boolean;
    isAvailable?: boolean;
    imageUrl?: string | null;
    expectedVersion?: string;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await menuRepo.findMenuItemById(tx, auth.tenantId, itemId);
    if (!existing) throw new AppError("Menu item not found", 404, "MENU_ITEM_NOT_FOUND");
    if (input.expectedVersion && existing.version.toString() !== input.expectedVersion) {
      throw new AppError("Menu item version conflict", 409, "CATALOG_VERSION_CONFLICT");
    }
    if (input.categoryId) {
      const cat = await menuRepo.findCategoryById(tx, auth.tenantId, input.categoryId);
      if (!cat) throw new AppError("Menu category not found", 404, "CATEGORY_NOT_FOUND");
    }
    const updated = await tx.menuItem.update({
      where: { itemId: existing.itemId },
      data: {
        ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
        ...(input.nameEn !== undefined ? { nameEn: input.nameEn } : {}),
        ...(input.nameNe !== undefined ? { nameNe: input.nameNe } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.basePricePaisa !== undefined
          ? { basePricePaisa: parsePaisaString(input.basePricePaisa) }
          : {}),
        ...(input.taxCategory !== undefined ? { taxCategory: input.taxCategory } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
        version: { increment: 1n },
      },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.item.updated",
        entity: "MenuItem",
        entityId: updated.itemId,
        before: {
          nameEn: existing.nameEn,
          basePricePaisa: formatPaisaString(existing.basePricePaisa),
        },
        after: {
          nameEn: updated.nameEn,
          basePricePaisa: formatPaisaString(updated.basePricePaisa),
        },
        severity: "info",
      },
      tx,
    );
    const full = await menuRepo.findMenuItemById(tx, auth.tenantId, updated.itemId);
    return serializeMenuItem(full!);
  });
}

export async function archiveMenuItem(auth: AuthContext, itemId: string) {
  return withTenantTx(auth, async (tx) => {
    const existing = await menuRepo.findMenuItemById(tx, auth.tenantId, itemId);
    if (!existing) throw new AppError("Menu item not found", 404, "MENU_ITEM_NOT_FOUND");
    const updated = await tx.menuItem.update({
      where: { itemId: existing.itemId },
      data: {
        isActive: false,
        isAvailable: false,
        deletedAt: new Date(),
        version: { increment: 1n },
      },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.item.archived",
        entity: "MenuItem",
        entityId: updated.itemId,
        severity: "notice",
      },
      tx,
    );
    const full = await menuRepo.findMenuItemById(tx, auth.tenantId, updated.itemId);
    return serializeMenuItem(full!);
  });
}

export async function createVariant(
  auth: AuthContext,
  itemId: string,
  input: {
    code: string;
    nameEn: string;
    nameNe?: string | null;
    priceAdjustmentPaisa: string;
    explicitPricePaisa?: string | null;
    isAvailable: boolean;
    sortOrder: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const item = await menuRepo.findMenuItemById(tx, auth.tenantId, itemId);
    if (!item || item.deletedAt) {
      throw new AppError("Menu item not found", 404, "MENU_ITEM_NOT_FOUND");
    }
    const priceAdjustmentPaisa = parsePaisaString(input.priceAdjustmentPaisa, {
      allowNegative: true,
    });
    const explicitPricePaisa =
      input.explicitPricePaisa != null
        ? parsePaisaString(input.explicitPricePaisa)
        : null;
    if (explicitPricePaisa === null && item.basePricePaisa + priceAdjustmentPaisa < 0n) {
      throw new AppError("Variant resulting price cannot be negative", 422, "INVALID_VARIANT");
    }
    const variant = await tx.itemVariant.create({
      data: {
        tenantId: auth.tenantId,
        itemId: item.itemId,
        code: input.code,
        nameEn: input.nameEn,
        nameNe: input.nameNe ?? null,
        priceAdjustmentPaisa,
        explicitPricePaisa,
        isAvailable: input.isAvailable,
        sortOrder: input.sortOrder,
      },
    });
    await tx.menuItem.update({
      where: { itemId: item.itemId },
      data: { version: { increment: 1n } },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.variant.created",
        entity: "ItemVariant",
        entityId: variant.variantId,
        after: { itemId: item.itemId, code: variant.code, nameEn: variant.nameEn },
        severity: "info",
      },
      tx,
    );
    return {
      variantId: variant.variantId,
      itemId: variant.itemId,
      code: variant.code,
      nameEn: variant.nameEn,
      nameNe: variant.nameNe,
      priceAdjustmentPaisa: variant.priceAdjustmentPaisa.toString(),
      explicitPricePaisa:
        variant.explicitPricePaisa !== null
          ? formatPaisaString(variant.explicitPricePaisa)
          : null,
      isAvailable: variant.isAvailable,
      sortOrder: variant.sortOrder,
      version: variant.version.toString(),
    };
  });
}

export async function upsertOutletOverride(
  auth: AuthContext,
  itemId: string,
  outletId: string,
  input: {
    variantId?: string | null;
    priceOverridePaisa?: string | null;
    isAvailable: boolean;
  },
) {
  const scopedOutletId = resolveScopedOutletId(auth, outletId);
  if (!scopedOutletId) {
    throw new AppError("Outlet ID is required", 400, "OUTLET_NOT_FOUND");
  }

  return withTenantTx(auth, async (tx) => {
    const [outlet, item] = await Promise.all([
      tx.outlet.findFirst({ where: { tenantId: auth.tenantId, outletId: scopedOutletId } }),
      menuRepo.findMenuItemById(tx, auth.tenantId, itemId),
    ]);
    if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    if (!item || item.deletedAt) {
      throw new AppError("Menu item not found", 404, "MENU_ITEM_NOT_FOUND");
    }

    const variantId = input.variantId ?? null;
    if (variantId) {
      const ownsVariant = item.variants.some((v) => v.variantId === variantId);
      if (!ownsVariant) {
        throw new AppError("Variant does not belong to item", 422, "INVALID_VARIANT");
      }
    }

    const priceOverridePaisa =
      input.priceOverridePaisa != null
        ? parsePaisaString(input.priceOverridePaisa)
        : null;

    const existing = await tx.itemOutletOverride.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId: scopedOutletId,
        itemId: item.itemId,
        variantId,
      },
    });

    const override = existing
      ? await tx.itemOutletOverride.update({
          where: { overrideId: existing.overrideId },
          data: {
            priceOverridePaisa,
            isAvailable: input.isAvailable,
            version: { increment: 1n },
          },
        })
      : await tx.itemOutletOverride.create({
          data: {
            tenantId: auth.tenantId,
            outletId: scopedOutletId,
            itemId: item.itemId,
            variantId,
            priceOverridePaisa,
            isAvailable: input.isAvailable,
          },
        });

    await tx.menuItem.update({
      where: { itemId: item.itemId },
      data: { version: { increment: 1n } },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: scopedOutletId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.outlet_override.upserted",
        entity: "ItemOutletOverride",
        entityId: override.overrideId,
        after: {
          outletId: scopedOutletId,
          itemId: item.itemId,
          variantId,
          priceOverridePaisa:
            priceOverridePaisa !== null ? formatPaisaString(priceOverridePaisa) : null,
          isAvailable: override.isAvailable,
        },
        severity: "info",
      },
      tx,
    );

    return {
      overrideId: override.overrideId,
      outletId: override.outletId,
      itemId: override.itemId,
      variantId: override.variantId,
      priceOverridePaisa:
        override.priceOverridePaisa !== null
          ? formatPaisaString(override.priceOverridePaisa)
          : null,
      isAvailable: override.isAvailable,
      version: override.version.toString(),
    };
  });
}

export async function listModifierGroups(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const groups = await menuRepo.listModifierGroups(tx, auth.tenantId);
    return groups.map(serializeModifierGroup);
  });
}

export async function createModifierGroup(
  auth: AuthContext,
  input: {
    slug?: string;
    titleEn: string;
    titleNe?: string | null;
    minSelections: number;
    maxSelections: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const group = await tx.modifierGroup.create({
      data: {
        tenantId: auth.tenantId,
        slug: input.slug ?? generateSlug(input.titleEn),
        titleEn: input.titleEn,
        titleNe: input.titleNe ?? null,
        minSelections: input.minSelections,
        maxSelections: input.maxSelections,
        isRequired: input.minSelections > 0,
      },
      include: { modifiers: true },
    });
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "menu.modifier_group.created",
        entity: "ModifierGroup",
        entityId: group.groupId,
        after: { titleEn: group.titleEn },
        severity: "info",
      },
      tx,
    );
    return serializeModifierGroup(group);
  });
}

export async function updateModifierGroup(
  auth: AuthContext,
  groupId: string,
  input: {
    titleEn?: string;
    titleNe?: string | null;
    minSelections?: number;
    maxSelections?: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.modifierGroup.findFirst({
      where: { tenantId: auth.tenantId, groupId, deletedAt: null },
    });
    if (!existing) {
      throw new AppError("Modifier group not found", 404, "MODIFIER_GROUP_NOT_FOUND");
    }
    const minSel = input.minSelections ?? existing.minSelections;
    const maxSel = input.maxSelections ?? existing.maxSelections;
    if (maxSel < minSel) {
      throw new AppError(
        "maxSelections must be >= minSelections",
        422,
        "MODIFIER_LIMIT_EXCEEDED",
      );
    }
    const updated = await tx.modifierGroup.update({
      where: { groupId: existing.groupId },
      data: {
        ...(input.titleEn !== undefined ? { titleEn: input.titleEn } : {}),
        ...(input.titleNe !== undefined ? { titleNe: input.titleNe } : {}),
        minSelections: minSel,
        maxSelections: maxSel,
        isRequired: minSel > 0,
        version: { increment: 1n },
      },
      include: { modifiers: { where: { deletedAt: null } } },
    });
    return serializeModifierGroup(updated);
  });
}

export async function createModifier(
  auth: AuthContext,
  groupId: string,
  input: {
    code: string;
    titleEn: string;
    titleNe?: string | null;
    priceDeltaPaisa: string;
    isAvailable: boolean;
    sortOrder: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const group = await tx.modifierGroup.findFirst({
      where: { tenantId: auth.tenantId, groupId, deletedAt: null },
    });
    if (!group) {
      throw new AppError("Modifier group not found", 404, "MODIFIER_GROUP_NOT_FOUND");
    }
    const priceDeltaPaisa = parsePaisaString(input.priceDeltaPaisa);
    const mod = await tx.modifier.create({
      data: {
        tenantId: auth.tenantId,
        groupId: group.groupId,
        code: input.code,
        titleEn: input.titleEn,
        titleNe: input.titleNe ?? null,
        priceDeltaPaisa,
        isAvailable: input.isAvailable,
        sortOrder: input.sortOrder,
      },
    });
    return serializeModifier(mod);
  });
}

export async function assignModifierGroupsToItem(
  auth: AuthContext,
  itemId: string,
  groups: Array<{ groupId: string; displayOrder: number }>,
) {
  return withTenantTx(auth, async (tx) => {
    const item = await menuRepo.findMenuItemById(tx, auth.tenantId, itemId);
    if (!item || item.deletedAt) {
      throw new AppError("Menu item not found", 404, "MENU_ITEM_NOT_FOUND");
    }

    const groupIds = groups.map((g) => g.groupId);
    if (new Set(groupIds).size !== groupIds.length) {
      throw new AppError("Duplicate modifier group assignment", 422, "INVALID_MODIFIER");
    }

    if (groupIds.length > 0) {
      const foundGroups = await tx.modifierGroup.findMany({
        where: { tenantId: auth.tenantId, groupId: { in: groupIds }, deletedAt: null },
      });
      if (foundGroups.length !== groupIds.length) {
        throw new AppError("Modifier group not found", 404, "MODIFIER_GROUP_NOT_FOUND");
      }
    }

    await tx.itemModifierGroup.deleteMany({
      where: { tenantId: auth.tenantId, itemId: item.itemId },
    });

    if (groups.length > 0) {
      await tx.itemModifierGroup.createMany({
        data: groups.map((g) => ({
          tenantId: auth.tenantId,
          itemId: item.itemId,
          groupId: g.groupId,
          displayOrder: g.displayOrder,
        })),
      });
    }

    await tx.menuItem.update({
      where: { itemId: item.itemId },
      data: { version: { increment: 1n } },
    });

    const full = await menuRepo.findMenuItemById(tx, auth.tenantId, item.itemId);
    return serializeMenuItem(full!);
  });
}

export async function getPosCatalog(auth: AuthContext, outletIdParam?: string) {
  const scopedOutletId = resolveScopedOutletId(auth, outletIdParam ?? null);
  return withTenantTx(auth, async (tx) => {
    const outlet = scopedOutletId
      ? await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId, outletId: scopedOutletId },
        })
      : await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId },
          orderBy: { createdAt: "asc" },
        });
    if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");

    const categories = await menuRepo.listCategories(tx, auth.tenantId, false);
    const { items } = await menuRepo.listMenuItems(tx, auth.tenantId, {
      includeArchived: false,
      skip: 0,
      take: 500,
    });

    const activeItems = items
      .map((i) => serializeMenuItem(i, outlet.outletId))
      .filter((i) => i.effectiveAvailable);

    return {
      outletId: outlet.outletId,
      outletSlug: outlet.slug,
      outletName: outlet.name,
      categories: categories.map(serializeCategory),
      items: activeItems,
    };
  });
}

/**
 * MENU-002: Server-side validation and resolution of item, variant, and modifiers
 * within an authorized tenant + outlet transaction.
 */
export async function validateAndResolveCatalogLine(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    outletId: string;
    itemId: string;
    variantId?: string | null;
    quantity: number;
    expectedCatalogVersion?: string;
    modifiers?: ReadonlyArray<{ modifierId: string; quantity?: number }>;
  },
): Promise<PricingLineInput> {
  const item = await menuRepo.findMenuItemById(tx, params.tenantId, params.itemId);
  if (
    !item ||
    item.deletedAt !== null ||
    !item.isActive ||
    !item.isAvailable ||
    item.category.deletedAt !== null ||
    !item.category.isAvailable
  ) {
    throw new AppError(
      `Menu item ${params.itemId} is unavailable`,
      422,
      "ITEM_UNAVAILABLE",
    );
  }

  if (
    params.expectedCatalogVersion &&
    item.version.toString() !== params.expectedCatalogVersion
  ) {
    throw new AppError(
      `Catalog version changed for ${item.nameEn}`,
      409,
      "CATALOG_VERSION_CONFLICT",
    );
  }

  const itemOverride = item.outletOverrides.find(
    (o) => o.outletId === params.outletId && o.variantId === null,
  );
  if (itemOverride && !itemOverride.isAvailable) {
    throw new AppError(
      `Menu item ${item.nameEn} is unavailable at this outlet`,
      422,
      "ITEM_UNAVAILABLE",
    );
  }

  const baseOrOutletPrice = itemOverride?.priceOverridePaisa ?? item.basePricePaisa;

  let resolvedVariantId: string | null = null;
  let variantNameSnapshot: string | null = null;
  let unitPricePaisa = baseOrOutletPrice;

  if (params.variantId) {
    const variant = item.variants.find((v) => v.variantId === params.variantId);
    if (!variant || variant.deletedAt !== null || !variant.isAvailable) {
      throw new AppError("Invalid or unavailable variant", 422, "INVALID_VARIANT");
    }
    const variantOverride = item.outletOverrides.find(
      (o) => o.outletId === params.outletId && o.variantId === variant.variantId,
    );
    if (variantOverride && !variantOverride.isAvailable) {
      throw new AppError("Variant is unavailable at this outlet", 422, "INVALID_VARIANT");
    }
    resolvedVariantId = variant.variantId;
    variantNameSnapshot = variant.nameEn;
    unitPricePaisa =
      variantOverride?.priceOverridePaisa ??
      variant.explicitPricePaisa ??
      baseOrOutletPrice + variant.priceAdjustmentPaisa;
    if (unitPricePaisa < 0n) {
      throw new AppError("Resolved unit price cannot be negative", 422, "INVALID_VARIANT");
    }
  }

  // Modifier validation (MENU-002)
  const requestedModifiers = params.modifiers ?? [];
  const seenModifierIds = new Set<string>();
  const modifierLookup = new Map<
    string,
    {
      groupId: string;
      titleEn: string;
      priceDeltaPaisa: bigint;
      isAvailable: boolean;
    }
  >();

  for (const img of item.modifierGroups) {
    if (img.group.deletedAt !== null) continue;
    for (const m of img.group.modifiers) {
      if (m.deletedAt === null) {
        modifierLookup.set(m.modifierId, {
          groupId: img.groupId,
          titleEn: m.titleEn,
          priceDeltaPaisa: m.priceDeltaPaisa,
          isAvailable: m.isAvailable,
        });
      }
    }
  }

  const groupSelectionCounts = new Map<string, number>();
  const resolvedModifiers: PricingLineInput["modifiers"][number][] = [];

  for (const reqMod of requestedModifiers) {
    if (seenModifierIds.has(reqMod.modifierId)) {
      throw new AppError(
        "Duplicate modifier option in selection",
        422,
        "INVALID_MODIFIER",
      );
    }
    seenModifierIds.add(reqMod.modifierId);

    const mod = modifierLookup.get(reqMod.modifierId);
    if (!mod || !mod.isAvailable) {
      throw new AppError(
        "Invalid or unavailable modifier option",
        422,
        "INVALID_MODIFIER",
      );
    }

    const qty = reqMod.quantity ?? 1;
    if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
      throw new AppError("Invalid modifier quantity", 422, "INVALID_MODIFIER");
    }

    groupSelectionCounts.set(
      mod.groupId,
      (groupSelectionCounts.get(mod.groupId) ?? 0) + 1,
    );
    resolvedModifiers.push({
      modifierId: reqMod.modifierId,
      titleSnapshot: mod.titleEn,
      priceDeltaPaisa: mod.priceDeltaPaisa,
      quantity: qty,
    });
  }

  for (const img of item.modifierGroups) {
    if (img.group.deletedAt !== null) continue;
    const count = groupSelectionCounts.get(img.groupId) ?? 0;
    if (count < img.group.minSelections || count > img.group.maxSelections) {
      throw new AppError(
        `Modifier group "${img.group.titleEn}" requires between ${img.group.minSelections} and ${img.group.maxSelections} selections`,
        422,
        "MODIFIER_LIMIT_EXCEEDED",
      );
    }
  }

  return {
    menuItemId: item.itemId,
    variantId: resolvedVariantId,
    itemNameSnapshot: item.nameEn,
    variantNameSnapshot,
    taxCategory: item.taxCategory,
    quantity: params.quantity,
    unitPricePaisa,
    catalogVersion: item.version,
    modifiers: resolvedModifiers,
  };
}
