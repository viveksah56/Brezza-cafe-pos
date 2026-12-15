import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { DocumentPaperSize } from "@/documents/document.types.js";
import {
  addStyledSheet,
  createWorkbook,
  type ExcelColumnDefinition,
} from "@/documents/excel/excel.factory.js";
import {
  collectPdfBuffer,
  createPdfDocument,
  drawDocumentHeader,
} from "@/documents/pdf/pdf.factory.js";
import { INVENTORY_ROLES } from "../constants/inventory-roles.constant.js";
import type { Prisma } from "../../../../generated/prisma/client.js";
import {
  allocatePaisaByWeights,
  computeWeightedAverageIssue,
  escapeCsvCell,
  MILLI_SCALE,
} from "../domain/costing.js";

async function lockAndGetStockBalanceInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  outletId: string,
  ingredientId: string,
) {
  await tx.$executeRaw`
    INSERT INTO public.stock_balances (balance_id, tenant_id, outlet_id, ingredient_id, on_hand_milli, stock_value_paisa, version, updated_at)
    VALUES (gen_random_uuid(), ${tenantId}::uuid, ${outletId}::uuid, ${ingredientId}::uuid, 0, 0, 1, NOW())
    ON CONFLICT (tenant_id, outlet_id, ingredient_id) DO NOTHING
  `;
  const rows = await tx.$queryRaw<
    Array<{ balance_id: string; on_hand_milli: bigint; stock_value_paisa: bigint; version: bigint }>
  >`
    SELECT balance_id, on_hand_milli, stock_value_paisa, version
    FROM public.stock_balances
    WHERE tenant_id = ${tenantId}::uuid
      AND outlet_id = ${outletId}::uuid
      AND ingredient_id = ${ingredientId}::uuid
    FOR UPDATE
  `;
  return rows[0]!;
}

async function evaluateLowStockAlertInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  outletId: string,
  ingredientId: string,
  onHandMilli: bigint,
) {
  const ing = await tx.ingredient.findFirst({
    where: { tenantId, ingredientId },
    select: { reorderThresholdMilli: true, isActive: true, isArchived: true },
  });
  if (!ing || ing.isArchived || !ing.isActive) return;

  const threshold = ing.reorderThresholdMilli;
  const openAlert = await tx.inventoryAlert.findFirst({
    where: { tenantId, outletId, ingredientId, status: { in: ["open", "acknowledged"] } },
  });

  if (threshold > 0n && onHandMilli <= threshold) {
    if (!openAlert) {
      await tx.inventoryAlert.create({
        data: {
          tenantId,
          outletId,
          ingredientId,
          status: "open",
          onHandMilli,
          thresholdMilli: threshold,
        },
      });
    } else {
      await tx.inventoryAlert.update({
        where: { alertId: openAlert.alertId },
        data: { onHandMilli, thresholdMilli: threshold },
      });
    }
  } else if (openAlert && onHandMilli > threshold) {
    await tx.inventoryAlert.update({
      where: { alertId: openAlert.alertId },
      data: { status: "resolved", onHandMilli, resolvedAt: new Date() },
    });
  }
}

async function applyStockDeltaInTx(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    outletId: string;
    ingredientId: string;
    movementType:
      | "opening"
      | "receive"
      | "consumption"
      | "adjustment"
      | "count_variance"
      | "waste"
      | "transfer_out"
      | "transfer_in"
      | "supplier_return"
      | "reversal";
    quantityDeltaMilli: bigint;
    explicitValueDeltaPaisa?: bigint;
    sourceType: string;
    sourceId: string;
    effectKey: string;
    reason?: string;
    actorId?: string;
    allowNegativeStock?: boolean;
  },
) {
  const existing = await tx.stockMovement.findUnique({
    where: {
      tenantId_effectKey: {
        tenantId: params.tenantId,
        effectKey: params.effectKey,
      },
    },
  });
  if (existing) {
    return { movement: existing, idempotentReplay: true };
  }

  const bal = await lockAndGetStockBalanceInTx(
    tx,
    params.tenantId,
    params.outletId,
    params.ingredientId,
  );

  let valueDeltaPaisa = params.explicitValueDeltaPaisa ?? 0n;
  let newOnHandMilli = bal.on_hand_milli + params.quantityDeltaMilli;
  let newValuePaisa = bal.stock_value_paisa + valueDeltaPaisa;
  let unitCost = 0n;

  if (params.quantityDeltaMilli < 0n) {
    const issueMilli = -params.quantityDeltaMilli;
    if (!params.allowNegativeStock && bal.on_hand_milli < issueMilli) {
      throw new AppError(
        `Insufficient stock for ingredient ${params.ingredientId}`,
        422,
        "INSUFFICIENT_STOCK",
      );
    }
    if (params.explicitValueDeltaPaisa === undefined) {
      const avg = computeWeightedAverageIssue({
        onHandMilli: bal.on_hand_milli,
        stockValuePaisa: bal.stock_value_paisa,
        issueMilli,
      });
      valueDeltaPaisa = -avg.issueValuePaisa;
      newOnHandMilli = avg.remainingMilli;
      newValuePaisa = avg.remainingValuePaisa;
      unitCost = avg.unitCostPaisaPerBaseUnit;
    } else {
      unitCost = (absBigInt(valueDeltaPaisa) * MILLI_SCALE) / issueMilli;
    }
  } else if (params.quantityDeltaMilli > 0n) {
    unitCost =
      valueDeltaPaisa > 0n
        ? (valueDeltaPaisa * MILLI_SCALE) / params.quantityDeltaMilli
        : 0n;
  }

  const movement = await tx.stockMovement.create({
    data: {
      tenantId: params.tenantId,
      outletId: params.outletId,
      ingredientId: params.ingredientId,
      movementType: params.movementType,
      quantityDeltaMilli: params.quantityDeltaMilli,
      valueDeltaPaisa,
      unitCostPaisaPerUnit: unitCost,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      effectKey: params.effectKey,
      reason: params.reason ?? null,
      actorId: params.actorId ?? null,
    },
  });

  await tx.stockBalance.update({
    where: { balanceId: bal.balance_id },
    data: {
      onHandMilli: newOnHandMilli,
      stockValuePaisa: newValuePaisa < 0n ? 0n : newValuePaisa,
      version: { increment: 1 },
    },
  });

  await evaluateLowStockAlertInTx(
    tx,
    params.tenantId,
    params.outletId,
    params.ingredientId,
    newOnHandMilli,
  );

  return { movement, idempotentReplay: false };
}

function absBigInt(v: bigint): bigint {
  return v < 0n ? -v : v;
}

// ---------------- Order Integration Hooks (INV-003) ----------------

export async function postOrderInventoryConsumptionInTx(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    outletId: string;
    orderId: string;
    orderRevision: bigint;
    actorId: string;
    allowNegativeStock?: boolean;
  },
) {
  const orderItems = await tx.orderItem.findMany({
    where: { tenantId: params.tenantId, orderId: params.orderId },
    include: { modifiers: true },
    orderBy: { orderItemId: "asc" },
  });

  const pendingItems: Array<{
    orderItemId: string;
    ingredientId: string;
    consumeMilli: bigint;
    effectKey: string;
  }> = [];

  for (const oi of orderItems) {
    if (!oi.menuItemId) continue;
    // Prefer variant-specific recipe, fallback to item-level recipe
    const recipe =
      (oi.variantId
        ? await tx.recipe.findFirst({
            where: {
              tenantId: params.tenantId,
              menuItemId: oi.menuItemId,
              variantId: oi.variantId,
              isTracked: true,
            },
          })
        : null) ??
      (await tx.recipe.findFirst({
        where: {
          tenantId: params.tenantId,
          menuItemId: oi.menuItemId,
          variantId: null,
          isTracked: true,
        },
      }));

    if (!recipe || !recipe.activeVersionId) continue;

    const version = await tx.recipeVersion.findUnique({
      where: { recipeVersionId: recipe.activeVersionId },
      include: { lines: true },
    });
    if (!version || version.yieldMilli <= 0n) continue;

    const modifierIds = new Set(oi.modifiers.map((m) => m.modifierId));
    const ingredientTotals = new Map<string, bigint>();

    for (const line of version.lines) {
      if (line.modifierId && !modifierIds.has(line.modifierId)) continue;
      const qtyMultiplier = line.modifierId
        ? BigInt(
            oi.modifiers.find((m) => m.modifierId === line.modifierId)?.quantity ?? 1,
          )
        : 1n;
      const scaled =
        (line.quantityMilli * BigInt(oi.quantity) * qtyMultiplier * MILLI_SCALE) /
        version.yieldMilli;
      const signed = line.isAddition ? scaled : -scaled;
      ingredientTotals.set(
        line.ingredientId,
        (ingredientTotals.get(line.ingredientId) ?? 0n) + signed,
      );
    }

    for (const [ingredientId, totalMilli] of ingredientTotals.entries()) {
      if (totalMilli <= 0n) continue;
      const effectKey = `consume:${params.orderId}:r${params.orderRevision.toString()}:${oi.orderItemId}:${ingredientId}`;
      pendingItems.push({
        orderItemId: oi.orderItemId,
        ingredientId,
        consumeMilli: totalMilli,
        effectKey,
      });
    }
  }

  // Deterministic lock order by ingredientId ASC prevents deadlocks
  pendingItems.sort((a, b) => a.ingredientId.localeCompare(b.ingredientId));

  for (const item of pendingItems) {
    const existingEffect = await tx.inventoryEffect.findUnique({
      where: {
        tenantId_effectKey: {
          tenantId: params.tenantId,
          effectKey: item.effectKey,
        },
      },
    });
    if (existingEffect) continue;

    const { movement } = await applyStockDeltaInTx(tx, {
      tenantId: params.tenantId,
      outletId: params.outletId,
      ingredientId: item.ingredientId,
      movementType: "consumption",
      quantityDeltaMilli: -item.consumeMilli,
      sourceType: "order",
      sourceId: params.orderId,
      effectKey: item.effectKey,
      reason: `Order consumption (rev ${params.orderRevision.toString()})`,
      actorId: params.actorId,
      allowNegativeStock: params.allowNegativeStock ?? true,
    });

    await tx.inventoryEffect.create({
      data: {
        tenantId: params.tenantId,
        outletId: params.outletId,
        orderId: params.orderId,
        orderItemId: item.orderItemId,
        orderRevision: params.orderRevision,
        effectKind: "consumption",
        effectKey: item.effectKey,
        status: "posted",
        details: {
          ingredientId: item.ingredientId,
          consumeMilli: item.consumeMilli.toString(),
          movementId: movement.movementId,
        },
      },
    });
  }
}

export async function postPreparedVoidWasteInTx(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    outletId: string;
    orderId: string;
    actorId: string;
    reason: string;
  },
) {
  const consumptionEffects = await tx.inventoryEffect.findMany({
    where: {
      tenantId: params.tenantId,
      orderId: params.orderId,
      effectKind: "consumption",
      status: "posted",
    },
  });
  if (consumptionEffects.length === 0) return;

  for (const eff of consumptionEffects) {
    const details = eff.details as { ingredientId?: string; consumeMilli?: string; movementId?: string };
    if (!details.ingredientId || !details.consumeMilli) continue;
    const idemp = `prepared-void:${params.orderId}:${eff.effectId}`;
    const existing = await tx.wasteRecord.findUnique({
      where: { tenantId_idempotencyKey: { tenantId: params.tenantId, idempotencyKey: idemp } },
    });
    if (existing) continue;

    const movement = details.movementId
      ? await tx.stockMovement.findUnique({ where: { movementId: details.movementId } })
      : null;

    await tx.wasteRecord.create({
      data: {
        tenantId: params.tenantId,
        outletId: params.outletId,
        ingredientId: details.ingredientId,
        quantityMilli: BigInt(details.consumeMilli),
        costValuePaisa: movement ? absBigInt(movement.valueDeltaPaisa) : 0n,
        wasteKind: "prepared_void",
        reason: params.reason,
        operatorId: params.actorId,
        orderId: params.orderId,
        idempotencyKey: idemp,
      },
    });
  }
}

// ---------------- Ingredients & Recipes ----------------

export async function listIngredients(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const ingredients = await tx.ingredient.findMany({
      where: { tenantId: auth.tenantId, isArchived: false },
      orderBy: { nameEn: "asc" },
      include: {
        conversions: true,
        stockBalances: scopedOutlet ? { where: { outletId: scopedOutlet } } : true,
      },
    });

    return ingredients.map((ing) => {
      const totalOnHand = ing.stockBalances.reduce((s, b) => s + b.onHandMilli, 0n);
      const totalValue = ing.stockBalances.reduce((s, b) => s + b.stockValuePaisa, 0n);
      return {
        ingredientId: ing.ingredientId,
        code: ing.code,
        nameEn: ing.nameEn,
        nameNe: ing.nameNe,
        dimension: ing.dimension,
        baseUnit: ing.baseUnit,
        reorderThresholdMilli: ing.reorderThresholdMilli.toString(),
        onHandMilli: totalOnHand.toString(),
        stockValuePaisa: totalValue.toString(),
        isLowStock:
          ing.reorderThresholdMilli > 0n && totalOnHand <= ing.reorderThresholdMilli,
        isActive: ing.isActive,
        conversions: ing.conversions.map((c) => ({
          conversionId: c.conversionId,
          packName: c.packName,
          toBaseMilli: c.toBaseMilli.toString(),
        })),
      };
    });
  });
}

export async function createIngredient(
  auth: AuthContext,
  input: {
    code: string;
    nameEn: string;
    nameNe?: string | undefined;
    dimension: "mass" | "volume" | "count";
    baseUnit: "g" | "ml" | "piece";
    reorderThresholdMilli: string;
    conversions: Array<{ packName: string; toBaseMilli: string }>;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const dup = await tx.ingredient.findUnique({
      where: { tenantId_code: { tenantId: auth.tenantId, code: input.code } },
    });
    if (dup) throw new AppError("Ingredient code already exists", 409, "INGREDIENT_CODE_EXISTS");

    const ing = await tx.ingredient.create({
      data: {
        tenantId: auth.tenantId,
        code: input.code,
        nameEn: input.nameEn,
        nameNe: input.nameNe ?? null,
        dimension: input.dimension,
        baseUnit: input.baseUnit,
        reorderThresholdMilli: BigInt(input.reorderThresholdMilli),
      },
    });

    if (input.conversions.length > 0) {
      await tx.unitConversion.createMany({
        data: input.conversions.map((c) => ({
          tenantId: auth.tenantId,
          ingredientId: ing.ingredientId,
          packName: c.packName,
          toBaseMilli: BigInt(c.toBaseMilli),
        })),
      });
    }

    return {
      ingredientId: ing.ingredientId,
      code: ing.code,
      nameEn: ing.nameEn,
      baseUnit: ing.baseUnit,
    };
  });
}

export async function updateIngredient(
  auth: AuthContext,
  ingredientId: string,
  input: {
    nameEn?: string | undefined;
    nameNe?: string | null | undefined;
    reorderThresholdMilli?: string | undefined;
    isActive?: boolean | undefined;
    isArchived?: boolean | undefined;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.ingredient.findFirst({
      where: { tenantId: auth.tenantId, ingredientId },
    });
    if (!existing) throw new AppError("Ingredient not found", 404, "INGREDIENT_NOT_FOUND");

    const updated = await tx.ingredient.update({
      where: { ingredientId },
      data: {
        ...(input.nameEn !== undefined ? { nameEn: input.nameEn } : {}),
        ...(input.nameNe !== undefined ? { nameNe: input.nameNe } : {}),
        ...(input.reorderThresholdMilli !== undefined
          ? { reorderThresholdMilli: BigInt(input.reorderThresholdMilli) }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isArchived !== undefined ? { isArchived: input.isArchived } : {}),
        version: { increment: 1 },
      },
    });
    return { ingredientId: updated.ingredientId, isArchived: updated.isArchived };
  });
}

export async function listRecipes(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const recipes = await tx.recipe.findMany({
      where: { tenantId: auth.tenantId },
      include: {
        menuItem: { select: { itemId: true, nameEn: true, sku: true } },
        versions: {
          orderBy: { versionNumber: "desc" },
          include: {
            lines: {
              include: { ingredient: { select: { code: true, nameEn: true, baseUnit: true } } },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return recipes.map((r) => ({
      recipeId: r.recipeId,
      menuItemId: r.menuItemId,
      menuItemName: r.menuItem.nameEn,
      variantId: r.variantId,
      name: r.name,
      activeVersionId: r.activeVersionId,
      isTracked: r.isTracked,
      versions: r.versions.map((v) => ({
        recipeVersionId: v.recipeVersionId,
        versionNumber: v.versionNumber,
        status: v.status,
        yieldMilli: v.yieldMilli.toString(),
        publishedAt: v.publishedAt?.toISOString() ?? null,
        lines: v.lines.map((l) => ({
          recipeLineId: l.recipeLineId,
          ingredientId: l.ingredientId,
          ingredientName: l.ingredient.nameEn,
          baseUnit: l.ingredient.baseUnit,
          modifierId: l.modifierId,
          quantityMilli: l.quantityMilli.toString(),
          isAddition: l.isAddition,
        })),
      })),
    }));
  });
}

export async function createRecipeDraft(
  auth: AuthContext,
  input: {
    menuItemId: string;
    variantId?: string | null | undefined;
    name: string;
    yieldMilli: string;
    notes?: string | undefined;
    lines: Array<{
      ingredientId: string;
      modifierId?: string | null | undefined;
      quantityMilli: string;
      isAddition: boolean;
    }>;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const item = await tx.menuItem.findFirst({
      where: { tenantId: auth.tenantId, itemId: input.menuItemId },
    });
    if (!item) throw new AppError("Menu item not found", 404, "MENU_ITEM_NOT_FOUND");

    let recipe = await tx.recipe.findFirst({
      where: {
        tenantId: auth.tenantId,
        menuItemId: input.menuItemId,
        variantId: input.variantId ?? null,
      },
      include: { versions: { orderBy: { versionNumber: "desc" }, take: 1 } },
    });

    if (!recipe) {
      const created = await tx.recipe.create({
        data: {
          tenantId: auth.tenantId,
          menuItemId: input.menuItemId,
          variantId: input.variantId ?? null,
          name: input.name,
        },
      });
      recipe = { ...created, versions: [] };
    }

    const nextVer = (recipe.versions[0]?.versionNumber ?? 0) + 1;
    const version = await tx.recipeVersion.create({
      data: {
        tenantId: auth.tenantId,
        recipeId: recipe.recipeId,
        versionNumber: nextVer,
        status: "draft",
        yieldMilli: BigInt(input.yieldMilli),
        notes: input.notes ?? null,
      },
    });

    await tx.recipeLine.createMany({
      data: input.lines.map((l) => ({
        tenantId: auth.tenantId,
        recipeVersionId: version.recipeVersionId,
        ingredientId: l.ingredientId,
        modifierId: l.modifierId ?? null,
        quantityMilli: BigInt(l.quantityMilli),
        isAddition: l.isAddition,
      })),
    });

    return {
      recipeId: recipe.recipeId,
      recipeVersionId: version.recipeVersionId,
      versionNumber: version.versionNumber,
      status: version.status,
    };
  });
}

export async function publishRecipeVersion(auth: AuthContext, recipeVersionId: string) {
  return withTenantTx(auth, async (tx) => {
    const version = await tx.recipeVersion.findFirst({
      where: { tenantId: auth.tenantId, recipeVersionId },
    });
    if (!version) throw new AppError("Recipe version not found", 404, "RECIPE_VERSION_NOT_FOUND");
    if (version.status !== "draft") {
      throw new AppError("Only draft recipe versions can be published", 409, "RECIPE_IMMUTABLE");
    }

    const now = new Date();
    await tx.recipeVersion.update({
      where: { recipeVersionId },
      data: { status: "published", publishedAt: now },
    });
    await tx.recipe.update({
      where: { recipeId: version.recipeId },
      data: { activeVersionId: recipeVersionId },
    });
    return { recipeId: version.recipeId, recipeVersionId, status: "published" };
  });
}

// ---------------- Balances & Ledger ----------------

export async function listStockBalances(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const balances = await tx.stockBalance.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
      },
      include: {
        ingredient: { select: { code: true, nameEn: true, baseUnit: true, reorderThresholdMilli: true } },
        outlet: { select: { slug: true, name: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return balances.map((b) => ({
      balanceId: b.balanceId,
      outletId: b.outletId,
      outletName: b.outlet.name,
      ingredientId: b.ingredientId,
      ingredientCode: b.ingredient.code,
      ingredientName: b.ingredient.nameEn,
      baseUnit: b.ingredient.baseUnit,
      onHandMilli: b.onHandMilli.toString(),
      stockValuePaisa: b.stockValuePaisa.toString(),
      reorderThresholdMilli: b.ingredient.reorderThresholdMilli.toString(),
    }));
  });
}

export async function listStockMovements(
  auth: AuthContext,
  params: { outletId?: string | undefined; ingredientId?: string | undefined; limit?: number | undefined },
) {
  const scopedOutlet = resolveScopedOutletId(auth, params.outletId);
  return withTenantTx(auth, async (tx) => {
    const rows = await tx.stockMovement.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
        ...(params.ingredientId ? { ingredientId: params.ingredientId } : {}),
      },
      include: {
        ingredient: { select: { code: true, nameEn: true, baseUnit: true } },
        outlet: { select: { name: true } },
      },
      orderBy: { postedAt: "desc" },
      take: Math.min(100, params.limit ?? 50),
    });
    return rows.map((m) => ({
      movementId: m.movementId,
      outletId: m.outletId,
      outletName: m.outlet.name,
      ingredientId: m.ingredientId,
      ingredientName: m.ingredient.nameEn,
      baseUnit: m.ingredient.baseUnit,
      movementType: m.movementType,
      quantityDeltaMilli: m.quantityDeltaMilli.toString(),
      valueDeltaPaisa: m.valueDeltaPaisa.toString(),
      unitCostPaisaPerUnit: m.unitCostPaisaPerUnit.toString(),
      sourceType: m.sourceType,
      sourceId: m.sourceId,
      reason: m.reason,
      postedAt: m.postedAt.toISOString(),
    }));
  });
}

// ---------------- Suppliers, POs & Goods Receipts ----------------

export async function listSuppliers(auth: AuthContext) {
  return withTenantTx(auth, async (tx) =>
    tx.supplier.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { name: "asc" },
    }),
  );
}

export async function createSupplier(
  auth: AuthContext,
  input: { code: string; name: string; phone?: string | undefined; email?: string | undefined; address?: string | undefined },
) {
  return withTenantTx(auth, async (tx) => {
    const dup = await tx.supplier.findUnique({
      where: { tenantId_code: { tenantId: auth.tenantId, code: input.code } },
    });
    if (dup) throw new AppError("Supplier code already exists", 409, "SUPPLIER_CODE_EXISTS");
    return tx.supplier.create({
      data: {
        tenantId: auth.tenantId,
        code: input.code,
        name: input.name,
        phone: input.phone ?? null,
        email: input.email ?? null,
        address: input.address ?? null,
      },
    });
  });
}

export async function listPurchaseOrders(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const rows = await tx.purchaseOrder.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
      },
      include: {
        supplier: { select: { name: true, code: true } },
        outlet: { select: { name: true } },
        lines: { include: { ingredient: { select: { nameEn: true, baseUnit: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((po) => ({
      poId: po.poId,
      poNumber: po.poNumber,
      outletId: po.outletId,
      outletName: po.outlet.name,
      supplierId: po.supplierId,
      supplierName: po.supplier.name,
      status: po.status,
      subtotalPaisa: po.subtotalPaisa.toString(),
      taxPaisa: po.taxPaisa.toString(),
      freightPaisa: po.freightPaisa.toString(),
      totalPaisa: po.totalPaisa.toString(),
      createdAt: po.createdAt.toISOString(),
      lines: po.lines.map((l) => ({
        poLineId: l.poLineId,
        ingredientId: l.ingredientId,
        ingredientName: l.ingredient.nameEn,
        baseUnit: l.ingredient.baseUnit,
        orderedMilli: l.orderedMilli.toString(),
        receivedMilli: l.receivedMilli.toString(),
        unitCostPaisa: l.unitCostPaisa.toString(),
        lineTotalPaisa: l.lineTotalPaisa.toString(),
      })),
    }));
  });
}

export async function createPurchaseOrder(
  auth: AuthContext,
  input: {
    outletId: string;
    supplierId: string;
    taxPaisa: string;
    freightPaisa: string;
    notes?: string | undefined;
    lines: Array<{ ingredientId: string; orderedMilli: string; unitCostPaisa: string }>;
  },
) {
  resolveScopedOutletId(auth, input.outletId);
  return withTenantTx(auth, async (tx) => {
    let subtotalPaisa = 0n;
    const computedLines = input.lines.map((l) => {
      const ord = BigInt(l.orderedMilli);
      const cost = BigInt(l.unitCostPaisa);
      const lineTotal = (ord * cost + MILLI_SCALE / 2n) / MILLI_SCALE;
      subtotalPaisa += lineTotal;
      return {
        ingredientId: l.ingredientId,
        orderedMilli: ord,
        unitCostPaisa: cost,
        lineTotalPaisa: lineTotal,
      };
    });

    const tax = BigInt(input.taxPaisa ?? "0");
    const freight = BigInt(input.freightPaisa ?? "0");
    const total = subtotalPaisa + tax + freight;
    const poNumber = `PO-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;

    const po = await tx.purchaseOrder.create({
      data: {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        supplierId: input.supplierId,
        poNumber,
        status: "draft",
        subtotalPaisa,
        taxPaisa: tax,
        freightPaisa: freight,
        totalPaisa: total,
        notes: input.notes ?? null,
        createdById: auth.userId,
        lines: { create: computedLines },
      },
    });
    return { poId: po.poId, poNumber: po.poNumber, status: po.status, totalPaisa: po.totalPaisa.toString() };
  });
}

export async function approvePurchaseOrder(auth: AuthContext, poId: string) {
  return withTenantTx(auth, async (tx) => {
    const po = await tx.purchaseOrder.findFirst({ where: { tenantId: auth.tenantId, poId } });
    if (!po) throw new AppError("Purchase order not found", 404, "PO_NOT_FOUND");
    resolveScopedOutletId(auth, po.outletId);
    if (po.status !== "draft") {
      throw new AppError(`Cannot approve PO in status ${po.status}`, 409, "INVALID_PO_TRANSITION");
    }
    const updated = await tx.purchaseOrder.update({
      where: { poId },
      data: { status: "approved", approvedById: auth.userId, approvedAt: new Date(), version: { increment: 1 } },
    });
    return { poId: updated.poId, status: updated.status };
  });
}

export async function receivePurchaseOrder(
  auth: AuthContext,
  poId: string,
  input: {
    idempotencyKey: string;
    notes?: string | undefined;
    lines: Array<{ poLineId: string; receivedMilli: string }>;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existingReceipt = await tx.goodsReceipt.findUnique({
      where: { tenantId_idempotencyKey: { tenantId: auth.tenantId, idempotencyKey: input.idempotencyKey } },
    });
    if (existingReceipt) {
      return {
        receiptId: existingReceipt.receiptId,
        receiptNumber: existingReceipt.receiptNumber,
        totalValuePaisa: existingReceipt.totalValuePaisa.toString(),
        idempotentReplay: true,
      };
    }

    // Serialize concurrent goods receipts against the same purchase order to prevent over-receiving
    await tx.$executeRaw`
      SELECT po_id FROM public.purchase_orders
      WHERE tenant_id = ${auth.tenantId}::uuid AND po_id = ${poId}::uuid
      FOR UPDATE
    `;

    const po = await tx.purchaseOrder.findFirst({
      where: { tenantId: auth.tenantId, poId },
      include: { lines: true },
    });
    if (!po) throw new AppError("Purchase order not found", 404, "PO_NOT_FOUND");
    resolveScopedOutletId(auth, po.outletId);
    if (po.status !== "approved" && po.status !== "partially_received") {
      throw new AppError(`Cannot receive PO in status ${po.status}`, 409, "INVALID_PO_TRANSITION");
    }

    const baseCosts: bigint[] = [];
    const resolvedLines: Array<{
      poLineId: string;
      ingredientId: string;
      receivedMilli: bigint;
      baseCostPaisa: bigint;
    }> = [];

    for (const reqLine of input.lines) {
      const poLine = po.lines.find((l) => l.poLineId === reqLine.poLineId);
      if (!poLine) throw new AppError("PO line not found", 404, "PO_LINE_NOT_FOUND");
      const rec = BigInt(reqLine.receivedMilli);
      if (poLine.receivedMilli + rec > poLine.orderedMilli) {
        throw new AppError("Cannot receive more than ordered quantity", 422, "OVER_RECEIPT_REJECTED");
      }
      const baseCost = (rec * poLine.unitCostPaisa + MILLI_SCALE / 2n) / MILLI_SCALE;
      baseCosts.push(baseCost);
      resolvedLines.push({
        poLineId: poLine.poLineId,
        ingredientId: poLine.ingredientId,
        receivedMilli: rec,
        baseCostPaisa: baseCost,
      });
    }

    // Allocate proportional tax + freight for first/current receipt relative to PO subtotal
    const extraCharges = po.taxPaisa + po.freightPaisa;
    const allocatedExtra =
      po.subtotalPaisa > 0n && extraCharges > 0n
        ? allocatePaisaByWeights(
            (extraCharges * baseCosts.reduce((a, b) => a + b, 0n)) / po.subtotalPaisa,
            baseCosts,
          )
        : baseCosts.map(() => 0n);

    let totalValuePaisa = 0n;
    const receiptNumber = `GRN-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;
    const receipt = await tx.goodsReceipt.create({
      data: {
        tenantId: auth.tenantId,
        outletId: po.outletId,
        poId: po.poId,
        receiptNumber,
        idempotencyKey: input.idempotencyKey,
        totalValuePaisa: 0n,
        notes: input.notes ?? null,
        receivedById: auth.userId,
      },
    });

    for (let i = 0; i < resolvedLines.length; i++) {
      const rl = resolvedLines[i]!;
      const lineCost = rl.baseCostPaisa + (allocatedExtra[i] ?? 0n);
      totalValuePaisa += lineCost;

      await tx.goodsReceiptLine.create({
        data: {
          tenantId: auth.tenantId,
          receiptId: receipt.receiptId,
          poLineId: rl.poLineId,
          ingredientId: rl.ingredientId,
          receivedMilli: rl.receivedMilli,
          allocatedCostPaisa: lineCost,
        },
      });

      await tx.purchaseOrderLine.update({
        where: { poLineId: rl.poLineId },
        data: { receivedMilli: { increment: rl.receivedMilli } },
      });

      await applyStockDeltaInTx(tx, {
        tenantId: auth.tenantId,
        outletId: po.outletId,
        ingredientId: rl.ingredientId,
        movementType: "receive",
        quantityDeltaMilli: rl.receivedMilli,
        explicitValueDeltaPaisa: lineCost,
        sourceType: "goods_receipt",
        sourceId: receipt.receiptId,
        effectKey: `grn:${receipt.receiptId}:${rl.poLineId}`,
        reason: `PO ${po.poNumber} goods receipt ${receiptNumber}`,
        actorId: auth.userId,
      });
    }

    await tx.goodsReceipt.update({
      where: { receiptId: receipt.receiptId },
      data: { totalValuePaisa },
    });

    const refreshedLines = await tx.purchaseOrderLine.findMany({ where: { poId: po.poId } });
    const allReceived = refreshedLines.every((l) => l.receivedMilli >= l.orderedMilli);
    await tx.purchaseOrder.update({
      where: { poId: po.poId },
      data: {
        status: allReceived ? "received" : "partially_received",
        version: { increment: 1 },
      },
    });

    return {
      receiptId: receipt.receiptId,
      receiptNumber,
      totalValuePaisa: totalValuePaisa.toString(),
      poStatus: allReceived ? "received" : "partially_received",
      idempotentReplay: false,
    };
  });
}

// ---------------- Adjustments, Counts, Transfers, Waste & Alerts ----------------

export async function createStockAdjustment(
  auth: AuthContext,
  input: {
    outletId: string;
    ingredientId: string;
    quantityDeltaMilli: string;
    unitCostPaisa?: string | undefined;
    reason: string;
    idempotencyKey: string;
  },
) {
  resolveScopedOutletId(auth, input.outletId);
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.stockAdjustment.findUnique({
      where: { tenantId_idempotencyKey: { tenantId: auth.tenantId, idempotencyKey: input.idempotencyKey } },
    });
    if (existing) {
      return {
        adjustmentId: existing.adjustmentId,
        quantityDeltaMilli: existing.quantityDeltaMilli.toString(),
        valueDeltaPaisa: existing.valueDeltaPaisa.toString(),
        idempotentReplay: true,
      };
    }

    const delta = BigInt(input.quantityDeltaMilli);
    let explicitValue: bigint | undefined;
    if (delta > 0n) {
      const unitCost = BigInt(input.unitCostPaisa ?? "0");
      explicitValue = (delta * unitCost + MILLI_SCALE / 2n) / MILLI_SCALE;
    }

    const { movement } = await applyStockDeltaInTx(tx, {
      tenantId: auth.tenantId,
      outletId: input.outletId,
      ingredientId: input.ingredientId,
      movementType: "adjustment",
      quantityDeltaMilli: delta,
      ...(explicitValue !== undefined ? { explicitValueDeltaPaisa: explicitValue } : {}),
      sourceType: "adjustment",
      sourceId: input.idempotencyKey,
      effectKey: `adj:${input.idempotencyKey}`,
      reason: input.reason,
      actorId: auth.userId,
      allowNegativeStock: false,
    });

    const adj = await tx.stockAdjustment.create({
      data: {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        ingredientId: input.ingredientId,
        quantityDeltaMilli: delta,
        valueDeltaPaisa: movement.valueDeltaPaisa,
        reason: input.reason,
        approvedById: auth.userId,
        createdById: auth.userId,
        idempotencyKey: input.idempotencyKey,
      },
    });

    return {
      adjustmentId: adj.adjustmentId,
      quantityDeltaMilli: adj.quantityDeltaMilli.toString(),
      valueDeltaPaisa: adj.valueDeltaPaisa.toString(),
      idempotentReplay: false,
    };
  });
}

export async function createStockCount(
  auth: AuthContext,
  input: { outletId: string; notes?: string | undefined; lines: Array<{ ingredientId: string; countedMilli: string }> },
) {
  resolveScopedOutletId(auth, input.outletId);
  return withTenantTx(auth, async (tx) => {
    const balances = await tx.stockBalance.findMany({
      where: {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        ingredientId: { in: input.lines.map((l) => l.ingredientId) },
      },
    });
    const balMap = new Map(balances.map((b) => [b.ingredientId, b]));
    const ledgerVersionSnapshot = balances.reduce((acc, b) => acc + b.version, 0n);

    const countNumber = `CNT-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;
    const count = await tx.stockCount.create({
      data: {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        countNumber,
        status: "draft",
        ledgerVersionSnapshot,
        notes: input.notes ?? null,
        createdById: auth.userId,
        lines: {
          create: input.lines.map((l) => {
            const expected = balMap.get(l.ingredientId)?.onHandMilli ?? 0n;
            const counted = BigInt(l.countedMilli);
            return {
              ingredientId: l.ingredientId,
              expectedMilli: expected,
              countedMilli: counted,
              varianceMilli: counted - expected,
            };
          }),
        },
      },
    });

    return { countId: count.countId, countNumber: count.countNumber, version: count.version.toString() };
  });
}

export async function postStockCount(auth: AuthContext, countId: string, expectedVersion: number) {
  return withTenantTx(auth, async (tx) => {
    const count = await tx.stockCount.findFirst({
      where: { tenantId: auth.tenantId, countId },
      include: { lines: true },
    });
    if (!count) throw new AppError("Stock count not found", 404, "COUNT_NOT_FOUND");
    resolveScopedOutletId(auth, count.outletId);
    if (count.status !== "draft") {
      throw new AppError(`Stock count is already ${count.status}`, 409, "COUNT_ALREADY_POSTED");
    }
    if (Number(count.version) !== expectedVersion) {
      throw new AppError("Stale stock count version", 409, "STALE_VERSION");
    }

    for (const line of count.lines) {
      if (line.varianceMilli === 0n) continue;
      await applyStockDeltaInTx(tx, {
        tenantId: auth.tenantId,
        outletId: count.outletId,
        ingredientId: line.ingredientId,
        movementType: "count_variance",
        quantityDeltaMilli: line.varianceMilli,
        sourceType: "stock_count",
        sourceId: count.countId,
        effectKey: `cnt:${count.countId}:${line.ingredientId}`,
        reason: `Stock count ${count.countNumber} variance`,
        actorId: auth.userId,
        allowNegativeStock: true,
      });
    }

    const updated = await tx.stockCount.update({
      where: { countId },
      data: {
        status: "posted",
        postedById: auth.userId,
        postedAt: new Date(),
        version: { increment: 1 },
      },
    });
    return { countId: updated.countId, status: updated.status };
  });
}

export async function listStockTransfers(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const rows = await tx.stockTransfer.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: { createdAt: "desc" },
      take: 25,
      include: {
        fromOutlet: { select: { outletId: true, slug: true, name: true } },
        toOutlet: { select: { outletId: true, slug: true, name: true } },
        lines: {
          include: {
            ingredient: { select: { ingredientId: true, nameEn: true, baseUnit: true } },
          },
        },
      },
    });
    return rows.map((t) => ({
      transferId: t.transferId,
      transferNumber: t.transferNumber,
      status: t.status,
      notes: t.notes,
      fromOutlet: t.fromOutlet,
      toOutlet: t.toOutlet,
      createdAt: t.createdAt.toISOString(),
      dispatchedAt: t.dispatchedAt?.toISOString() ?? null,
      receivedAt: t.receivedAt?.toISOString() ?? null,
      lines: t.lines.map((l) => ({
        transferLineId: l.transferLineId,
        ingredientId: l.ingredientId,
        ingredientName: l.ingredient.nameEn,
        baseUnit: l.ingredient.baseUnit,
        requestedMilli: l.requestedMilli.toString(),
        receivedMilli: l.receivedMilli?.toString() ?? null,
      })),
    }));
  });
}

export async function createStockTransfer(
  auth: AuthContext,
  input: {
    fromOutletId: string;
    toOutletId: string;
    notes?: string | undefined;
    lines: Array<{ ingredientId: string; requestedMilli: string }>;
  },
) {
  resolveScopedOutletId(auth, input.fromOutletId);
  return withTenantTx(auth, async (tx) => {
    const [fromOut, toOut] = await Promise.all([
      tx.outlet.findFirst({ where: { tenantId: auth.tenantId, outletId: input.fromOutletId } }),
      tx.outlet.findFirst({ where: { tenantId: auth.tenantId, outletId: input.toOutletId } }),
    ]);
    if (!fromOut || !toOut) {
      throw new AppError("Source or destination outlet not found in tenant", 404, "OUTLET_NOT_FOUND");
    }

    const transferNumber = `TRF-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`;
    const transfer = await tx.stockTransfer.create({
      data: {
        tenantId: auth.tenantId,
        fromOutletId: input.fromOutletId,
        toOutletId: input.toOutletId,
        transferNumber,
        status: "draft",
        notes: input.notes ?? null,
        lines: {
          create: input.lines.map((l) => ({
            ingredientId: l.ingredientId,
            requestedMilli: BigInt(l.requestedMilli),
          })),
        },
      },
      include: { lines: true },
    });

    return {
      transferId: transfer.transferId,
      transferNumber: transfer.transferNumber,
      status: transfer.status,
      lines: transfer.lines.map((l) => ({
        transferLineId: l.transferLineId,
        ingredientId: l.ingredientId,
        requestedMilli: l.requestedMilli.toString(),
      })),
    };
  });
}

export async function dispatchStockTransfer(auth: AuthContext, transferId: string) {
  return withTenantTx(auth, async (tx) => {
    const transfer = await tx.stockTransfer.findFirst({
      where: { tenantId: auth.tenantId, transferId },
      include: { lines: { orderBy: { ingredientId: "asc" } } },
    });
    if (!transfer) throw new AppError("Transfer not found", 404, "TRANSFER_NOT_FOUND");
    resolveScopedOutletId(auth, transfer.fromOutletId);
    if (transfer.status !== "draft" && transfer.status !== "approved") {
      throw new AppError(`Cannot dispatch transfer in status ${transfer.status}`, 409, "INVALID_TRANSFER_TRANSITION");
    }

    for (const line of transfer.lines) {
      const { movement } = await applyStockDeltaInTx(tx, {
        tenantId: auth.tenantId,
        outletId: transfer.fromOutletId,
        ingredientId: line.ingredientId,
        movementType: "transfer_out",
        quantityDeltaMilli: -line.requestedMilli,
        sourceType: "stock_transfer",
        sourceId: transfer.transferId,
        effectKey: `trf-out:${transfer.transferId}:${line.ingredientId}`,
        reason: `Transfer ${transfer.transferNumber} dispatch`,
        actorId: auth.userId,
        allowNegativeStock: false,
      });

      await tx.stockTransferLine.update({
        where: { transferLineId: line.transferLineId },
        data: {
          dispatchedMilli: line.requestedMilli,
          dispatchedValuePaisa: absBigInt(movement.valueDeltaPaisa),
        },
      });
    }

    const updated = await tx.stockTransfer.update({
      where: { transferId },
      data: {
        status: "dispatched",
        dispatchedById: auth.userId,
        dispatchedAt: new Date(),
        version: { increment: 1 },
      },
    });
    return { transferId: updated.transferId, status: updated.status };
  });
}

export async function receiveStockTransfer(
  auth: AuthContext,
  transferId: string,
  input: { lines: Array<{ transferLineId: string; receivedMilli: string }> },
) {
  return withTenantTx(auth, async (tx) => {
    const transfer = await tx.stockTransfer.findFirst({
      where: { tenantId: auth.tenantId, transferId },
      include: { lines: true },
    });
    if (!transfer) throw new AppError("Transfer not found", 404, "TRANSFER_NOT_FOUND");
    resolveScopedOutletId(auth, transfer.toOutletId);
    if (transfer.status !== "dispatched" && transfer.status !== "partially_received") {
      throw new AppError(`Cannot receive transfer in status ${transfer.status}`, 409, "INVALID_TRANSFER_TRANSITION");
    }

    for (const reqLine of input.lines) {
      const line = transfer.lines.find((l) => l.transferLineId === reqLine.transferLineId);
      if (!line) throw new AppError("Transfer line not found", 404, "TRANSFER_LINE_NOT_FOUND");
      const rec = BigInt(reqLine.receivedMilli);
      if (line.receivedMilli + rec > line.dispatchedMilli) {
        throw new AppError("Cannot receive more than dispatched quantity", 422, "OVER_RECEIPT_REJECTED");
      }

      const remainingDispatched = line.dispatchedMilli - line.receivedMilli;
      const remainingVal = line.dispatchedValuePaisa - line.receivedValuePaisa;
      const recVal =
        rec === remainingDispatched
          ? remainingVal
          : (rec * line.dispatchedValuePaisa + line.dispatchedMilli / 2n) / line.dispatchedMilli;

      await applyStockDeltaInTx(tx, {
        tenantId: auth.tenantId,
        outletId: transfer.toOutletId,
        ingredientId: line.ingredientId,
        movementType: "transfer_in",
        quantityDeltaMilli: rec,
        explicitValueDeltaPaisa: recVal,
        sourceType: "stock_transfer",
        sourceId: transfer.transferId,
        effectKey: `trf-in:${transfer.transferId}:${line.transferLineId}:${line.receivedMilli.toString()}`,
        reason: `Transfer ${transfer.transferNumber} receipt`,
        actorId: auth.userId,
      });

      await tx.stockTransferLine.update({
        where: { transferLineId: line.transferLineId },
        data: {
          receivedMilli: { increment: rec },
          receivedValuePaisa: { increment: recVal },
        },
      });
    }

    const refreshed = await tx.stockTransferLine.findMany({ where: { transferId } });
    const allRec = refreshed.every((l) => l.receivedMilli >= l.dispatchedMilli);
    const updated = await tx.stockTransfer.update({
      where: { transferId },
      data: {
        status: allRec ? "received" : "partially_received",
        receivedById: auth.userId,
        receivedAt: new Date(),
        version: { increment: 1 },
      },
    });
    return { transferId: updated.transferId, status: updated.status };
  });
}

export async function recordWaste(
  auth: AuthContext,
  input: {
    outletId: string;
    ingredientId: string;
    quantityMilli: string;
    wasteKind: "raw_spoilage" | "prepared_void";
    reason: string;
    idempotencyKey: string;
  },
) {
  resolveScopedOutletId(auth, input.outletId);
  return withTenantTx(auth, async (tx) => {
    // Serialize concurrent waste submissions per ingredient so duplicate idempotencyKeys replay cleanly
    await tx.$executeRaw`
      SELECT ingredient_id FROM public.ingredients
      WHERE tenant_id = ${auth.tenantId}::uuid AND ingredient_id = ${input.ingredientId}::uuid
      FOR UPDATE
    `;

    const existing = await tx.wasteRecord.findUnique({
      where: { tenantId_idempotencyKey: { tenantId: auth.tenantId, idempotencyKey: input.idempotencyKey } },
    });
    if (existing) {
      return {
        wasteId: existing.wasteId,
        costValuePaisa: existing.costValuePaisa.toString(),
        idempotentReplay: true,
      };
    }

    const qty = BigInt(input.quantityMilli);
    const { movement } = await applyStockDeltaInTx(tx, {
      tenantId: auth.tenantId,
      outletId: input.outletId,
      ingredientId: input.ingredientId,
      movementType: "waste",
      quantityDeltaMilli: -qty,
      sourceType: "waste",
      sourceId: input.idempotencyKey,
      effectKey: `waste:${input.idempotencyKey}`,
      reason: input.reason,
      actorId: auth.userId,
      allowNegativeStock: false,
    });

    const waste = await tx.wasteRecord.create({
      data: {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        ingredientId: input.ingredientId,
        quantityMilli: qty,
        costValuePaisa: absBigInt(movement.valueDeltaPaisa),
        wasteKind: input.wasteKind,
        reason: input.reason,
        operatorId: auth.userId,
        idempotencyKey: input.idempotencyKey,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: input.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "inventory.waste_recorded",
        entity: "waste",
        entityId: waste.wasteId,
        after: {
          ingredientId: input.ingredientId,
          quantityMilli: qty.toString(),
          costValuePaisa: waste.costValuePaisa.toString(),
        },
        reason: input.reason,
        severity: "notice",
      },
      tx,
    );

    return {
      wasteId: waste.wasteId,
      costValuePaisa: waste.costValuePaisa.toString(),
      idempotentReplay: false,
    };
  });
}

export async function listInventoryAlerts(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const alerts = await tx.inventoryAlert.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
      },
      include: {
        ingredient: { select: { code: true, nameEn: true, baseUnit: true } },
        outlet: { select: { name: true } },
      },
      orderBy: { updatedAt: "desc" },
    });
    return alerts.map((a) => ({
      alertId: a.alertId,
      outletId: a.outletId,
      outletName: a.outlet.name,
      ingredientId: a.ingredientId,
      ingredientName: a.ingredient.nameEn,
      baseUnit: a.ingredient.baseUnit,
      status: a.status,
      onHandMilli: a.onHandMilli.toString(),
      thresholdMilli: a.thresholdMilli.toString(),
      updatedAt: a.updatedAt.toISOString(),
    }));
  });
}

export async function acknowledgeInventoryAlert(auth: AuthContext, alertId: string) {
  return withTenantTx(auth, async (tx) => {
    const alert = await tx.inventoryAlert.findFirst({
      where: { tenantId: auth.tenantId, alertId },
    });
    if (!alert) throw new AppError("Inventory alert not found", 404, "ALERT_NOT_FOUND");
    resolveScopedOutletId(auth, alert.outletId);

    const updated = await tx.inventoryAlert.update({
      where: { alertId },
      data: { status: "acknowledged", acknowledgedById: auth.userId, acknowledgedAt: new Date() },
    });
    return { alertId: updated.alertId, status: updated.status };
  });
}

// ---------------- Valuation, COGS & Profitability Reports ----------------

export async function getInventoryValuationReport(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const balances = await tx.stockBalance.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
      },
      include: {
        ingredient: { select: { code: true, nameEn: true, baseUnit: true } },
        outlet: { select: { name: true } },
      },
    });
    const totalValuationPaisa = balances.reduce((s, b) => s + b.stockValuePaisa, 0n);
    return {
      totalValuationPaisa: totalValuationPaisa.toString(),
      items: balances.map((b) => ({
        outletName: b.outlet.name,
        ingredientCode: b.ingredient.code,
        ingredientName: b.ingredient.nameEn,
        baseUnit: b.ingredient.baseUnit,
        onHandMilli: b.onHandMilli.toString(),
        stockValuePaisa: b.stockValuePaisa.toString(),
      })),
    };
  });
}

export async function exportInventoryValuationCsv(auth: AuthContext, outletId?: string) {
  const report = await getInventoryValuationReport(auth, outletId);
  const header = ["Outlet", "Code", "Ingredient", "Unit", "OnHandMilli", "StockValuePaisa"].join(",");
  const lines = report.items.map((row) =>
    [
      escapeCsvCell(row.outletName),
      escapeCsvCell(row.ingredientCode),
      escapeCsvCell(row.ingredientName),
      escapeCsvCell(row.baseUnit),
      escapeCsvCell(row.onHandMilli),
      escapeCsvCell(row.stockValuePaisa),
    ].join(","),
  );
  return [header, ...lines].join("\n");
}

export async function getProfitabilityReport(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const [orders, cogsMovements, wasteMovements] = await Promise.all([
      tx.cafeOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
          lifecycleStatus: { in: ["confirmed", "completed"] },
        },
        select: { taxableBasePaisa: true, subtotalPaisa: true, discountPaisa: true },
      }),
      tx.stockMovement.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
          movementType: "consumption",
        },
        select: { valueDeltaPaisa: true },
      }),
      tx.stockMovement.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
          movementType: "waste",
        },
        select: { valueDeltaPaisa: true },
      }),
    ]);

    const recognizedNetSalesPaisa = orders.reduce(
      (s, o) => s + (o.subtotalPaisa - o.discountPaisa),
      0n,
    );
    const totalCogsPaisa = cogsMovements.reduce((s, m) => s + absBigInt(m.valueDeltaPaisa), 0n);
    const totalWastePaisa = wasteMovements.reduce((s, m) => s + absBigInt(m.valueDeltaPaisa), 0n);
    const grossProfitPaisa = recognizedNetSalesPaisa - totalCogsPaisa;

    return {
      recognizedNetSalesPaisa: recognizedNetSalesPaisa.toString(),
      totalCogsPaisa: totalCogsPaisa.toString(),
      totalWastePaisa: totalWastePaisa.toString(),
      grossProfitPaisa: grossProfitPaisa.toString(),
      orderCount: orders.length,
      isProvisional: orders.length > 0 && cogsMovements.length === 0,
    };
  });
}

function canViewInventoryCost(auth: AuthContext): boolean {
  return (INVENTORY_ROLES.PROFITABILITY_READ as readonly string[]).includes(
    auth.canonicalRole,
  );
}

export async function getInventoryDashboardSummary(
  auth: AuthContext,
  outletId?: string,
) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  const showCost = canViewInventoryCost(auth);

  return withTenantTx(auth, async (tx) => {
    const [
      ingredients,
      balances,
      alerts,
      purchaseOrders,
      transfers,
      counts,
      wasteCount,
      recentMovements,
    ] = await Promise.all([
      tx.ingredient.findMany({
        where: { tenantId: auth.tenantId, isArchived: false },
        select: {
          ingredientId: true,
          isActive: true,
          reorderThresholdMilli: true,
        },
      }),
      tx.stockBalance.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
        },
        select: {
          ingredientId: true,
          onHandMilli: true,
          stockValuePaisa: true,
        },
      }),
      tx.inventoryAlert.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
          status: { in: ["open", "acknowledged"] },
        },
        include: {
          ingredient: { select: { nameEn: true, code: true, baseUnit: true } },
          outlet: { select: { name: true } },
        },
        orderBy: { updatedAt: "desc" },
        take: 15,
      }),
      tx.purchaseOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
          status: { in: ["draft", "approved", "partially_received"] },
        },
        include: {
          supplier: { select: { name: true } },
          outlet: { select: { name: true } },
          lines: true,
        },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      tx.stockTransfer.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet
            ? { OR: [{ fromOutletId: scopedOutlet }, { toOutletId: scopedOutlet }] }
            : {}),
          status: { in: ["draft", "dispatched", "partially_received"] },
        },
        include: {
          fromOutlet: { select: { name: true } },
          toOutlet: { select: { name: true } },
          lines: true,
        },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      tx.stockCount.count({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
          status: "draft",
        },
      }),
      tx.wasteRecord.count({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
        },
      }),
      tx.stockMovement.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
        },
        include: {
          ingredient: { select: { nameEn: true, code: true, baseUnit: true } },
          outlet: { select: { name: true } },
        },
        orderBy: { postedAt: "desc" },
        take: 10,
      }),
    ]);

    const onHandByIng = new Map<string, bigint>();
    let totalValuationPaisa = 0n;
    for (const b of balances) {
      onHandByIng.set(
        b.ingredientId,
        (onHandByIng.get(b.ingredientId) ?? 0n) + b.onHandMilli,
      );
      totalValuationPaisa += b.stockValuePaisa;
    }

    let inStockCount = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    for (const ing of ingredients) {
      if (!ing.isActive) continue;
      const onHand = onHandByIng.get(ing.ingredientId) ?? 0n;
      if (onHand <= 0n) {
        outOfStockCount += 1;
      } else {
        inStockCount += 1;
      }
      if (ing.reorderThresholdMilli > 0n && onHand <= ing.reorderThresholdMilli) {
        lowStockCount += 1;
      }
    }

    return {
      kpis: {
        totalIngredients: ingredients.length,
        activeIngredients: ingredients.filter((i) => i.isActive).length,
        inStockIngredients: inStockCount,
        lowStockIngredients: lowStockCount,
        outOfStockIngredients: outOfStockCount,
        pendingPurchaseOrders: purchaseOrders.length,
        pendingTransfers: transfers.length,
        openCounts: counts,
        openAlerts: alerts.length,
        wasteRecords: wasteCount,
        ...(showCost ? { totalValuationPaisa: totalValuationPaisa.toString() } : {}),
      },
      canViewCost: showCost,
      alerts: alerts.map((a) => ({
        alertId: a.alertId,
        outletId: a.outletId,
        outletName: a.outlet.name,
        ingredientId: a.ingredientId,
        ingredientName: a.ingredient.nameEn,
        ingredientCode: a.ingredient.code,
        baseUnit: a.ingredient.baseUnit,
        status: a.status,
        onHandMilli: a.onHandMilli.toString(),
        thresholdMilli: a.thresholdMilli.toString(),
        updatedAt: a.updatedAt.toISOString(),
      })),
      pendingDeliveries: purchaseOrders.map((po) => ({
        poId: po.poId,
        poNumber: po.poNumber,
        status: po.status,
        supplierName: po.supplier.name,
        outletName: po.outlet.name,
        lineCount: po.lines.length,
        createdAt: po.createdAt.toISOString(),
      })),
      pendingTransfers: transfers.map((t) => ({
        transferId: t.transferId,
        transferNumber: t.transferNumber,
        status: t.status,
        fromOutletName: t.fromOutlet.name,
        toOutletName: t.toOutlet.name,
        lineCount: t.lines.length,
        createdAt: t.createdAt.toISOString(),
      })),
      recentMovements: recentMovements.map((m) => ({
        movementId: m.movementId,
        outletName: m.outlet.name,
        ingredientName: m.ingredient.nameEn,
        ingredientCode: m.ingredient.code,
        baseUnit: m.ingredient.baseUnit,
        movementType: m.movementType,
        quantityDeltaMilli: m.quantityDeltaMilli.toString(),
        reason: m.reason,
        postedAt: m.postedAt.toISOString(),
      })),
    };
  });
}

export async function recordOpeningStock(
  auth: AuthContext,
  input: {
    outletId: string;
    ingredientId: string;
    quantityMilli: string;
    unitCostPaisaPerUnit?: string;
    reason?: string;
    idempotencyKey: string;
  },
) {
  const outletId = resolveScopedOutletId(auth, input.outletId);
  if (!outletId) {
    throw new AppError("Outlet is required", 400, "OUTLET_REQUIRED");
  }
  const qtyMilli = BigInt(input.quantityMilli);
  const unitCostPaisa = BigInt(input.unitCostPaisaPerUnit ?? "0");
  const explicitValueDeltaPaisa = (qtyMilli * unitCostPaisa) / MILLI_SCALE;
  const effectKey = `opening:${outletId}:${input.ingredientId}:${input.idempotencyKey}`;

  return withTenantTx(auth, async (tx) => {
    const existingByKey = await tx.stockMovement.findUnique({
      where: {
        tenantId_effectKey: {
          tenantId: auth.tenantId,
          effectKey,
        },
      },
    });
    if (existingByKey) {
      return {
        movementId: existingByKey.movementId,
        idempotentReplay: true,
      };
    }

    // Serialize concurrent opening-stock writes per ingredient to prevent duplicate opening balances
    await tx.$executeRaw`
      SELECT ingredient_id FROM public.ingredients
      WHERE tenant_id = ${auth.tenantId}::uuid AND ingredient_id = ${input.ingredientId}::uuid
      FOR UPDATE
    `;

    const priorOpening = await tx.stockMovement.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId,
        ingredientId: input.ingredientId,
        movementType: "opening",
      },
      select: { movementId: true },
    });
    if (priorOpening) {
      throw new AppError(
        "Opening stock is already recorded for this ingredient at this outlet. Use stock adjustment for corrections.",
        409,
        "OPENING_STOCK_ALREADY_SET",
      );
    }

    const res = await applyStockDeltaInTx(tx, {
      tenantId: auth.tenantId,
      outletId,
      ingredientId: input.ingredientId,
      movementType: "opening",
      quantityDeltaMilli: qtyMilli,
      explicitValueDeltaPaisa,
      sourceType: "opening_stock",
      sourceId: input.ingredientId,
      effectKey,
      reason: input.reason ?? "Initial opening stock",
      actorId: auth.userId,
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId,
        userId: auth.userId,
        role: auth.role,
        action: "inventory.opening_stock.recorded",
        entity: "stock_movement",
        entityId: res.movement.movementId,
        after: {
          ingredientId: input.ingredientId,
          quantityMilli: qtyMilli.toString(),
        },
      },
      tx,
    );

    return {
      movementId: res.movement.movementId,
      idempotentReplay: res.idempotentReplay,
    };
  });
}

export async function listStockCounts(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const counts = await tx.stockCount.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
      },
      include: {
        outlet: { select: { name: true } },
        lines: {
          include: {
            ingredient: { select: { nameEn: true, code: true, baseUnit: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return counts.map((c) => ({
      countId: c.countId,
      outletId: c.outletId,
      outletName: c.outlet.name,
      status: c.status,
      notes: c.notes,
      version: Number(c.version),
      createdAt: c.createdAt.toISOString(),
      postedAt: c.postedAt?.toISOString() ?? null,
      lines: c.lines.map((l) => ({
        countLineId: l.countLineId,
        ingredientId: l.ingredientId,
        ingredientName: l.ingredient.nameEn,
        ingredientCode: l.ingredient.code,
        baseUnit: l.ingredient.baseUnit,
        expectedMilli: l.expectedMilli.toString(),
        countedMilli: l.countedMilli.toString(),
        varianceMilli: l.varianceMilli.toString(),
      })),
    }));
  });
}

export async function listStockAdjustments(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const rows = await tx.stockAdjustment.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
      },
      include: {
        outlet: { select: { name: true } },
        ingredient: { select: { nameEn: true, code: true, baseUnit: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return rows.map((r) => ({
      adjustmentId: r.adjustmentId,
      outletId: r.outletId,
      outletName: r.outlet.name,
      ingredientId: r.ingredientId,
      ingredientName: r.ingredient.nameEn,
      ingredientCode: r.ingredient.code,
      baseUnit: r.ingredient.baseUnit,
      quantityDeltaMilli: r.quantityDeltaMilli.toString(),
      reason: r.reason,
      createdAt: r.createdAt.toISOString(),
    }));
  });
}

export async function listWasteRecords(auth: AuthContext, outletId?: string) {
  const scopedOutlet = resolveScopedOutletId(auth, outletId);
  return withTenantTx(auth, async (tx) => {
    const [rows, outlets, ingredients] = await Promise.all([
      tx.wasteRecord.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutlet ? { outletId: scopedOutlet } : {}),
        },
        orderBy: { occurredAt: "desc" },
        take: 100,
      }),
      tx.outlet.findMany({
        where: { tenantId: auth.tenantId },
        select: { outletId: true, name: true },
      }),
      tx.ingredient.findMany({
        where: { tenantId: auth.tenantId },
        select: { ingredientId: true, nameEn: true, code: true, baseUnit: true },
      }),
    ]);

    const outletMap = new Map(outlets.map((o) => [o.outletId, o.name]));
    const ingMap = new Map(ingredients.map((i) => [i.ingredientId, i]));

    return rows.map((r) => {
      const ing = ingMap.get(r.ingredientId);
      return {
        wasteId: r.wasteId,
        outletId: r.outletId,
        outletName: outletMap.get(r.outletId) ?? "Outlet",
        ingredientId: r.ingredientId,
        ingredientName: ing?.nameEn ?? "Prepared Item",
        ingredientCode: ing?.code ?? "—",
        baseUnit: ing?.baseUnit ?? "unit",
        quantityMilli: r.quantityMilli.toString(),
        wasteKind: r.wasteKind,
        reason: r.reason,
        createdAt: r.occurredAt.toISOString(),
      };
    });
  });
}

export async function generatePurchaseOrderGrnPdf(
  auth: AuthContext,
  poId: string,
): Promise<{ buffer: Buffer; filename: string }> {
  const showCost = canViewInventoryCost(auth);
  const data = await withTenantTx(auth, async (tx) => {
    const po = await tx.purchaseOrder.findFirst({
      where: { tenantId: auth.tenantId, poId },
      include: {
        tenant: { select: { name: true } },
        supplier: { select: { name: true, phone: true, email: true } },
        outlet: { select: { name: true, address: true } },
        lines: {
          include: {
            ingredient: { select: { nameEn: true, code: true, baseUnit: true } },
          },
        },
        receipts: {
          include: {
            lines: true,
          },
          orderBy: { receivedAt: "desc" },
        },
      },
    });
    if (!po) {
      throw new AppError("Purchase order not found", 404, "PO_NOT_FOUND");
    }
    return po;
  });

  const doc = createPdfDocument({
    paperSize: DocumentPaperSize.A4,
    title: `Goods Received Note - ${data.poNumber}`,
  });
  const bufferPromise = collectPdfBuffer(doc);

  drawDocumentHeader(doc, {
    brandName: data.tenant.name,
    subtitle: `${data.outlet.name}${data.outlet.address ? ` · ${data.outlet.address}` : ""}`,
    documentTitle: "GOODS RECEIVED NOTE / PURCHASE SUMMARY",
    documentRef: data.poNumber,
    status: data.status.toUpperCase(),
  });

  doc.font("Helvetica").fontSize(10).fillColor("#111827");
  doc.text(`Supplier: ${data.supplier.name}`);
  if (data.supplier.phone) doc.text(`Supplier Phone: ${data.supplier.phone}`);
  doc.text(`Order Date: ${data.createdAt.toISOString().slice(0, 10)}`);
  doc.text(`Receipts Recorded: ${data.receipts.length}`);
  doc.moveDown(0.75);

  doc.font("Helvetica-Bold").fontSize(10).text("Line Items", { underline: true });
  doc.moveDown(0.35);

  for (const line of data.lines) {
    const ordered = Number(line.orderedMilli) / 1000;
    const received = Number(line.receivedMilli) / 1000;
    const outstanding = Math.max(0, ordered - received);
    const costLabel = showCost
      ? ` | Unit Cost: NPR ${(Number(line.unitCostPaisa) / 100).toFixed(2)}`
      : "";
    doc
      .font("Helvetica")
      .fontSize(9.5)
      .text(
        `• ${line.ingredient.code} — ${line.ingredient.nameEn}: Ordered ${ordered.toFixed(2)} ${line.ingredient.baseUnit}, Received ${received.toFixed(2)} ${line.ingredient.baseUnit}, Outstanding ${outstanding.toFixed(2)} ${line.ingredient.baseUnit}${costLabel}`,
      );
  }

  if (data.receipts.length > 0) {
    doc.moveDown(0.75);
    doc.font("Helvetica-Bold").fontSize(10).text("Receiving History", { underline: true });
    doc.moveDown(0.35);
    for (const r of data.receipts) {
      doc
        .font("Helvetica")
        .fontSize(9.5)
        .text(
          `GRN ${r.receiptId.slice(0, 8).toUpperCase()} (${r.receivedAt.toISOString().slice(0, 16).replace("T", " ")}) — ${r.lines.length} line(s)`,
        );
    }
  }

  doc.end();
  const buffer = await bufferPromise;
  return { buffer, filename: `grn-${data.poNumber}.pdf` };
}

export async function generateInventoryWorkbookXlsx(
  auth: AuthContext,
  outletId?: string,
): Promise<{ buffer: Buffer; filename: string }> {
  const showCost = canViewInventoryCost(auth);
  const [valuation, movements, alerts, purchaseOrders, transfers, waste] =
    await Promise.all([
      getInventoryValuationReport(auth, outletId),
      listStockMovements(auth, { outletId, limit: 200 }),
      listInventoryAlerts(auth, outletId),
      listPurchaseOrders(auth, outletId),
      listStockTransfers(auth),
      listWasteRecords(auth, outletId),
    ]);

  const wb = createWorkbook("Brezza Inventory Control");

  const balanceCols: ExcelColumnDefinition<(typeof valuation.items)[number]>[] = [
    { header: "Outlet", key: "outletName", width: 22, value: (r) => r.outletName },
    { header: "Code", key: "ingredientCode", width: 16, value: (r) => r.ingredientCode },
    { header: "Ingredient", key: "ingredientName", width: 28, value: (r) => r.ingredientName },
    { header: "Unit", key: "baseUnit", width: 10, value: (r) => r.baseUnit },
    {
      header: "On Hand",
      key: "onHand",
      width: 14,
      isNumeric: true,
      numberFormat: "#,##0.00",
      value: (r) => Number(r.onHandMilli) / 1000,
    },
  ];
  if (showCost) {
    balanceCols.push({
      header: "Stock Value (NPR)",
      key: "stockValue",
      width: 18,
      isNumeric: true,
      numberFormat: "#,##0.00",
      value: (r) => Number(r.stockValuePaisa) / 100,
    });
  }

  addStyledSheet(wb, {
    name: "01 Stock Balances",
    title: "Brezza Inventory — Stock Balances",
    subtitle: `Generated ${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`,
    columns: balanceCols,
    rows: valuation.items,
  });

  addStyledSheet(wb, {
    name: "02 Stock Movements",
    title: "Brezza Inventory — Stock Movement Ledger",
    columns: [
      { header: "Posted At", key: "postedAt", width: 20, value: (r) => r.postedAt },
      { header: "Outlet", key: "outletName", width: 20, value: (r) => r.outletName },
      { header: "Ingredient", key: "ingredientName", width: 24, value: (r) => r.ingredientName },
      { header: "Type", key: "movementType", width: 16, value: (r) => r.movementType },
      {
        header: "Qty Delta",
        key: "qty",
        width: 14,
        isNumeric: true,
        numberFormat: "#,##0.00",
        value: (r) => Number(r.quantityDeltaMilli) / 1000,
      },
      { header: "Unit", key: "baseUnit", width: 10, value: (r) => r.baseUnit },
      { header: "Reason", key: "reason", width: 28, value: (r) => r.reason ?? "" },
    ],
    rows: movements,
  });

  addStyledSheet(wb, {
    name: "03 Low Stock Alerts",
    title: "Brezza Inventory — Low Stock Alerts",
    columns: [
      { header: "Outlet", key: "outletName", width: 20, value: (r) => r.outletName },
      { header: "Ingredient", key: "ingredientName", width: 24, value: (r) => r.ingredientName },
      { header: "Status", key: "status", width: 14, value: (r) => r.status },
      {
        header: "On Hand",
        key: "onHand",
        width: 14,
        isNumeric: true,
        numberFormat: "#,##0.00",
        value: (r) => Number(r.onHandMilli) / 1000,
      },
      {
        header: "Threshold",
        key: "threshold",
        width: 14,
        isNumeric: true,
        numberFormat: "#,##0.00",
        value: (r) => Number(r.thresholdMilli) / 1000,
      },
      { header: "Unit", key: "baseUnit", width: 10, value: (r) => r.baseUnit },
    ],
    rows: alerts,
  });

  addStyledSheet(wb, {
    name: "04 Purchase Orders",
    title: "Brezza Inventory — Purchase Orders",
    columns: [
      { header: "PO Number", key: "poNumber", width: 18, value: (r) => r.poNumber },
      { header: "Supplier", key: "supplier", width: 24, value: (r) => r.supplierName },
      { header: "Outlet", key: "outlet", width: 20, value: (r) => r.outletName },
      { header: "Status", key: "status", width: 18, value: (r) => r.status },
      { header: "Created At", key: "createdAt", width: 20, value: (r) => r.createdAt },
    ],
    rows: purchaseOrders,
  });

  addStyledSheet(wb, {
    name: "05 Stock Transfers",
    title: "Brezza Inventory — Stock Transfers",
    columns: [
      { header: "Transfer #", key: "transferNumber", width: 18, value: (r) => r.transferNumber },
      { header: "From Outlet", key: "from", width: 20, value: (r) => r.fromOutlet.name },
      { header: "To Outlet", key: "to", width: 20, value: (r) => r.toOutlet.name },
      { header: "Status", key: "status", width: 16, value: (r) => r.status },
      { header: "Created At", key: "createdAt", width: 20, value: (r) => r.createdAt },
    ],
    rows: transfers,
  });

  addStyledSheet(wb, {
    name: "06 Wastage",
    title: "Brezza Inventory — Wastage Records",
    columns: [
      { header: "Outlet", key: "outletName", width: 20, value: (r) => r.outletName },
      { header: "Ingredient", key: "ingredientName", width: 24, value: (r) => r.ingredientName },
      { header: "Kind", key: "wasteKind", width: 18, value: (r) => r.wasteKind },
      {
        header: "Quantity",
        key: "qty",
        width: 14,
        isNumeric: true,
        numberFormat: "#,##0.00",
        value: (r) => Number(r.quantityMilli) / 1000,
      },
      { header: "Unit", key: "baseUnit", width: 10, value: (r) => r.baseUnit },
      { header: "Reason", key: "reason", width: 28, value: (r) => r.reason },
      { header: "Recorded At", key: "createdAt", width: 20, value: (r) => r.createdAt },
    ],
    rows: waste,
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    filename: `brezza-inventory-${new Date().toISOString().slice(0, 10)}.xlsx`,
  };
}
