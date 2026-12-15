import { prisma } from "@/lib/dbConnect.js";
import type { SeedProfileConfig } from "../seed.config.js";
import type { SeedTenantContext } from "./platform.seed.js";
import {
  BASE_INGREDIENTS,
  BASE_PRODUCTS,
  MENU_CATEGORIES,
} from "../data/nepal-catalog.js";
import { deterministicUuid, insertInChunks, seedSlug } from "../utils/identifiers.js";
import { SeededRandom } from "../utils/random.js";

export interface SeededMenuItemRef {
  itemId: string;
  tenantId: string;
  nameEn: string;
  basePricePaisa: bigint;
  variantId: string | null;
  variantName: string | null;
  variantAdjPaisa: bigint;
  modifierId: string | null;
  modifierTitle: string | null;
  modifierDeltaPaisa: bigint;
}

export interface CatalogInventorySeedResult {
  itemsByTenant: Map<string, SeededMenuItemRef[]>;
  tablesByOutlet: Map<string, string[]>;
  devicesByOutlet: Map<string, string[]>;
  ingredientsByTenant: Map<string, { ingredientId: string; costPaisa: bigint }[]>;
}

export async function seedCatalogAndInventory(
  config: SeedProfileConfig,
  tenants: SeedTenantContext[],
): Promise<CatalogInventorySeedResult> {
  const rng = new SeededRandom(config.randomSeed + 101);
  const now = new Date();

  const itemsByTenant = new Map<string, SeededMenuItemRef[]>();
  const tablesByOutlet = new Map<string, string[]>();
  const devicesByOutlet = new Map<string, string[]>();
  const ingredientsByTenant = new Map<string, { ingredientId: string; costPaisa: bigint }[]>();

  const deviceRows: {
    deviceId: string;
    slug: string;
    tenantId: string;
    outletId: string;
    name: string;
    platform: "ios" | "android" | "web";
    appVersion: string;
    syncStatus: "online" | "delayed" | "error";
    lastSeenAt: Date;
    lastSyncAt: Date;
  }[] = [];

  const pricingConfigRows: {
    configId: string;
    tenantId: string;
    outletId: string;
    taxMode: "exclusive" | "inclusive";
    vatBp: number;
    serviceChargeBp: number;
  }[] = [];

  const tableRows: {
    tableId: string;
    slug: string;
    tenantId: string;
    outletId: string;
    name: string;
    capacity: number;
    status: "available" | "occupied" | "reserved";
  }[] = [];

  const categoryRows: {
    categoryId: string;
    tenantId: string;
    slug: string;
    code: string;
    nameEn: string;
    nameNe: string;
    sortOrder: number;
    isAvailable: boolean;
  }[] = [];

  const menuItemRows: {
    itemId: string;
    tenantId: string;
    categoryId: string;
    slug: string;
    sku: string;
    nameEn: string;
    nameNe: string;
    description: string;
    basePricePaisa: bigint;
    isActive: boolean;
    isAvailable: boolean;
  }[] = [];

  const variantRows: {
    variantId: string;
    tenantId: string;
    itemId: string;
    code: string;
    nameEn: string;
    nameNe: string;
    priceAdjustmentPaisa: bigint;
    sortOrder: number;
  }[] = [];

  const modGroupRows: {
    groupId: string;
    tenantId: string;
    slug: string;
    titleEn: string;
    titleNe: string;
    minSelections: number;
    maxSelections: number;
    isRequired: boolean;
  }[] = [];

  const modifierRows: {
    modifierId: string;
    tenantId: string;
    groupId: string;
    code: string;
    titleEn: string;
    titleNe: string;
    priceDeltaPaisa: bigint;
    sortOrder: number;
  }[] = [];

  const itemModGroupRows: {
    tenantId: string;
    itemId: string;
    groupId: string;
    displayOrder: number;
  }[] = [];

  const overrideRows: {
    overrideId: string;
    tenantId: string;
    outletId: string;
    itemId: string;
    priceOverridePaisa: bigint;
    isAvailable: boolean;
  }[] = [];

  const ingredientRows: {
    ingredientId: string;
    tenantId: string;
    code: string;
    nameEn: string;
    dimension: "mass" | "volume" | "count";
    baseUnit: "g" | "ml" | "piece";
    reorderThresholdMilli: bigint;
  }[] = [];

  const conversionRows: {
    conversionId: string;
    tenantId: string;
    ingredientId: string;
    packName: string;
    toBaseMilli: bigint;
  }[] = [];

  const recipeRows: {
    recipeId: string;
    tenantId: string;
    menuItemId: string;
    name: string;
    activeVersionId: string;
  }[] = [];

  const recipeVersionRows: {
    recipeVersionId: string;
    tenantId: string;
    recipeId: string;
    versionNumber: number;
    status: "published";
    publishedAt: Date;
  }[] = [];

  const recipeLineRows: {
    recipeLineId: string;
    tenantId: string;
    recipeVersionId: string;
    ingredientId: string;
    quantityMilli: bigint;
  }[] = [];

  const supplierRows: {
    supplierId: string;
    tenantId: string;
    code: string;
    name: string;
    phone: string;
    email: string;
    address: string;
  }[] = [];

  const poRows: {
    poId: string;
    tenantId: string;
    outletId: string;
    supplierId: string;
    poNumber: string;
    status: "draft" | "approved" | "partially_received" | "received" | "cancelled";
    subtotalPaisa: bigint;
    taxPaisa: bigint;
    totalPaisa: bigint;
    createdById: string;
    createdAt: Date;
  }[] = [];

  const poLineRows: {
    poLineId: string;
    tenantId: string;
    poId: string;
    ingredientId: string;
    orderedMilli: bigint;
    receivedMilli: bigint;
    unitCostPaisa: bigint;
    lineTotalPaisa: bigint;
  }[] = [];

  const grRows: {
    receiptId: string;
    tenantId: string;
    outletId: string;
    poId: string;
    receiptNumber: string;
    idempotencyKey: string;
    totalValuePaisa: bigint;
    receivedById: string;
    receivedAt: Date;
  }[] = [];

  const grLineRows: {
    receiptLineId: string;
    tenantId: string;
    receiptId: string;
    poLineId: string;
    ingredientId: string;
    receivedMilli: bigint;
    allocatedCostPaisa: bigint;
  }[] = [];

  const stockBalanceRows: {
    balanceId: string;
    tenantId: string;
    outletId: string;
    ingredientId: string;
    onHandMilli: bigint;
    stockValuePaisa: bigint;
  }[] = [];

  const stockMovementRows: {
    movementId: string;
    tenantId: string;
    outletId: string;
    ingredientId: string;
    movementType: "opening" | "receive" | "consumption" | "waste" | "count_variance" | "transfer_out" | "transfer_in";
    quantityDeltaMilli: bigint;
    valueDeltaPaisa: bigint;
    unitCostPaisaPerUnit: bigint;
    sourceType: string;
    sourceId: string;
    effectKey: string;
    actorId: string;
    occurredAt: Date;
    postedAt: Date;
  }[] = [];

  const inventoryAlertRows: {
    alertId: string;
    tenantId: string;
    outletId: string;
    ingredientId: string;
    status: "open" | "acknowledged" | "resolved";
    onHandMilli: bigint;
    thresholdMilli: bigint;
  }[] = [];

  const stockCountRows: {
    countId: string;
    tenantId: string;
    outletId: string;
    countNumber: string;
    status: "posted" | "draft";
    createdById: string;
    postedById: string | null;
    postedAt: Date | null;
  }[] = [];

  const stockCountLineRows: {
    countLineId: string;
    tenantId: string;
    countId: string;
    ingredientId: string;
    expectedMilli: bigint;
    countedMilli: bigint;
    varianceMilli: bigint;
  }[] = [];

  const stockAdjRows: {
    adjustmentId: string;
    tenantId: string;
    outletId: string;
    ingredientId: string;
    quantityDeltaMilli: bigint;
    valueDeltaPaisa: bigint;
    reason: string;
    approvedById: string;
    createdById: string;
    idempotencyKey: string;
  }[] = [];

  const wasteRows: {
    wasteId: string;
    tenantId: string;
    outletId: string;
    ingredientId: string;
    quantityMilli: bigint;
    costValuePaisa: bigint;
    wasteKind: "raw_spoilage" | "prepared_void";
    reason: string;
    operatorId: string;
    idempotencyKey: string;
  }[] = [];

  const transferRows: {
    transferId: string;
    tenantId: string;
    fromOutletId: string;
    toOutletId: string;
    transferNumber: string;
    status: "received" | "dispatched";
    dispatchedById: string;
    dispatchedAt: Date;
    receivedById: string | null;
    receivedAt: Date | null;
  }[] = [];

  const transferLineRows: {
    transferLineId: string;
    tenantId: string;
    transferId: string;
    ingredientId: string;
    requestedMilli: bigint;
    dispatchedMilli: bigint;
    receivedMilli: bigint;
    dispatchedValuePaisa: bigint;
    receivedValuePaisa: bigint;
  }[] = [];

  const activeTenants = tenants.filter((t) => !t.isEmpty);
  const productsPerTenant = Math.max(30, Math.ceil((config.productsTarget - config.demoTenantProducts) / Math.max(1, activeTenants.length - 1)));

  for (let ti = 0; ti < activeTenants.length; ti++) {
    const t = activeTenants[ti]!;
    const actorId = t.users[0]?.userId ?? deterministicUuid("fallback-actor", t.tenantId);

    for (let oi = 0; oi < t.outlets.length; oi++) {
      const o = t.outlets[oi]!;
      const devList: string[] = [];
      const devCount = t.isDemo ? 3 : 2;
      for (let d = 1; d <= devCount; d++) {
        const devId = deterministicUuid("device", `${o.outletId}-${d}`);
        deviceRows.push({
          deviceId: devId,
          slug: seedSlug("dev", `${ti}-${oi}-${d}`),
          tenantId: t.tenantId,
          outletId: o.outletId,
          name: `${o.name} POS ${d}`,
          platform: d === 1 ? "ios" : d === 2 ? "android" : "web",
          appVersion: "1.4.2",
          syncStatus: d === 1 ? "online" : rng.pick(["online", "delayed", "error"]),
          lastSeenAt: now,
          lastSyncAt: now,
        });
        devList.push(devId);
      }
      devicesByOutlet.set(o.outletId, devList);

      pricingConfigRows.push({
        configId: deterministicUuid("pricing-cfg", o.outletId),
        tenantId: t.tenantId,
        outletId: o.outletId,
        taxMode: "exclusive",
        vatBp: 1300,
        serviceChargeBp: oi % 2 === 0 ? 0 : 1000,
      });

      const tblList: string[] = [];
      const tblCount = t.isDemo ? 6 : 3;
      for (let tb = 1; tb <= tblCount; tb++) {
        const tableId = deterministicUuid("table", `${o.outletId}-${tb}`);
        tableRows.push({
          tableId,
          slug: seedSlug("tbl", `${ti}-${oi}-${tb}`),
          tenantId: t.tenantId,
          outletId: o.outletId,
          name: `Table ${String(tb).padStart(2, "0")}`,
          capacity: tb % 2 === 0 ? 4 : 2,
          status: tb % 5 === 0 ? "occupied" : tb % 7 === 0 ? "reserved" : "available",
        });
        tblList.push(tableId);
      }
      tablesByOutlet.set(o.outletId, tblList);
    }

    const catCount = t.isDemo ? MENU_CATEGORIES.length : 6;
    const catIdByCode = new Map<string, string>();
    for (let c = 0; c < catCount; c++) {
      const catDef = MENU_CATEGORIES[c]!;
      const categoryId = deterministicUuid("cat", `${t.tenantId}-${catDef.code}`);
      categoryRows.push({
        categoryId,
        tenantId: t.tenantId,
        slug: seedSlug("cat", `${ti}-${catDef.code.toLowerCase()}`),
        code: `BRZ_${catDef.code}`,
        nameEn: catDef.nameEn,
        nameNe: catDef.nameNe,
        sortOrder: c + 1,
        isAvailable: true,
      });
      catIdByCode.set(catDef.code, categoryId);
    }

    const mgMilkId = deterministicUuid("mg", `${t.tenantId}-milk`);
    const mgSugarId = deterministicUuid("mg", `${t.tenantId}-sugar`);
    const mgExtrasId = deterministicUuid("mg", `${t.tenantId}-extras`);
    modGroupRows.push(
      { groupId: mgMilkId, tenantId: t.tenantId, slug: seedSlug("mg-milk", ti), titleEn: "Milk Selection", titleNe: "दूध छनोट", minSelections: 0, maxSelections: 1, isRequired: false },
      { groupId: mgSugarId, tenantId: t.tenantId, slug: seedSlug("mg-sugar", ti), titleEn: "Sugar Level", titleNe: "चिनीको मात्रा", minSelections: 0, maxSelections: 1, isRequired: false },
      { groupId: mgExtrasId, tenantId: t.tenantId, slug: seedSlug("mg-extras", ti), titleEn: "Extras", titleNe: "थप", minSelections: 0, maxSelections: 3, isRequired: false },
    );

    const modOatId = deterministicUuid("mod", `${t.tenantId}-oat`);
    const modShotId = deterministicUuid("mod", `${t.tenantId}-shot`);
    modifierRows.push(
      { modifierId: deterministicUuid("mod", `${t.tenantId}-regmilk`), tenantId: t.tenantId, groupId: mgMilkId, code: "REG_MILK", titleEn: "Regular Milk", titleNe: "सामान्य दूध", priceDeltaPaisa: 0n, sortOrder: 1 },
      { modifierId: modOatId, tenantId: t.tenantId, groupId: mgMilkId, code: "OAT_MILK", titleEn: "Oat Milk", titleNe: "ओट मिल्क", priceDeltaPaisa: 6000n, sortOrder: 2 },
      { modifierId: deterministicUuid("mod", `${t.tenantId}-soy`), tenantId: t.tenantId, groupId: mgMilkId, code: "SOY_MILK", titleEn: "Soy Milk", titleNe: "सोया मिल्क", priceDeltaPaisa: 5000n, sortOrder: 3 },
      { modifierId: deterministicUuid("mod", `${t.tenantId}-nosug`), tenantId: t.tenantId, groupId: mgSugarId, code: "NO_SUGAR", titleEn: "No Sugar", titleNe: "चिनी बिना", priceDeltaPaisa: 0n, sortOrder: 1 },
      { modifierId: deterministicUuid("mod", `${t.tenantId}-regsug`), tenantId: t.tenantId, groupId: mgSugarId, code: "REG_SUGAR", titleEn: "Regular Sugar", titleNe: "सामान्य चिनी", priceDeltaPaisa: 0n, sortOrder: 2 },
      { modifierId: modShotId, tenantId: t.tenantId, groupId: mgExtrasId, code: "EXTRA_SHOT", titleEn: "Extra Espresso Shot", titleNe: "थप एस्प्रेसो शट", priceDeltaPaisa: 7000n, sortOrder: 1 },
      { modifierId: deterministicUuid("mod", `${t.tenantId}-caramel`), tenantId: t.tenantId, groupId: mgExtrasId, code: "CARAMEL_SYRUP", titleEn: "Caramel Syrup", titleNe: "क्यारामेल सिरप", priceDeltaPaisa: 5000n, sortOrder: 2 },
      { modifierId: deterministicUuid("mod", `${t.tenantId}-cheese`), tenantId: t.tenantId, groupId: mgExtrasId, code: "EXTRA_CHEESE", titleEn: "Extra Cheese", titleNe: "थप चीज", priceDeltaPaisa: 8000n, sortOrder: 3 },
    );

    const ingList: { ingredientId: string; costPaisa: bigint }[] = [];
    const ingCount = t.isDemo ? BASE_INGREDIENTS.length : 6;
    for (let ig = 0; ig < ingCount; ig++) {
      const ingDef = BASE_INGREDIENTS[ig]!;
      const ingredientId = deterministicUuid("ing", `${t.tenantId}-${ingDef.code}`);
      ingredientRows.push({
        ingredientId,
        tenantId: t.tenantId,
        code: `BRZ-${ingDef.code}`,
        nameEn: ingDef.name,
        dimension: ingDef.dim,
        baseUnit: ingDef.unit,
        reorderThresholdMilli: 500000n,
      });
      ingList.push({ ingredientId, costPaisa: ingDef.costPaisa });
      if (ig < 2) {
        conversionRows.push({
          conversionId: deterministicUuid("conv", `${ingredientId}-pack`),
          tenantId: t.tenantId,
          ingredientId,
          packName: "1kg / 1L Pack",
          toBaseMilli: 1000000n,
        });
      }
    }
    ingredientsByTenant.set(t.tenantId, ingList);

    const targetItems = t.isDemo ? config.demoTenantProducts : productsPerTenant;
    const tenantItems: SeededMenuItemRef[] = [];
    const firstCatId = Array.from(catIdByCode.values())[0]!;

    for (let p = 0; p < targetItems; p++) {
      const base = BASE_PRODUCTS[p % BASE_PRODUCTS.length]!;
      const batchNum = Math.floor(p / BASE_PRODUCTS.length);
      const itemId = deterministicUuid("item", `${t.tenantId}-${p}`);
      const catId = catIdByCode.get(base.cat) ?? firstCatId;
      const suffix = batchNum === 0 ? "" : ` Reserve #${batchNum + 1}`;
      const isLongName = p === 0 && t.isDemo;
      const nameEn = isLongName
        ? `${base.nameEn} — Single-Origin Himalayan Specialty Roast Reserve Edition`
        : `${base.nameEn}${suffix}`;

      menuItemRows.push({
        itemId,
        tenantId: t.tenantId,
        categoryId: catId,
        slug: seedSlug("item", `${ti}-${p}`),
        sku: `BRZ-${base.sku}-${String(p).padStart(3, "0")}`,
        nameEn,
        nameNe: base.nameNe,
        description: `Freshly prepared ${base.nameEn} for Nepal café service.`,
        basePricePaisa: base.paisa,
        isActive: p % 25 !== 0,
        isAvailable: p % 15 !== 0,
      });

      let variantId: string | null = null;
      let variantName: string | null = null;
      let variantAdjPaisa = 0n;
      if (p < 15) {
        const regVarId = deterministicUuid("var", `${itemId}-reg`);
        const lgVarId = deterministicUuid("var", `${itemId}-lg`);
        variantRows.push(
          { variantId: regVarId, tenantId: t.tenantId, itemId, code: "REG", nameEn: "Regular", nameNe: "नियमित", priceAdjustmentPaisa: 0n, sortOrder: 1 },
          { variantId: lgVarId, tenantId: t.tenantId, itemId, code: "LRG", nameEn: "Large", nameNe: "ठूलो", priceAdjustmentPaisa: 4000n, sortOrder: 2 },
        );
        variantId = lgVarId;
        variantName = "Large";
        variantAdjPaisa = 4000n;
      }

      if (p < 12) {
        itemModGroupRows.push({
          tenantId: t.tenantId,
          itemId,
          groupId: p % 2 === 0 ? mgMilkId : mgExtrasId,
          displayOrder: 1,
        });
      }

      if (p < 3 && t.outlets[0]) {
        overrideRows.push({
          overrideId: deterministicUuid("override-item", `${itemId}-${t.outlets[0].outletId}`),
          tenantId: t.tenantId,
          outletId: t.outlets[0].outletId,
          itemId,
          priceOverridePaisa: base.paisa + 1000n,
          isAvailable: true,
        });
      }

      if (p < 6) {
        const recipeId = deterministicUuid("recipe", itemId);
        const rvId = deterministicUuid("rv", itemId);
        recipeRows.push({ recipeId, tenantId: t.tenantId, menuItemId: itemId, name: `${base.nameEn} Recipe`, activeVersionId: rvId });
        recipeVersionRows.push({ recipeVersionId: rvId, tenantId: t.tenantId, recipeId, versionNumber: 1, status: "published", publishedAt: now });
        recipeLineRows.push(
          { recipeLineId: deterministicUuid("rl", `${rvId}-1`), tenantId: t.tenantId, recipeVersionId: rvId, ingredientId: ingList[0]!.ingredientId, quantityMilli: 18000n },
          { recipeLineId: deterministicUuid("rl", `${rvId}-2`), tenantId: t.tenantId, recipeVersionId: rvId, ingredientId: ingList[1]!.ingredientId, quantityMilli: 150000n },
        );
      }

      tenantItems.push({
        itemId,
        tenantId: t.tenantId,
        nameEn,
        basePricePaisa: base.paisa,
        variantId,
        variantName,
        variantAdjPaisa,
        modifierId: p % 2 === 0 ? modOatId : modShotId,
        modifierTitle: p % 2 === 0 ? "Oat Milk" : "Extra Espresso Shot",
        modifierDeltaPaisa: p % 2 === 0 ? 6000n : 7000n,
      });
    }
    itemsByTenant.set(t.tenantId, tenantItems);

    const supCount = Math.max(2, Math.ceil(config.suppliersTarget / Math.max(1, activeTenants.length)));
    const supIds: string[] = [];
    const supTypes = ["Coffee Bean", "Dairy", "Bakery", "Packaging", "Grocery", "Beverage"];
    for (let s = 0; s < supCount; s++) {
      const supplierId = deterministicUuid("sup", `${t.tenantId}-${s}`);
      supplierRows.push({
        supplierId,
        tenantId: t.tenantId,
        code: `SUP-${String(s + 1).padStart(3, "0")}`,
        name: `Nepal ${supTypes[s % supTypes.length]} Suppliers #${s + 1}`,
        phone: "+977-9800000100",
        email: `supplier.${ti}.${s}@example.test`,
        address: "Kathmandu Valley",
      });
      supIds.push(supplierId);
    }

    const poCount = Math.max(1, Math.ceil(config.purchaseOrdersTarget / Math.max(1, activeTenants.length)));
    const primaryOutletId = t.outlets[0]?.outletId;
    if (primaryOutletId) {
      for (let p = 0; p < poCount; p++) {
        const poId = deterministicUuid("po", `${t.tenantId}-${p}`);
        const ing = ingList[p % ingList.length]!;
        const orderedMilli = 5000000n;
        const unitCost = ing.costPaisa;
        const lineTotal = (orderedMilli / 1000n) * unitCost;
        const status = p % 5 === 0 ? ("draft" as const) : ("received" as const);
        poRows.push({
          poId,
          tenantId: t.tenantId,
          outletId: primaryOutletId,
          supplierId: supIds[p % supIds.length]!,
          poNumber: `PO-${ti}-${String(p + 1).padStart(4, "0")}`,
          status,
          subtotalPaisa: lineTotal,
          taxPaisa: 0n,
          totalPaisa: lineTotal,
          createdById: actorId,
          createdAt: new Date(now.getTime() - rng.int(1, 90) * 86_400_000),
        });
        const poLineId = deterministicUuid("pol", `${poId}-1`);
        poLineRows.push({
          poLineId,
          tenantId: t.tenantId,
          poId,
          ingredientId: ing.ingredientId,
          orderedMilli,
          receivedMilli: status === "received" ? orderedMilli : 0n,
          unitCostPaisa: unitCost,
          lineTotalPaisa: lineTotal,
        });
        if (status === "received") {
          const receiptId = deterministicUuid("gr", poId);
          grRows.push({
            receiptId,
            tenantId: t.tenantId,
            outletId: primaryOutletId,
            poId,
            receiptNumber: `GRN-${ti}-${String(p + 1).padStart(4, "0")}`,
            idempotencyKey: seedSlug("grn", `${ti}-${p}`),
            totalValuePaisa: lineTotal,
            receivedById: actorId,
            receivedAt: now,
          });
          grLineRows.push({
            receiptLineId: deterministicUuid("grl", receiptId),
            tenantId: t.tenantId,
            receiptId,
            poLineId,
            ingredientId: ing.ingredientId,
            receivedMilli: orderedMilli,
            allocatedCostPaisa: lineTotal,
          });
          stockMovementRows.push({
            movementId: deterministicUuid("sm-gr", receiptId),
            tenantId: t.tenantId,
            outletId: primaryOutletId,
            ingredientId: ing.ingredientId,
            movementType: "receive",
            quantityDeltaMilli: orderedMilli,
            valueDeltaPaisa: lineTotal,
            unitCostPaisaPerUnit: unitCost,
            sourceType: "goods_receipt",
            sourceId: receiptId,
            effectKey: seedSlug("sm-gr", `${ti}-${p}`),
            actorId,
            occurredAt: now,
            postedAt: now,
          });
        }
      }

      for (const o of t.outlets) {
        for (let ig = 0; ig < ingList.length; ig++) {
          const ing = ingList[ig]!;
          const onHand = ig === ingList.length - 1 ? 0n : ig % 4 === 0 ? 120000n : 2500000n;
          const val = (onHand / 1000n) * ing.costPaisa;
          stockBalanceRows.push({
            balanceId: deterministicUuid("sb", `${o.outletId}-${ing.ingredientId}`),
            tenantId: t.tenantId,
            outletId: o.outletId,
            ingredientId: ing.ingredientId,
            onHandMilli: onHand,
            stockValuePaisa: val,
          });
          stockMovementRows.push({
            movementId: deterministicUuid("sm-open", `${o.outletId}-${ing.ingredientId}`),
            tenantId: t.tenantId,
            outletId: o.outletId,
            ingredientId: ing.ingredientId,
            movementType: "opening",
            quantityDeltaMilli: onHand,
            valueDeltaPaisa: val,
            unitCostPaisaPerUnit: ing.costPaisa,
            sourceType: "opening",
            sourceId: o.outletId,
            effectKey: seedSlug("sm-open", `${o.outletId}-${ig}`),
            actorId,
            occurredAt: new Date(now.getTime() - 180 * 86_400_000),
            postedAt: new Date(now.getTime() - 180 * 86_400_000),
          });
          if (onHand <= 500000n) {
            inventoryAlertRows.push({
              alertId: deterministicUuid("ialert", `${o.outletId}-${ing.ingredientId}`),
              tenantId: t.tenantId,
              outletId: o.outletId,
              ingredientId: ing.ingredientId,
              status: "open",
              onHandMilli: onHand,
              thresholdMilli: 500000n,
            });
          }
        }
      }

      const scRepeat = ti < 5 ? 2 : 1;
      for (let sr = 0; sr < scRepeat; sr++) {
        const cntId = deterministicUuid("sc", `${t.tenantId}-${sr + 1}`);
        stockCountRows.push({
          countId: cntId,
          tenantId: t.tenantId,
          outletId: primaryOutletId,
          countNumber: `SC-${ti}-${String(sr + 1).padStart(3, "0")}`,
          status: "posted",
          createdById: actorId,
          postedById: actorId,
          postedAt: now,
        });
        stockCountLineRows.push({
          countLineId: deterministicUuid("scl", `${cntId}-1`),
          tenantId: t.tenantId,
          countId: cntId,
          ingredientId: ingList[0]!.ingredientId,
          expectedMilli: 2500000n,
          countedMilli: 2450000n,
          varianceMilli: -50000n,
        });
        stockAdjRows.push({
          adjustmentId: deterministicUuid("sadj", `${t.tenantId}-${sr + 1}`),
          tenantId: t.tenantId,
          outletId: primaryOutletId,
          ingredientId: ingList[0]!.ingredientId,
          quantityDeltaMilli: -50000n,
          valueDeltaPaisa: -12500n,
          reason: "Cycle count variance",
          approvedById: actorId,
          createdById: actorId,
          idempotencyKey: seedSlug("sadj", `${ti}-${sr}`),
        });
        wasteRows.push({
          wasteId: deterministicUuid("waste", `${t.tenantId}-${sr + 1}`),
          tenantId: t.tenantId,
          outletId: primaryOutletId,
          ingredientId: ingList[1]!.ingredientId,
          quantityMilli: 100000n,
          costValuePaisa: 1200n,
          wasteKind: "raw_spoilage",
          reason: "End-of-day milk spoilage",
          operatorId: actorId,
          idempotencyKey: seedSlug("waste", `${ti}-${sr}`),
        });
      }

      if (t.outlets.length >= 2) {
        for (let trIdx = 1; trIdx <= 3; trIdx++) {
          const trId = deterministicUuid("tr", `${t.tenantId}-${trIdx}`);
          transferRows.push({
            transferId: trId,
            tenantId: t.tenantId,
            fromOutletId: t.outlets[0]!.outletId,
            toOutletId: t.outlets[1]!.outletId,
            transferNumber: `TR-${ti}-${String(trIdx).padStart(3, "0")}`,
            status: "received",
            dispatchedById: actorId,
            dispatchedAt: now,
            receivedById: actorId,
            receivedAt: now,
          });
          transferLineRows.push({
            transferLineId: deterministicUuid("trl", `${trId}-1`),
            tenantId: t.tenantId,
            transferId: trId,
            ingredientId: ingList[0]!.ingredientId,
            requestedMilli: 200000n,
            dispatchedMilli: 200000n,
            receivedMilli: 200000n,
            dispatchedValuePaisa: 50000n,
            receivedValuePaisa: 50000n,
          });
        }
      }
    }
  }

  await insertInChunks(deviceRows, config.batchSize, (c) => prisma.device.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(pricingConfigRows, config.batchSize, (c) => prisma.outletPricingConfig.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(tableRows, config.batchSize, (c) => prisma.cafeTable.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(categoryRows, config.batchSize, (c) => prisma.category.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(modGroupRows, config.batchSize, (c) => prisma.modifierGroup.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(modifierRows, config.batchSize, (c) => prisma.modifier.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(menuItemRows, config.batchSize, (c) => prisma.menuItem.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(variantRows, config.batchSize, (c) => prisma.itemVariant.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(itemModGroupRows, config.batchSize, (c) => prisma.itemModifierGroup.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(overrideRows, config.batchSize, (c) => prisma.itemOutletOverride.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(ingredientRows, config.batchSize, (c) => prisma.ingredient.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(conversionRows, config.batchSize, (c) => prisma.unitConversion.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(recipeRows, config.batchSize, (c) => prisma.recipe.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(recipeVersionRows, config.batchSize, (c) => prisma.recipeVersion.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(recipeLineRows, config.batchSize, (c) => prisma.recipeLine.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(supplierRows, config.batchSize, (c) => prisma.supplier.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(poRows, config.batchSize, (c) => prisma.purchaseOrder.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(poLineRows, config.batchSize, (c) => prisma.purchaseOrderLine.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(grRows, config.batchSize, (c) => prisma.goodsReceipt.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(grLineRows, config.batchSize, (c) => prisma.goodsReceiptLine.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(stockBalanceRows, config.batchSize, (c) => prisma.stockBalance.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(stockMovementRows, config.batchSize, (c) => prisma.stockMovement.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(inventoryAlertRows, config.batchSize, (c) => prisma.inventoryAlert.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(stockCountRows, config.batchSize, (c) => prisma.stockCount.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(stockCountLineRows, config.batchSize, (c) => prisma.stockCountLine.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(stockAdjRows, config.batchSize, (c) => prisma.stockAdjustment.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(wasteRows, config.batchSize, (c) => prisma.wasteRecord.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(transferRows, config.batchSize, (c) => prisma.stockTransfer.createMany({ data: c, skipDuplicates: true }));
  await insertInChunks(transferLineRows, config.batchSize, (c) => prisma.stockTransferLine.createMany({ data: c, skipDuplicates: true }));

  return { itemsByTenant, tablesByOutlet, devicesByOutlet, ingredientsByTenant };
}
