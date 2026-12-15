import { prisma } from "@/lib/dbConnect.js";
import { withScopedTenantTx } from "@/lib/tenant-tx.js";
import {
  ConsentPurpose,
  CreditEntryType,
} from "@/modules/customer/enums/customer.enum.js";
import {
  BaseUnit,
  UnitDimension,
} from "@/modules/inventory/enums/inventory.enum.js";
import { LoyaltyEntryType } from "@/modules/loyalty/enums/loyalty.enum.js";
import { SyncConflictType } from "@/modules/sync/enums/sync.enum.js";

export async function seedDomainData() {
  const owner = await prisma.user.findFirst({
    where: { email: "owner@gmail.com" },
    select: { userId: true, tenantId: true },
  });
  if (!owner) {
    return { skipped: true };
  }

  const { tenantId, userId } = owner;

  return withScopedTenantTx(tenantId, userId, async (tx) => {
    // 1. Ensure 3 realistic Nepal outlets exist
    const outlets = await tx.outlet.findMany({
      where: { tenantId },
      orderBy: { createdAt: "asc" },
    });
    const primaryOutlet = outlets[0];
    if (!primaryOutlet) {
      return { skipped: true };
    }
    const secondaryOutlet = outlets[1] ?? primaryOutlet;

    // 2. Seed CafeTables
    const tableDefs = [
      { slug: `${primaryOutlet.slug}-t01`, name: "Table 01 (Window)", capacity: 4 },
      { slug: `${primaryOutlet.slug}-t02`, name: "Table 02 (Garden)", capacity: 4 },
      { slug: `${primaryOutlet.slug}-t03`, name: "Table 03 (Counter)", capacity: 2 },
      { slug: `${primaryOutlet.slug}-t04`, name: "Table 04 (Lounge)", capacity: 6 },
    ];
    for (const td of tableDefs) {
      await tx.cafeTable.upsert({
        where: { slug: td.slug },
        create: {
          tenantId,
          outletId: primaryOutlet.outletId,
          slug: td.slug,
          name: td.name,
          capacity: td.capacity,
          status: "available",
        },
        update: {},
      });
    }

    // 3. Seed Menu Categories & Items + Outlet Overrides
    const categoriesData = [
      { slug: `chiya-tea-${tenantId.slice(0, 6)}`, code: "CHIYA", nameEn: "Chiya & Tea", nameNe: "चिया", sortOrder: 1 },
      { slug: `espresso-coffee-${tenantId.slice(0, 6)}`, code: "COFFEE", nameEn: "Espresso & Coffee", nameNe: "कफी", sortOrder: 2 },
      { slug: `bakery-snacks-${tenantId.slice(0, 6)}`, code: "BAKERY", nameEn: "Bakery & Snacks", nameNe: "बेकरी", sortOrder: 3 },
    ];
    const catMap = new Map<string, string>();
    for (const c of categoriesData) {
      const cat = await tx.category.upsert({
        where: { tenantId_slug: { tenantId, slug: c.slug } },
        create: {
          tenantId,
          slug: c.slug,
          code: c.code,
          nameEn: c.nameEn,
          nameNe: c.nameNe,
          sortOrder: c.sortOrder,
          isAvailable: true,
        },
        update: {},
      });
      catMap.set(c.code, cat.categoryId);
    }

    const menuItemsData = [
      {
        slug: `matka-chiya-${tenantId.slice(0, 6)}`,
        sku: "TEA-MTK-01",
        catCode: "CHIYA",
        nameEn: "Matka Chiya",
        nameNe: "मटका चिया",
        basePricePaisa: 12000n,
      },
      {
        slug: `masala-chiya-${tenantId.slice(0, 6)}`,
        sku: "TEA-MSL-02",
        catCode: "CHIYA",
        nameEn: "Masala Chiya",
        nameNe: "मसला चिया",
        basePricePaisa: 9000n,
      },
      {
        slug: `iced-oat-latte-${tenantId.slice(0, 6)}`,
        sku: "COF-OAT-01",
        catCode: "COFFEE",
        nameEn: "Iced Oat Milk Latte",
        nameNe: "आइस्ड ओट लट्टे",
        basePricePaisa: 36000n,
      },
      {
        slug: `americano-${tenantId.slice(0, 6)}`,
        sku: "COF-AMR-02",
        catCode: "COFFEE",
        nameEn: "Double Americano",
        nameNe: "डबल अमेरिकानो",
        basePricePaisa: 18000n,
      },
      {
        slug: `butter-croissant-${tenantId.slice(0, 6)}`,
        sku: "BAK-CRS-01",
        catCode: "BAKERY",
        nameEn: "Butter Croissant",
        nameNe: "बटर क्रोइसेन्ट",
        basePricePaisa: 24000n,
      },
    ];

    const seededItemIds: Array<{ itemId: string; nameEn: string; price: bigint }> = [];
    for (const m of menuItemsData) {
      const item = await tx.menuItem.upsert({
        where: { tenantId_slug: { tenantId, slug: m.slug } },
        create: {
          tenantId,
          categoryId: catMap.get(m.catCode)!,
          slug: m.slug,
          sku: m.sku,
          nameEn: m.nameEn,
          nameNe: m.nameNe,
          basePricePaisa: m.basePricePaisa,
          isAvailable: true,
        },
        update: {},
      });
      seededItemIds.push({ itemId: item.itemId, nameEn: item.nameEn, price: item.basePricePaisa });
    }

    if (secondaryOutlet.outletId !== primaryOutlet.outletId && seededItemIds[2]) {
      const existingOv = await tx.itemOutletOverride.findFirst({
        where: {
          tenantId,
          itemId: seededItemIds[2].itemId,
          outletId: secondaryOutlet.outletId,
        },
      });
      if (!existingOv) {
        await tx.itemOutletOverride.create({
          data: {
            tenantId,
            itemId: seededItemIds[2].itemId,
            outletId: secondaryOutlet.outletId,
            priceOverridePaisa: 38000n,
            isAvailable: true,
          },
        });
      }
    }

    // 4. Seed Ingredients, StockBalances, Supplier & StockTransfer
    const ingredientsData = [
      { code: "ING-BEANS", nameEn: "Roasted Arabica Espresso Beans", nameNe: "रोस्टेड अरेबिका कफी", dimension: UnitDimension.mass, baseUnit: BaseUnit.g, qty: 42000n, reorder: 5000n },
      { code: "ING-OATMILK", nameEn: "Oat Milk Barista Edition", nameNe: "ओट मिल्क", dimension: UnitDimension.volume, baseUnit: BaseUnit.ml, qty: 24000n, reorder: 4000n },
      { code: "ING-CHAI", nameEn: "Assam CTC Tea Leaves", nameNe: "चिया पत्ती", dimension: UnitDimension.mass, baseUnit: BaseUnit.g, qty: 18000n, reorder: 3000n },
      { code: "ING-MILK", nameEn: "Fresh Whole Milk", nameNe: "ताजा दूध", dimension: UnitDimension.volume, baseUnit: BaseUnit.ml, qty: 50000n, reorder: 10000n },
    ];
    const ingIds: string[] = [];
    for (const ing of ingredientsData) {
      const row = await tx.ingredient.upsert({
        where: { tenantId_code: { tenantId, code: ing.code } },
        create: {
          tenantId,
          code: ing.code,
          nameEn: ing.nameEn,
          nameNe: ing.nameNe,
          dimension: ing.dimension,
          baseUnit: ing.baseUnit,
          reorderThresholdMilli: ing.reorder,
        },
        update: {},
      });
      ingIds.push(row.ingredientId);
      for (const out of outlets) {
        const bal = await tx.stockBalance.findFirst({
          where: { tenantId, outletId: out.outletId, ingredientId: row.ingredientId },
        });
        if (!bal) {
          await tx.stockBalance.create({
            data: {
              tenantId,
              outletId: out.outletId,
              ingredientId: row.ingredientId,
              onHandMilli: ing.qty,
            },
          });
        }
      }
    }

    await tx.supplier.upsert({
      where: { tenantId_code: { tenantId, code: "SUP-HCR-01" } },
      create: {
        tenantId,
        code: "SUP-HCR-01",
        name: "Himalayan Coffee Roasters",
        phone: "+97714412345",
        email: "supply@himalayancoffee.np",
        address: "Lalitpur Industrial Estate",
      },
      update: {},
    });

    if (outlets.length >= 2 && ingIds[0]) {
      const trfNo = "TRF-2083-089";
      const existingTrf = await tx.stockTransfer.findFirst({
        where: { tenantId, transferNumber: trfNo },
      });
      if (!existingTrf) {
        await tx.stockTransfer.create({
          data: {
            tenantId,
            transferNumber: trfNo,
            fromOutletId: primaryOutlet.outletId,
            toOutletId: secondaryOutlet.outletId,
            status: "dispatched",
            notes: "Morning roastery replenishment",
            dispatchedAt: new Date(),
            lines: {
              create: [{ ingredientId: ingIds[0], requestedMilli: 15000n }],
            },
          },
        });
      }
    }

    // 5. Seed Today's Completed Orders for HQ & Owner Dashboard Telemetry
    const sampleOrders = [
      { slug: `seed-ord-1-${tenantId.slice(0, 6)}`, num: "ORD-2083-1001", outletId: primaryOutlet.outletId, itemIdx: 0, qty: 3 },
      { slug: `seed-ord-2-${tenantId.slice(0, 6)}`, num: "ORD-2083-1002", outletId: primaryOutlet.outletId, itemIdx: 2, qty: 2 },
      { slug: `seed-ord-3-${tenantId.slice(0, 6)}`, num: "ORD-2083-1003", outletId: secondaryOutlet.outletId, itemIdx: 4, qty: 4 },
    ];
    for (const so of sampleOrders) {
      const item = seededItemIds[so.itemIdx];
      if (!item) continue;
      const existingOrd = await tx.cafeOrder.findUnique({ where: { slug: so.slug } });
      if (!existingOrd) {
        const sub = item.price * BigInt(so.qty);
        const vat = (sub * 1300n + 5000n) / 10000n;
        const total = sub + vat;
        await tx.cafeOrder.create({
          data: {
            tenantId,
            outletId: so.outletId,
            slug: so.slug,
            orderNumber: so.num,
            orderType: "takeaway",
            status: "paid",
            subtotalPaisa: sub,
            vatPaisa: vat,
            totalPaisa: total,
            paymentMethod: "cash",
            paymentStatus: "paid",
            paidAt: new Date(),
            createdById: userId,
            items: [{ itemId: item.itemId, nameEn: item.nameEn, quantity: so.qty, unitPricePaisa: item.price.toString() }],
            orderItems: {
              create: [
                {
                  tenant: { connect: { tenantId } },
                  menuItemId: item.itemId,
                  itemNameSnapshot: item.nameEn,
                  quantity: so.qty,
                  unitPricePaisa: item.price,
                  lineSubtotalPaisa: sub,
                  lineTotalPaisa: sub,
                },
              ],
            },
          },
        });
      }
    }

    // 6. Seed Loyalty Program & Customers (CRM + Loyalty + Udharo)
    const prog = await tx.loyaltyProgramVersion.findFirst({
      where: { tenantId, version: 1 },
    });
    if (!prog) {
      await tx.loyaltyProgramVersion.create({
        data: {
          tenantId,
          version: 1,
          isActive: true,
          earnRatePointsPer100: 10,
          minSpendPaisa: 10000n,
          pointValuePaisa: 100n,
          minRedeemPoints: 50n,
          maxRedeemPct: 50,
          expiryDays: 365,
        },
      });
    }

    const customersData = [
      { slug: `sita-gurung-${tenantId.slice(0, 6)}`, name: "Sita Gurung", nameNe: "सीता गुरुङ", phone: "+9779841000101", email: "sita@example.np", limit: 500000n, charge: 175000n, repay: 50000n, pts: 240n },
      { slug: `aarav-shrestha-${tenantId.slice(0, 6)}`, name: "Aarav Shrestha", nameNe: "आरव श्रेष्ठ", phone: "+9779851000202", email: "aarav@example.np", limit: 300000n, charge: 85000n, repay: 0n, pts: 120n },
      { slug: `maya-tamang-${tenantId.slice(0, 6)}`, name: "Maya Tamang", nameNe: "माया तामाङ", phone: "+9779803000303", email: "maya@example.np", limit: 200000n, charge: 0n, repay: 0n, pts: 85n },
    ];
    for (const c of customersData) {
      const existing = await tx.customer.findUnique({
        where: { tenantId_slug: { tenantId, slug: c.slug } },
      });
      if (!existing) {
        const netOutstanding = c.charge - c.repay;
        const created = await tx.customer.create({
          data: {
            tenantId,
            slug: c.slug,
            name: c.name,
            nameNe: c.nameNe,
            phone: c.phone,
            email: c.email,
            consents: {
              create: [
                { tenantId, purpose: ConsentPurpose.transactional, granted: true, actorUserId: userId },
                { tenantId, purpose: ConsentPurpose.marketing_sms, granted: true, actorUserId: userId },
              ],
            },
            feedbacks: {
              create: [{ tenantId, outletId: primaryOutlet.outletId, rating: 5, comment: "Great Matka Chiya and fast counter service!" }],
            },
            loyaltyAcct: {
              create: {
                tenantId,
                availablePoints: c.pts,
                lifetimeEarned: c.pts,
                entries: {
                  create: [
                    {
                      tenantId,
                      entryType: LoyaltyEntryType.earned,
                      points: c.pts,
                      operationKey: `seed-earn-${c.slug}`,
                      sourceRef: "SEED-ORD",
                      actorUserId: userId,
                    },
                  ],
                },
              },
            },
            creditAccount: {
              create: {
                tenantId,
                creditLimitPaisa: c.limit,
                outstandingPaisa: netOutstanding,
                entries: {
                  create: [
                    ...(c.charge > 0n
                      ? [
                          {
                            tenantId,
                            outletId: primaryOutlet.outletId,
                            entryType: CreditEntryType.charge,
                            amountPaisa: c.charge,
                            remainingPaisa: netOutstanding,
                            operationKey: `seed-charge-${c.slug}`,
                            reason: "Monthly café tab",
                            actorUserId: userId,
                          },
                        ]
                      : []),
                    ...(c.repay > 0n
                      ? [
                          {
                            tenantId,
                            outletId: primaryOutlet.outletId,
                            entryType: CreditEntryType.repayment,
                            amountPaisa: c.repay,
                            remainingPaisa: 0n,
                            operationKey: `seed-repay-${c.slug}`,
                            sourceRef: "cash",
                            reason: "Counter cash settlement",
                            actorUserId: userId,
                          },
                        ]
                      : []),
                  ],
                },
              },
            },
          },
        });
        void created;
      }
    }

    // 7. Seed 1 Sample SyncConflict + 1 Historical SupportAccessGrant
    const existingConflict = await tx.syncConflict.findFirst({
      where: { tenantId },
    });
    if (!existingConflict) {
      await tx.syncConflict.create({
        data: {
          tenantId,
          outletId: primaryOutlet.outletId,
          deviceId: "00000000-0000-0000-0000-000000000001",
          eventId: "00000000-0000-0000-0000-000000000002",
          conflictType: SyncConflictType.price_mismatch,
          reason: "Offline Matka Chiya price NPR 110 differed from updated base price NPR 120",
          capturedPaisa: 12430n,
          localSnapshot: { localOrderNumber: "0001", totalPaisa: "12430" },
          serverSnapshot: { serverSubtotalPaisa: "12000" },
        },
      });
    }

    const existingGrant = await tx.supportAccessGrant.findFirst({
      where: { tenantId },
    });
    if (!existingGrant) {
      await tx.supportAccessGrant.create({
        data: {
          tenantId,
          actorId: userId,
          scope: "read_only",
          reason: "Initial thermal printer setup on Counter 1",
          ticketRef: "SUP-8492-KTM",
          expiresAt: new Date(Date.now() - 60 * 60 * 1000),
        },
      });
    }

    return {
      skipped: false,
      outlets: outlets.length,
      menuItems: seededItemIds.length,
      ingredients: ingIds.length,
      customers: customersData.length,
    };
  });
}
