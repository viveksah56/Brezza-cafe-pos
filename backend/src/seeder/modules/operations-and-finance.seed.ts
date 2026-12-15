import { createHash } from "node:crypto";
import { prisma } from "@/lib/dbConnect.js";
import type { SeedProfileConfig } from "../seed.config.js";
import type { SeedTenantContext } from "./platform.seed.js";
import type { CatalogInventorySeedResult } from "./catalog-and-inventory.seed.js";
import { EXPENSE_CATEGORIES_DATA, FIRST_NAMES, LAST_NAMES } from "../data/nepal-catalog.js";
import { deterministicUuid, insertInChunks, seedSlug } from "../utils/identifiers.js";
import { computeOrderMoney } from "../utils/money.js";
import { generateHistoricalDate } from "../utils/dates.js";
import { SeededRandom } from "../utils/random.js";

export async function seedOperationsAndFinance(
  config: SeedProfileConfig,
  tenants: SeedTenantContext[],
  catalog: CatalogInventorySeedResult,
): Promise<void> {
  const rng = new SeededRandom(config.randomSeed + 202);
  const now = new Date();
  const activeTenants = tenants.filter((t) => !t.isEmpty);

  const custPerTenant = Math.max(10, Math.ceil((config.customersTarget - config.demoTenantCustomers) / Math.max(1, activeTenants.length - 1)));
  const ordersPerTenant = Math.max(20, Math.ceil((config.ordersTarget - config.demoTenantOrders) / Math.max(1, activeTenants.length - 1)));
  const shiftsPerTenant = Math.max(2, Math.ceil(config.shiftsTarget / Math.max(1, activeTenants.length)));
  const expensesPerTenant = Math.max(4, Math.ceil((config.expensesTarget - config.demoTenantExpenses) / Math.max(1, activeTenants.length - 1)));
  const auditsPerTenant = Math.max(50, Math.ceil((config.auditLogsTarget - config.demoTenantAuditLogs) / Math.max(1, activeTenants.length - 1)));

  let globalOrderSeq = 1;
  let globalRefundCount = 0;
  let globalAuditSeq = 1;

  for (let ti = 0; ti < activeTenants.length; ti++) {
    const t = activeTenants[ti]!;
    const items = catalog.itemsByTenant.get(t.tenantId) ?? [];
    const ings = catalog.ingredientsByTenant.get(t.tenantId) ?? [];
    if (items.length === 0 || t.outlets.length === 0) continue;

    const actorId = t.users[0]?.userId ?? deterministicUuid("fallback-actor", t.tenantId);

    // 1. Customers, Consents, Feedback, Loyalty & Udharo
    const targetCust = t.isDemo ? config.demoTenantCustomers : custPerTenant;
    const customerIds: string[] = [];
    const loyaltyAccountIds: string[] = [];
    const creditAccountIds: string[] = [];

    const custRows: any[] = [];
    const consentRows: any[] = [];
    const feedbackRows: any[] = [];
    const loyaltyAccRows: any[] = [];
    const loyaltyEntryRows: any[] = [];
    const loyaltyResRows: any[] = [];
    const creditAccRows: any[] = [];
    const creditEntryRows: any[] = [];
    const creditAllocRows: any[] = [];

    await prisma.loyaltyProgramVersion.upsert({
      where: { tenantId_version: { tenantId: t.tenantId, version: 1 } },
      update: {},
      create: {
        programVersionId: deterministicUuid("lpv", t.tenantId),
        tenantId: t.tenantId,
        version: 1,
        isActive: true,
      },
    });
    if (ti < 5) {
      await prisma.loyaltyProgramVersion.upsert({
        where: { tenantId_version: { tenantId: t.tenantId, version: 2 } },
        update: {},
        create: {
          programVersionId: deterministicUuid("lpv-v2", t.tenantId),
          tenantId: t.tenantId,
          version: 2,
          isActive: false,
        },
      });
    }

    for (let c = 0; c < targetCust; c++) {
      const customerId = deterministicUuid("cust", `${t.tenantId}-${c}`);
      const name = `${FIRST_NAMES[(ti + c) % FIRST_NAMES.length]} ${LAST_NAMES[(ti * 3 + c) % LAST_NAMES.length]}`;
      custRows.push({
        customerId,
        tenantId: t.tenantId,
        slug: seedSlug("cust", `${ti}-${c}`),
        name,
        phone: `+977-9809${String(ti * 1000 + c).padStart(6, "0")}`,
        email: `customer.${ti}.${c}@example.test`,
        status: c % 25 === 0 ? "archived" : "active",
      });
      customerIds.push(customerId);

      consentRows.push({
        consentId: deterministicUuid("consent", `${customerId}-loyalty`),
        tenantId: t.tenantId,
        customerId,
        purpose: "loyalty_program",
        granted: c % 5 !== 0,
        actorUserId: actorId,
      });

      if (c < 5) {
        feedbackRows.push({
          feedbackId: deterministicUuid("fb", `${customerId}-1`),
          tenantId: t.tenantId,
          customerId,
          outletId: t.outlets[0]!.outletId,
          rating: rng.int(4, 5),
          comment: "Great chiya and fast counter service!",
        });
      }

      if (c % 2 === 0 || loyaltyAccountIds.length < 30) {
        const laId = deterministicUuid("la", customerId);
        const earned = BigInt(rng.int(100, 1200));
        const redeemed = BigInt(rng.int(0, 50));
        loyaltyAccRows.push({
          loyaltyAccountId: laId,
          tenantId: t.tenantId,
          customerId,
          availablePoints: earned - redeemed,
          lifetimeEarned: earned,
        });
        loyaltyAccountIds.push(laId);
        loyaltyEntryRows.push(
          {
            entryId: deterministicUuid("le-earn", `${laId}-1`),
            tenantId: t.tenantId,
            loyaltyAccountId: laId,
            entryType: "earned",
            points: earned,
            operationKey: seedSlug("le-earn", `${ti}-${c}`),
            reason: "Order points earned",
            actorUserId: actorId,
          },
          {
            entryId: deterministicUuid("le-red", `${laId}-1`),
            tenantId: t.tenantId,
            loyaltyAccountId: laId,
            entryType: "redeemed",
            points: -redeemed,
            operationKey: seedSlug("le-red", `${ti}-${c}`),
            reason: "Points redeemed",
            actorUserId: actorId,
          },
        );
        if (c < 2) {
          loyaltyResRows.push({
            reservationId: deterministicUuid("lres", `${laId}-1`),
            tenantId: t.tenantId,
            loyaltyAccountId: laId,
            orderRef: seedSlug("lres-ord", `${ti}-${c}`),
            points: 20n,
            status: "reserved",
            expiresAt: new Date(now.getTime() + 86_400_000),
          });
        }
      }

      if (c % 3 === 0 || creditAccountIds.length < 15) {
        const caId = deterministicUuid("ca", customerId);
        const chargeId = deterministicUuid("ce-chg", `${caId}-1`);
        const repayId = deterministicUuid("ce-rep", `${caId}-1`);
        const chargePaisa = 250000n;
        const repayPaisa = c % 2 === 0 ? 150000n : 250000n;
        const outstanding = chargePaisa - repayPaisa;
        creditAccRows.push({
          creditAccountId: caId,
          tenantId: t.tenantId,
          customerId,
          creditLimitPaisa: 1000000n,
          outstandingPaisa: outstanding,
        });
        creditAccountIds.push(caId);
        creditEntryRows.push(
          {
            entryId: chargeId,
            tenantId: t.tenantId,
            creditAccountId: caId,
            outletId: t.outlets[0]!.outletId,
            entryType: "charge",
            amountPaisa: chargePaisa,
            remainingPaisa: outstanding,
            operationKey: seedSlug("ce-chg", `${ti}-${c}`),
            reason: "Udharo café tab",
            actorUserId: actorId,
          },
          {
            entryId: repayId,
            tenantId: t.tenantId,
            creditAccountId: caId,
            outletId: t.outlets[0]!.outletId,
            entryType: "repayment",
            amountPaisa: repayPaisa,
            remainingPaisa: 0n,
            operationKey: seedSlug("ce-rep", `${ti}-${c}`),
            reason: "Partial Udharo repayment",
            actorUserId: actorId,
          },
        );
        if (c < 6) {
          creditAllocRows.push({
            allocationId: deterministicUuid("crepa", `${caId}-1`),
            tenantId: t.tenantId,
            repaymentId: repayId,
            chargeId,
            amountPaisa: repayPaisa,
          });
        }
      }
    }

    await insertInChunks(custRows, config.batchSize, (x) => prisma.customer.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(consentRows, config.batchSize, (x) => prisma.customerConsent.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(feedbackRows, config.batchSize, (x) => prisma.customerFeedback.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(loyaltyAccRows, config.batchSize, (x) => prisma.loyaltyAccount.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(loyaltyEntryRows, config.batchSize, (x) => prisma.loyaltyLedgerEntry.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(loyaltyResRows, config.batchSize, (x) => prisma.loyaltyReservation.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(creditAccRows, config.batchSize, (x) => prisma.customerCreditAccount.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(creditEntryRows, config.batchSize, (x) => prisma.customerCreditLedgerEntry.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(creditAllocRows, config.batchSize, (x) => prisma.creditRepaymentAllocation.createMany({ data: x, skipDuplicates: true }));

    // 2. Gateway Configs, Cash Registers, Shifts, Order Sequences
    const gwRows: any[] = [];
    const regRows: any[] = [];
    const shiftRows: any[] = [];
    const seqRows: any[] = [];
    const shiftByOutlet = new Map<string, { shiftId: string; openingFloatPaisa: bigint; cashSalesPaisa: bigint; cashRefundPaisa: bigint }>();

    const providers = ["fonepay", "esewa", "khalti", "nepalpay"] as const;
    for (const p of providers.slice(0, 2)) {
      gwRows.push({
        configId: deterministicUuid("gw", `${t.tenantId}-${p}`),
        tenantId: t.tenantId,
        outletId: t.outlets[0]!.outletId,
        provider: p,
        environment: "sandbox",
        alias: `${p.toUpperCase()} Sandbox`,
        isEnabled: true,
        isActive: true,
        qualificationStatus: "sandbox_qualified",
      });
    }

    for (let oi = 0; oi < t.outlets.length; oi++) {
      const o = t.outlets[oi]!;
      const regId = deterministicUuid("reg", o.outletId);
      regRows.push({
        registerId: regId,
        tenantId: t.tenantId,
        outletId: o.outletId,
        deviceId: catalog.devicesByOutlet.get(o.outletId)?.[0] ?? null,
        name: `${o.name} Register 1`,
      });
      seqRows.push({
        sequenceId: deterministicUuid("seq", o.outletId),
        tenantId: t.tenantId,
        outletId: o.outletId,
        businessDate: "2026-12-08",
        lastValue: 100,
      });

      const shPerOutlet = Math.max(1, Math.ceil(shiftsPerTenant / t.outlets.length));
      for (let s = 0; s < shPerOutlet; s++) {
        const shiftId = deterministicUuid("shift", `${o.outletId}-${s}`);
        const isOpen = s === 0;
        const openingFloat = 500000n;
        shiftRows.push({
          shiftId,
          slug: seedSlug("shift", `${ti}-${oi}-${s}`),
          tenantId: t.tenantId,
          outletId: o.outletId,
          userId: actorId,
          openingFloat: 5000,
          openingFloatPaisa: openingFloat,
          countedCash: isOpen ? null : 15000,
          expectedCash: isOpen ? null : 15000,
          countedCashPaisa: isOpen ? null : 1500000n,
          expectedCashPaisa: isOpen ? null : 1500000n,
          variancePaisa: isOpen ? null : 0n,
          registerId: regId,
          openedAt: new Date(now.getTime() - s * 86_400_000),
          closedAt: isOpen ? null : new Date(now.getTime() - s * 86_400_000 + 8 * 3_600_000),
        });
        if (s === 0) {
          shiftByOutlet.set(o.outletId, { shiftId, openingFloatPaisa: openingFloat, cashSalesPaisa: 0n, cashRefundPaisa: 0n });
        }
      }
    }

    await insertInChunks(gwRows, config.batchSize, (x) => prisma.merchantGatewayConfig.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(regRows, config.batchSize, (x) => prisma.cashRegister.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(seqRows, config.batchSize, (x) => prisma.orderSequence.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(shiftRows, config.batchSize, (x) => prisma.shift.createMany({ data: x, skipDuplicates: true }));

    // 3. Orders, Items, Bills, Payments, Refunds, Kitchen Tickets, Receipts, Stock Consumption
    const targetOrders = t.isDemo ? config.demoTenantOrders : ordersPerTenant;
    const orderRows: any[] = [];
    const orderItemRows: any[] = [];
    const orderItemModRows: any[] = [];
    const billRows: any[] = [];
    const billAllocRows: any[] = [];
    const intentRows: any[] = [];
    const attemptRows: any[] = [];
    const paymentRows: any[] = [];
    const payAllocRows: any[] = [];
    const payEventRows: any[] = [];
    const payJobRows: any[] = [];
    const refundRows: any[] = [];
    const refundAllocRows: any[] = [];
    const kdsRows: any[] = [];
    const kdsLineRows: any[] = [];
    const receiptRows: any[] = [];
    const printJobRows: any[] = [];
    const quoteRows: any[] = [];
    const idempRows: any[] = [];
    const cashMovRows: any[] = [];
    const invEffectRows: any[] = [];
    const stockMoveRows: any[] = [];

    for (let oIdx = 0; oIdx < targetOrders; oIdx++) {
      const outlet = t.outlets[oIdx % t.outlets.length]!;
      const shiftState = shiftByOutlet.get(outlet.outletId)!;
      const createdAt = generateHistoricalDate(rng, now, config.historyMonths);
      const orderId = deterministicUuid("order", `${t.tenantId}-${oIdx}`);
      const orderNum = `ORD-${String(globalOrderSeq++).padStart(7, "0")}`;
      const isVoided = oIdx % 33 === 0;
      const isPaid = !isVoided && oIdx % 12 !== 0;

      // 3 items per order on average -> ~60,000 order_items in full profile
      const itemCount = rng.int(2, 4);
      let subtotalPaisa = 0n;
      const lineRefs: { orderItemId: string; itemName: string; variantName: string | null; qty: number; lineSub: bigint; lineVat: bigint; lineTotal: bigint }[] = [];

      for (let li = 0; li < itemCount; li++) {
        const menu = items[(oIdx + li) % items.length]!;
        const qty = rng.int(1, 2);
        const modDelta = li === 0 && menu.modifierId ? menu.modifierDeltaPaisa : 0n;
        const unitPaisa = menu.basePricePaisa + (menu.variantId ? menu.variantAdjPaisa : 0n);
        const lineSub = (unitPaisa + modDelta) * BigInt(qty);
        const lineVat = (lineSub * 1300n) / 10000n;
        const lineTotal = lineSub + lineVat;
        subtotalPaisa += lineSub;

        const orderItemId = deterministicUuid("oi", `${orderId}-${li}`);
        orderItemRows.push({
          orderItemId,
          tenantId: t.tenantId,
          orderId,
          menuItemId: menu.itemId,
          variantId: menu.variantId,
          itemNameSnapshot: menu.nameEn,
          variantNameSnapshot: menu.variantName,
          quantity: qty,
          unitPricePaisa: unitPaisa,
          modifiersUnitPaisa: modDelta,
          lineSubtotalPaisa: lineSub,
          lineVatPaisa: lineVat,
          lineTotalPaisa: lineTotal,
          createdAt,
        });
        lineRefs.push({ orderItemId, itemName: menu.nameEn, variantName: menu.variantName, qty, lineSub, lineVat, lineTotal });

        if (modDelta > 0n && menu.modifierId) {
          orderItemModRows.push({
            orderItemModifierId: deterministicUuid("oim", `${orderItemId}-1`),
            tenantId: t.tenantId,
            orderItemId,
            modifierId: menu.modifierId,
            titleSnapshot: menu.modifierTitle ?? "Add-on",
            priceDeltaPaisa: modDelta,
            createdAt,
          });
        }
      }

      const money = computeOrderMoney(subtotalPaisa, oIdx % 10 === 0 ? 500 : 0, 1300, 0);
      const method = rng.weightedPick([
        { value: "cash" as const, weight: 55 },
        { value: "fonepay" as const, weight: 20 },
        { value: "esewa" as const, weight: 10 },
        { value: "khalti" as const, weight: 5 },
        { value: "card" as const, weight: 10 },
      ]);
      const gwProvider =
        method === "cash"
          ? ("cash" as const)
          : method === "card"
            ? ("manual_card" as const)
            : method;

      const tblList = catalog.tablesByOutlet.get(outlet.outletId) ?? [];
      orderRows.push({
        orderId,
        slug: seedSlug("ord", `${ti}-${oIdx}`),
        tenantId: t.tenantId,
        outletId: outlet.outletId,
        tableId: oIdx % 2 === 0 && tblList.length > 0 ? tblList[oIdx % tblList.length]! : null,
        createdById: actorId,
        orderNumber: orderNum,
        orderType: oIdx % 3 === 0 ? "takeaway" : oIdx % 7 === 0 ? "delivery" : "dine_in",
        status: isVoided ? "voided" : isPaid ? "paid" : "open",
        lifecycleStatus: isVoided ? "voided" : isPaid ? "completed" : "confirmed",
        fulfillmentStatus: isVoided ? "queued" : isPaid ? "served" : "preparing",
        paymentStatus: isVoided ? "unpaid" : isPaid ? "paid" : "unpaid",
        subtotalNpr: money.subtotalNpr,
        discountNpr: money.discountNpr,
        vatNpr: money.vatNpr,
        totalNpr: money.totalNpr,
        subtotalPaisa: money.subtotalPaisa,
        discountPaisa: money.discountPaisa,
        taxableBasePaisa: money.taxableBasePaisa,
        vatPaisa: money.vatPaisa,
        totalPaisa: money.totalPaisa,
        paymentMethod: isPaid ? method : null,
        paidAt: isPaid ? createdAt : null,
        createdAt,
      });

      if (oIdx < 5) {
        quoteRows.push({
          quoteId: deterministicUuid("quote", orderId),
          tenantId: t.tenantId,
          outletId: outlet.outletId,
          actorId,
          requestHash: seedSlug("qh", `${ti}-${oIdx}`),
          catalogVersionHash: "v1",
          pricingSnapshot: { subtotalPaisa: money.subtotalPaisa.toString(), vatPaisa: money.vatPaisa.toString() },
          totalPaisa: money.totalPaisa,
          expiresAt: new Date(createdAt.getTime() + 3_600_000),
          createdAt,
        });
        idempRows.push({
          idempotencyId: deterministicUuid("idemp", orderId),
          tenantId: t.tenantId,
          outletId: outlet.outletId,
          actorId,
          operation: "order.create",
          idempotencyKey: seedSlug("idem", `${ti}-${oIdx}`),
          requestHash: seedSlug("reqh", `${ti}-${oIdx}`),
          responseStatus: 201,
          responseBody: { orderId },
          expiresAt: new Date(createdAt.getTime() + 86_400_000),
        });
      }

      if (!isVoided && oIdx % 4 !== 3) {
        const ticketId = deterministicUuid("kt", orderId);
        kdsRows.push({
          ticketId,
          tenantId: t.tenantId,
          outletId: outlet.outletId,
          orderId,
          ticketNumber: `KDS-${String(globalOrderSeq).padStart(6, "0")}`,
          station: oIdx % 2 === 0 ? "barista" : "hot_kitchen",
          status: isPaid ? "served" : "queued",
          createdAt,
        });
        kdsLineRows.push({
          ticketLineId: deterministicUuid("ktl", `${ticketId}-0`),
          tenantId: t.tenantId,
          ticketId,
          orderItemId: lineRefs[0]!.orderItemId,
          itemNameSnapshot: lineRefs[0]!.itemName,
          variantNameSnapshot: lineRefs[0]!.variantName,
          quantity: lineRefs[0]!.qty,
          status: isPaid ? "served" : "queued",
          createdAt,
        });
      }

      if (isPaid) {
        const billId = deterministicUuid("bill", orderId);
        const intentId = deterministicUuid("pi", orderId);
        const paymentId = deterministicUuid("pay", orderId);
        const payAllocId = deterministicUuid("pa", orderId);

        billRows.push({
          billId,
          tenantId: t.tenantId,
          outletId: outlet.outletId,
          orderId,
          billNumber: `BIL-${String(globalOrderSeq).padStart(7, "0")}`,
          subtotalPaisa: money.subtotalPaisa,
          discountPaisa: money.discountPaisa,
          taxableBasePaisa: money.taxableBasePaisa,
          vatPaisa: money.vatPaisa,
          totalPaisa: money.totalPaisa,
          paidPaisa: money.totalPaisa,
          status: "paid",
          createdAt,
        });

        billAllocRows.push({
          allocationId: deterministicUuid("bla", `${billId}-0`),
          tenantId: t.tenantId,
          billId,
          orderItemId: lineRefs[0]!.orderItemId,
          quantity: lineRefs[0]!.qty,
          subtotalPaisa: money.subtotalPaisa,
          vatPaisa: money.vatPaisa,
          totalPaisa: money.totalPaisa,
          createdAt,
        });

        intentRows.push({
          intentId,
          tenantId: t.tenantId,
          outletId: outlet.outletId,
          orderId,
          billId,
          actorId,
          shiftId: shiftState.shiftId,
          provider: gwProvider,
          environment: "sandbox",
          requestedPaisa: money.totalPaisa,
          status: "succeeded",
          idempotencyKey: seedSlug("pi", `${ti}-${oIdx}`),
          requestHash: seedSlug("pih", `${ti}-${oIdx}`),
          correlationToken: seedSlug("pic", `${ti}-${oIdx}`),
          expiresAt: new Date(createdAt.getTime() + 900_000),
          settledAt: createdAt,
          createdAt,
        });

        attemptRows.push({
          attemptId: deterministicUuid("patt", intentId),
          tenantId: t.tenantId,
          intentId,
          operation: "settle",
          status: "succeeded",
          createdAt,
        });

        paymentRows.push({
          paymentId,
          tenantId: t.tenantId,
          outletId: outlet.outletId,
          orderId,
          billId,
          intentId,
          shiftId: shiftState.shiftId,
          actorId,
          provider: gwProvider,
          environment: "sandbox",
          evidenceType:
            method === "cash"
              ? "cash_drawer"
              : method === "card"
                ? "manual_recorded"
                : method === "fonepay"
                  ? "fonepay_verified"
                  : method === "esewa"
                    ? "esewa_epay_verified"
                    : "khalti_lookup",
          amountPaisa: money.totalPaisa,
          tenderedPaisa: money.totalPaisa,
          changePaisa: 0n,
          merchantRef: `MR-${ti}-${oIdx}`,
          settledAt: createdAt,
          createdAt,
        });

        payAllocRows.push({
          paymentAllocationId: payAllocId,
          tenantId: t.tenantId,
          paymentId,
          orderId,
          billId,
          amountPaisa: money.totalPaisa,
          createdAt,
        });

        if (method === "cash") {
          shiftState.cashSalesPaisa += money.totalPaisa;
          if (oIdx % 5 === 0) {
            cashMovRows.push({
              movementId: deterministicUuid("cm-sale", paymentId),
              tenantId: t.tenantId,
              outletId: outlet.outletId,
              shiftId: shiftState.shiftId,
              actorId,
              type: "cash_sale",
              amountPaisa: money.totalPaisa,
              reason: `Cash settlement ${orderNum}`,
              referenceId: paymentId,
              createdAt,
            });
          }
        }

        if (oIdx % 10 === 0) {
          payEventRows.push({
            eventId: deterministicUuid("pevt", intentId),
            tenantId: t.tenantId,
            intentId,
            provider: gwProvider,
            dedupeKey: seedSlug("pevt", `${ti}-${oIdx}`),
            eventType: "payment.settled",
            payloadDigest: seedSlug("pd", `${ti}-${oIdx}`),
            createdAt,
          });
        }

        if (oIdx % 40 === 1 && globalRefundCount < config.refundsTarget + 50) {
          globalRefundCount++;
          const refundId = deterministicUuid("ref", paymentId);
          const refAmount = money.totalPaisa / 2n;
          refundRows.push({
            refundId,
            tenantId: t.tenantId,
            outletId: outlet.outletId,
            orderId,
            paymentId,
            shiftId: shiftState.shiftId,
            requestedById: actorId,
            approvedById: actorId,
            amountPaisa: refAmount,
            reason: "Customer partial refund fixture",
            status: "succeeded",
            idempotencyKey: seedSlug("ref", `${ti}-${oIdx}`),
            completedAt: createdAt,
            createdAt,
          });
          refundAllocRows.push({
            refundAllocationId: deterministicUuid("refa", refundId),
            tenantId: t.tenantId,
            refundId,
            paymentAllocationId: payAllocId,
            amountPaisa: refAmount,
            createdAt,
          });
        }

        const receiptId = deterministicUuid("rcpt", orderId);
        receiptRows.push({
          receiptId,
          tenantId: t.tenantId,
          outletId: outlet.outletId,
          orderId,
          paymentId,
          receiptNumber: `RCP-${String(globalOrderSeq).padStart(7, "0")}`,
          snapshot: { orderNumber: orderNum, totalPaisa: money.totalPaisa.toString() },
          createdById: actorId,
          createdAt,
        });

        if (oIdx < 6) {
          printJobRows.push({
            printJobId: deterministicUuid("pj", receiptId),
            tenantId: t.tenantId,
            outletId: outlet.outletId,
            receiptId,
            actorId,
            createdAt,
          });
        }

        // Inventory consumption movements (>= 30,000 in full profile)
        if (ings.length > 0) {
          const ing = ings[oIdx % ings.length]!;
          stockMoveRows.push({
            movementId: deterministicUuid("sm-sale", orderId),
            tenantId: t.tenantId,
            outletId: outlet.outletId,
            ingredientId: ing.ingredientId,
            movementType: "consumption",
            quantityDeltaMilli: -18000n,
            valueDeltaPaisa: -4500n,
            unitCostPaisaPerUnit: ing.costPaisa,
            sourceType: "order",
            sourceId: orderId,
            effectKey: seedSlug("sm-sale", `${ti}-${oIdx}`),
            actorId,
            occurredAt: createdAt,
            postedAt: createdAt,
          });
          if (oIdx < 15) {
            invEffectRows.push({
              effectId: deterministicUuid("ieff", orderId),
              tenantId: t.tenantId,
              outletId: outlet.outletId,
              orderId,
              orderRevision: 1n,
              effectKind: "consumption",
              effectKey: seedSlug("ieff", `${ti}-${oIdx}`),
              createdAt,
            });
          }
        }
      }
    }

    await insertInChunks(quoteRows, config.batchSize, (x) => prisma.priceQuote.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(idempRows, config.batchSize, (x) => prisma.idempotencyRecord.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(orderRows, config.batchSize, (x) => prisma.cafeOrder.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(orderItemRows, config.batchSize, (x) => prisma.orderItem.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(orderItemModRows, config.batchSize, (x) => prisma.orderItemModifier.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(kdsRows, config.batchSize, (x) => prisma.kitchenTicket.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(kdsLineRows, config.batchSize, (x) => prisma.kitchenTicketLine.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(billRows, config.batchSize, (x) => prisma.bill.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(billAllocRows, config.batchSize, (x) => prisma.billLineAllocation.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(intentRows, config.batchSize, (x) => prisma.paymentIntent.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(attemptRows, config.batchSize, (x) => prisma.paymentAttempt.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(paymentRows, config.batchSize, (x) => prisma.payment.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(payAllocRows, config.batchSize, (x) => prisma.paymentAllocation.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(payEventRows, config.batchSize, (x) => prisma.paymentEvent.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(refundRows, config.batchSize, (x) => prisma.refund.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(refundAllocRows, config.batchSize, (x) => prisma.refundAllocation.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(receiptRows, config.batchSize, (x) => prisma.receipt.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(printJobRows, config.batchSize, (x) => prisma.printJob.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(cashMovRows, config.batchSize, (x) => prisma.cashMovement.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(invEffectRows, config.batchSize, (x) => prisma.inventoryEffect.createMany({ data: x, skipDuplicates: true }));
    await insertInChunks(stockMoveRows, config.batchSize, (x) => prisma.stockMovement.createMany({ data: x, skipDuplicates: true }));

    // 4. Reconciliation, Expenses, Sync, PaymentJobs, Audit Rules/Alerts/Seals/Logs
    const expCatRows = EXPENSE_CATEGORIES_DATA.slice(0, t.isDemo ? 12 : 4).map((name, idx) => ({
      categoryId: deterministicUuid("expcat", `${t.tenantId}-${idx}`),
      tenantId: t.tenantId,
      name,
      description: `${name} operating expenses`,
    }));
    await prisma.expenseCategory.createMany({ data: expCatRows, skipDuplicates: true });
    const actualExpCats = await prisma.expenseCategory.findMany({
      where: { tenantId: t.tenantId },
      select: { categoryId: true, name: true },
    });

    const expRows: any[] = [];
    const targetExp = t.isDemo ? config.demoTenantExpenses : expensesPerTenant;
    for (let e = 0; e < targetExp; e++) {
      const cat = actualExpCats[e % actualExpCats.length]!;
      const dt = generateHistoricalDate(rng, now, config.historyMonths);
      expRows.push({
        expenseId: deterministicUuid("exp", `${t.tenantId}-${e}`),
        slug: seedSlug("exp", `${ti}-${e}`),
        tenantId: t.tenantId,
        outletId: t.outlets[e % t.outlets.length]!.outletId,
        categoryId: cat.categoryId,
        description: `${cat.name} monthly settlement #${e + 1}`,
        amountPaisa: BigInt(rng.int(1500, 45000) * 100),
        expenseDate: dt,
        status: e % 4 === 0 ? "approved" : "paid",
        createdById: actorId,
        approvedById: actorId,
        approvedAt: dt,
        paidAt: e % 4 === 0 ? null : dt,
      });
    }
    await insertInChunks(expRows, config.batchSize, (x) => prisma.expense.createMany({ data: x, skipDuplicates: true }));

    // Reconciliation Runs & Items, Payment Jobs, Sync Tables
    const recRunId = deterministicUuid("recrun", t.tenantId);
    await prisma.reconciliationRun.createMany({
      data: (ti < 5 ? [0, 1] : [0]).map((rIdx) => ({
        runId: rIdx === 0 ? recRunId : deterministicUuid("recrun-extra", `${t.tenantId}-${rIdx}`),
        tenantId: t.tenantId,
        outletId: t.outlets[0]!.outletId,
        provider: "fonepay",
        businessDate: `2026-12-0${8 - rIdx}`,
        status: "completed",
        grossPaisa: 25000n,
        refundPaisa: 0n,
        netPaisa: 25000n,
        discrepancyCount: 1,
        createdById: actorId,
        completedAt: now,
      })),
      skipDuplicates: true,
    });
    await prisma.reconciliationItem.createMany({
      data: [0, 1].map((idx) => ({
        itemId: deterministicUuid("recitem", `${recRunId}-${idx}`),
        tenantId: t.tenantId,
        runId: recRunId,
        mismatchType: idx === 0 ? "matched" : "amount_mismatch",
        expectedPaisa: 25000n,
        observedPaisa: idx === 0 ? 25000n : 24000n,
      })),
      skipDuplicates: true,
    });

    const devList = catalog.devicesByOutlet.get(t.outlets[0]!.outletId) ?? [];
    const devId = devList[0];
    if (devId) {
      await prisma.deviceOfflineLease.createMany({
        data: [0, 1].map((idx) => ({
          leaseId: deterministicUuid("lease", `${t.tenantId}-${idx}`),
          tenantId: t.tenantId,
          outletId: t.outlets[0]!.outletId,
          deviceId: devId,
          actorUserId: actorId,
          catalogVersion: "v1",
          signature: seedSlug("sig", `${ti}-${idx}`),
          expiresAt: new Date(now.getTime() + 7 * 86_400_000),
        })),
        skipDuplicates: true,
      });
      await prisma.deviceSyncState.createMany({
        data: devList.map((dId) => ({
          stateId: deterministicUuid("dss", `${t.tenantId}-${dId}`),
          tenantId: t.tenantId,
          outletId: t.outlets[0]!.outletId,
          deviceId: dId,
        })),
        skipDuplicates: true,
      });
      await prisma.syncReceipt.createMany({
        data: [0, 1, 2, 3, 4].map((idx) => ({
          receiptId: deterministicUuid("syncrep", `${t.tenantId}-${idx}`),
          tenantId: t.tenantId,
          outletId: t.outlets[0]!.outletId,
          deviceId: devId,
          eventId: deterministicUuid("syncevt", `${t.tenantId}-${idx}`),
          clientOrderUuid: deterministicUuid("synccu", `${t.tenantId}-${idx}`),
          eventType: "offline_order_checkout",
          payloadDigest: seedSlug("spd", `${ti}-${idx}`),
          outcome: "applied",
        })),
        skipDuplicates: true,
      });
      await prisma.syncChange.createMany({
        data: [0, 1, 2, 3, 4].map((idx) => ({
          changeId: deterministicUuid("syncchg", `${t.tenantId}-${idx}`),
          tenantId: t.tenantId,
          outletId: t.outlets[0]!.outletId,
          entityType: "menu_item",
          entityId: items[0]!.itemId,
          operation: "upsert",
          payload: { name: items[0]!.nameEn },
        })),
        skipDuplicates: true,
      });
      await prisma.syncConflict.createMany({
        data: [0, 1].map((idx) => ({
          conflictId: deterministicUuid("syncconf", `${t.tenantId}-${idx}`),
          tenantId: t.tenantId,
          outletId: t.outlets[0]!.outletId,
          deviceId: devId,
          eventId: deterministicUuid("syncconfevt", `${t.tenantId}-${idx}`),
          clientOrderUuid: deterministicUuid("syncconfcu", `${t.tenantId}-${idx}`),
          conflictType: "price_mismatch",
          status: "open",
          reason: "Offline catalog price drift",
        })),
        skipDuplicates: true,
      });
    }

    if (intentRows[0]) {
      await prisma.paymentJob.createMany({
        data: [0, 1].map((idx) => ({
          jobId: deterministicUuid("pjob", `${t.tenantId}-${idx}`),
          tenantId: t.tenantId,
          intentId: intentRows[0].intentId,
          jobType: "verify_intent",
          status: "completed",
        })),
        skipDuplicates: true,
      });
    }

    // Audit Rules, Audit Logs (100,000+ in full profile), Audit Alerts, Audit Seals
    const firstRuleId = deterministicUuid("arule", `${t.tenantId}-0`);
    await prisma.auditRule.createMany({
      data: [0, 1].map((idx) => ({
        ruleId: deterministicUuid("arule", `${t.tenantId}-${idx}`),
        slug: seedSlug("arule", `${ti}-${idx}`),
        tenantId: t.tenantId,
        ruleType: idx === 0 ? `VOID_ALERT_${ti}` : `DISCOUNT_ALERT_${ti}`,
        threshold: { count: 5 },
      })),
      skipDuplicates: true,
    });

    const targetAudits = t.isDemo ? config.demoTenantAuditLogs : auditsPerTenant;
    const auditActions = ["ORDER_CREATED", "PAYMENT_SETTLED", "SHIFT_OPENED", "MENU_UPDATED", "STOCK_CONSUMED"];
    const auditBatch: any[] = [];
    let prevHash = "GENESIS";

    for (let a = 0; a < targetAudits; a++) {
      const action = auditActions[a % auditActions.length]!;
      const createdAt = generateHistoricalDate(rng, now, config.historyMonths);
      const hash = createHash("sha256").update(`${prevHash}:${t.tenantId}:${a}`).digest("hex");
      auditBatch.push({
        slug: seedSlug("aud", `${ti}-${globalAuditSeq++}`),
        tenantId: t.tenantId,
        outletId: t.outlets[a % t.outlets.length]!.outletId,
        userId: actorId,
        role: "owner",
        action,
        entity: action.split("_")[0]!.toLowerCase(),
        severity: a % 20 === 0 ? "notice" : "info",
        hash,
        prevHash,
        createdAt,
      });
      prevHash = hash;

      if (auditBatch.length >= config.batchSize) {
        await prisma.auditLog.createMany({ data: auditBatch, skipDuplicates: true });
        auditBatch.length = 0;
      }
    }
    if (auditBatch.length > 0) {
      await prisma.auditLog.createMany({ data: auditBatch, skipDuplicates: true });
    }

    const latestAudit = await prisma.auditLog.findFirst({
      where: { tenantId: t.tenantId },
      orderBy: { auditId: "desc" },
      select: { auditId: true },
    });
    if (latestAudit) {
      const fromId = latestAudit.auditId > BigInt(targetAudits) ? latestAudit.auditId - BigInt(targetAudits) + 1n : 1n;
      await prisma.auditSeal.createMany({
        data: [0, 1].map((idx) => ({
          tenantId: t.tenantId,
          fromEventId: fromId,
          toEventId: latestAudit.auditId,
          rootHash: prevHash,
        })),
        skipDuplicates: true,
      });
      await prisma.auditAlert.createMany({
        data: [0, 1].map((idx) => ({
          alertId: deterministicUuid("aalert", `${t.tenantId}-${idx}`),
          slug: seedSlug("aalert", `${ti}-${idx}`),
          tenantId: t.tenantId,
          ruleId: firstRuleId,
          auditId: latestAudit.auditId,
          note: "Synthetic operational audit alert",
        })),
        skipDuplicates: true,
      });
    }
  }
}
