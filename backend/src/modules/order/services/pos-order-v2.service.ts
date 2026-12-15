import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import {
  postOrderInventoryConsumptionInTx,
  postPreparedVoidWasteInTx,
} from "@/modules/inventory/index.js";
import { formatPaisaString, parsePaisaString } from "@/modules/pricing/domain/money.js";
import * as pricingService from "@/modules/pricing/services/pricing.service.js";
import { generateSlug } from "@/utils/slug.js";
import type { Prisma } from "../../../../generated/prisma/client.js";
import {
  checkIdempotency,
  hashCanonicalRequest,
  storeIdempotencyRecord,
} from "../domain/idempotency.js";
import { allocateNextOrderNumber } from "../domain/order-number.js";
import {
  assertOrderEditable,
  assertValidLifecycleTransition,
  type OrderLifecycle,
} from "../domain/order-state-machine.js";

function normalizeOrderType(
  raw: "dine_in" | "takeaway" | "delivery" | "DINE_IN" | "TAKEAWAY" | "DELIVERY",
): "dine_in" | "takeaway" | "delivery" {
  const lower = raw.toLowerCase();
  if (lower === "takeaway") return "takeaway";
  if (lower === "delivery") return "delivery";
  return "dine_in";
}

function serializeOrder(
  order: {
    orderId: string;
    slug: string;
    tenantId: string;
    outletId: string;
    tableId: string | null;
    createdById: string;
    clientUuid: string | null;
    orderNumber: string;
    orderType: string;
    status: string;
    lifecycleStatus: string;
    fulfillmentStatus: string;
    paymentStatus: string;
    quoteId: string | null;
    subtotalPaisa: bigint;
    discountPaisa: bigint;
    discountPercent: number;
    serviceChargePaisa: bigint;
    taxableBasePaisa: bigint;
    vatPaisa: bigint;
    roundingPaisa: bigint;
    totalPaisa: bigint;
    taxMode: string;
    vatBp: number;
    serviceChargeBp: number;
    pricingSnapshot: unknown;
    paymentMethod: string | null;
    paidAt: Date | null;
    refundReason: string | null;
    cancelledReason: string | null;
    version: bigint;
    createdAt: Date;
    updatedAt: Date;
    table?: { tableId: string; slug: string; name: string } | null;
    createdBy?: { userId: string; slug: string; name: string } | null;
    orderItems?: Array<{
      orderItemId: string;
      menuItemId: string | null;
      variantId: string | null;
      itemNameSnapshot: string;
      variantNameSnapshot: string | null;
      taxCategorySnapshot: string;
      quantity: number;
      unitPricePaisa: bigint;
      modifiersUnitPaisa: bigint;
      lineSubtotalPaisa: bigint;
      lineDiscountPaisa: bigint;
      lineServiceChargePaisa: bigint;
      lineVatPaisa: bigint;
      lineTotalPaisa: bigint;
      catalogVersionSnapshot: bigint | null;
      modifiers: Array<{
        orderItemModifierId: string;
        modifierId: string | null;
        titleSnapshot: string;
        priceDeltaPaisa: bigint;
        quantity: number;
      }>;
    }>;
  },
) {
  return {
    orderId: order.orderId,
    slug: order.slug,
    tenantId: order.tenantId,
    outletId: order.outletId,
    tableId: order.tableId,
    table: order.table ?? null,
    createdById: order.createdById,
    createdBy: order.createdBy ?? null,
    clientUuid: order.clientUuid,
    orderNumber: order.orderNumber,
    orderType: order.orderType,
    status: order.status,
    lifecycleStatus: order.lifecycleStatus,
    fulfillmentStatus: order.fulfillmentStatus,
    paymentStatus: order.paymentStatus,
    quoteId: order.quoteId,
    subtotalPaisa: formatPaisaString(order.subtotalPaisa),
    discountPaisa: formatPaisaString(order.discountPaisa),
    discountPercent: order.discountPercent,
    serviceChargePaisa: formatPaisaString(order.serviceChargePaisa),
    taxableBasePaisa: formatPaisaString(order.taxableBasePaisa),
    vatPaisa: formatPaisaString(order.vatPaisa),
    roundingPaisa: order.roundingPaisa.toString(),
    totalPaisa: formatPaisaString(order.totalPaisa),
    // Legacy read-compatibility mirrors (derived from BIGINT paisa / 100n)
    totalNpr: Number(order.totalPaisa / 100n),
    taxMode: order.taxMode,
    vatBp: order.vatBp,
    serviceChargeBp: order.serviceChargeBp,
    pricingSnapshot: order.pricingSnapshot,
    paymentMethod: order.paymentMethod,
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
    refundReason: order.refundReason,
    cancelledReason: order.cancelledReason,
    version: order.version.toString(),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    items: (order.orderItems ?? []).map((item) => ({
      orderItemId: item.orderItemId,
      menuItemId: item.menuItemId,
      variantId: item.variantId,
      itemNameSnapshot: item.itemNameSnapshot,
      variantNameSnapshot: item.variantNameSnapshot,
      taxCategorySnapshot: item.taxCategorySnapshot,
      quantity: item.quantity,
      unitPricePaisa: formatPaisaString(item.unitPricePaisa),
      modifiersUnitPaisa: formatPaisaString(item.modifiersUnitPaisa),
      lineSubtotalPaisa: formatPaisaString(item.lineSubtotalPaisa),
      lineDiscountPaisa: formatPaisaString(item.lineDiscountPaisa),
      lineServiceChargePaisa: formatPaisaString(item.lineServiceChargePaisa),
      lineVatPaisa: formatPaisaString(item.lineVatPaisa),
      lineTotalPaisa: formatPaisaString(item.lineTotalPaisa),
      catalogVersionSnapshot: item.catalogVersionSnapshot?.toString() ?? null,
      modifiers: item.modifiers.map((m) => ({
        orderItemModifierId: m.orderItemModifierId,
        modifierId: m.modifierId,
        titleSnapshot: m.titleSnapshot,
        priceDeltaPaisa: formatPaisaString(m.priceDeltaPaisa),
        quantity: m.quantity,
      })),
    })),
  };
}

const ORDER_INCLUDE = {
  table: { select: { tableId: true, slug: true, name: true } },
  createdBy: { select: { userId: true, slug: true, name: true } },
  orderItems: {
    orderBy: { createdAt: "asc" as const },
    include: { modifiers: true },
  },
};

async function resolveOutletInTx(
  tx: Prisma.TransactionClient,
  auth: AuthContext,
  outletId?: string,
  outletSlug?: string,
) {
  let requestedOutletId: string | null = outletId ?? null;
  if (!requestedOutletId && outletSlug) {
    const found = await tx.outlet.findFirst({
      where: { tenantId: auth.tenantId, slug: outletSlug },
      select: { outletId: true },
    });
    if (!found) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    requestedOutletId = found.outletId;
  }

  const scopedOutletId = resolveScopedOutletId(auth, requestedOutletId);
  if (scopedOutletId) {
    const outlet = await tx.outlet.findFirst({
      where: { tenantId: auth.tenantId, outletId: scopedOutletId },
    });
    if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    return outlet;
  }

  const first = await tx.outlet.findFirst({
    where: { tenantId: auth.tenantId },
    orderBy: { createdAt: "asc" },
  });
  if (!first) {
    throw new AppError("No outlets configured for café", 400, "OUTLET_NOT_CONFIGURED");
  }
  return first;
}

async function assertShiftPolicyInTx(
  tx: Prisma.TransactionClient,
  auth: AuthContext,
  outletId: string,
): Promise<void> {
  // Cashiers and waiters MUST have an open shift to perform financial/order mutations.
  // Owner/admin/manager/branch_manager may operate in management mode or with an open shift.
  if (auth.canonicalRole === "cashier" || auth.canonicalRole === "waiter") {
    const openShift = await tx.shift.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId,
        userId: auth.userId,
        closedAt: null,
      },
      select: { shiftId: true },
    });
    if (!openShift) {
      throw new AppError(
        "An open shift is required for POS order operations",
        403,
        "SHIFT_REQUIRED",
      );
    }
  }
}

async function validateQuoteInTx(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    outletId: string;
    quoteId: string;
    catalogVersionHash: string;
    newTotalPaisa: bigint;
    newPricingSerialized: unknown;
  },
) {
  const quote = await tx.priceQuote.findFirst({
    where: {
      tenantId: params.tenantId,
      outletId: params.outletId,
      quoteId: params.quoteId,
    },
  });
  if (!quote) {
    throw new AppError("Price quote not found", 404, "QUOTE_NOT_FOUND");
  }
  if (quote.expiresAt <= new Date()) {
    throw new AppError(
      "Price quote has expired; please refresh quote",
      409,
      "QUOTE_EXPIRED",
    );
  }
  if (
    quote.totalPaisa !== params.newTotalPaisa ||
    quote.catalogVersionHash !== params.catalogVersionHash
  ) {
    throw new AppError(
      "Menu pricing changed since quote; please reconfirm updated total",
      409,
      "PRICE_MISMATCH",
      [{ field: "expectedQuoteId", message: "Updated pricing available" }],
    );
  }
  await tx.priceQuote.update({
    where: { quoteId: quote.quoteId },
    data: { consumedAt: new Date() },
  });
}

export async function createOrderV2(
  auth: AuthContext,
  body: {
    outletId?: string;
    outletSlug?: string;
    clientUuid?: string;
    tableId?: string | null;
    tableSlug?: string;
    orderType: "dine_in" | "takeaway" | "delivery" | "DINE_IN" | "TAKEAWAY" | "DELIVERY";
    mode: "draft" | "held" | "confirmed";
    items: Array<{
      itemId: string;
      variantId?: string | null;
      quantity: number;
      expectedCatalogVersion?: string;
      modifiers?: Array<{ modifierId: string; quantity?: number }>;
    }>;
    expectedQuoteId?: string;
    discountPercent: number;
    discountPaisa?: string;
    managerPin?: string;
    reason?: string;
  },
  idempotencyKeyHeader?: string,
) {
  const idempotencyKey = idempotencyKeyHeader?.trim() || body.clientUuid || null;
  const requestHash = hashCanonicalRequest(body);

  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveOutletInTx(tx, auth, body.outletId, body.outletSlug);

    if (idempotencyKey) {
      const hit = await checkIdempotency(tx, {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        actorId: auth.userId,
        operation: "order.create",
        idempotencyKey,
        requestHash,
      });
      if (hit.hit) {
        return { status: hit.status, data: hit.body, replayed: true };
      }
    }

    await assertShiftPolicyInTx(tx, auth, outlet.outletId);

    const { pricing, catalogVersionHash, approvedById } =
      await pricingService.resolveAndCalculatePricingInTx(tx, auth, outlet.outletId, {
        outletId: outlet.outletId,
        items: body.items,
        discountPercent: body.discountPercent,
        ...(body.discountPaisa !== undefined
          ? { discountPaisa: body.discountPaisa }
          : {}),
        ...(body.managerPin !== undefined ? { managerPin: body.managerPin } : {}),
      });

    const serializedPricing = pricingService.serializePricingOutput(pricing);

    if (body.expectedQuoteId) {
      await validateQuoteInTx(tx, {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        quoteId: body.expectedQuoteId,
        catalogVersionHash,
        newTotalPaisa: pricing.totalPaisa,
        newPricingSerialized: serializedPricing,
      });
    }

    let resolvedTableId: string | null = null;
    if (body.tableId || body.tableSlug) {
      const table = await tx.cafeTable.findFirst({
        where: {
          tenantId: auth.tenantId,
          outletId: outlet.outletId,
          ...(body.tableId
            ? { tableId: body.tableId }
            : body.tableSlug
              ? { slug: body.tableSlug }
              : {}),
        },
      });
      if (!table) {
        throw new AppError("Table not found in this outlet", 404, "TABLE_NOT_FOUND");
      }
      if (table.status === "occupied" && body.mode === "confirmed") {
        // Check if there is already an active confirmed order on this table
        const existingActive = await tx.cafeOrder.findFirst({
          where: {
            tenantId: auth.tenantId,
            outletId: outlet.outletId,
            tableId: table.tableId,
            lifecycleStatus: { in: ["confirmed"] },
          },
          select: { orderId: true },
        });
        if (existingActive) {
          throw new AppError(
            "Table is already occupied by an active order",
            409,
            "TABLE_OCCUPIED",
          );
        }
      }
      resolvedTableId = table.tableId;
    }

    const { orderNumber } = await allocateNextOrderNumber(
      tx,
      auth.tenantId,
      outlet.outletId,
    );

    const legacyJsonItems = pricing.lines.map((l) => ({
      menuItemId: l.menuItemId,
      variantId: l.variantId,
      name: l.variantNameSnapshot
        ? `${l.itemNameSnapshot} (${l.variantNameSnapshot})`
        : l.itemNameSnapshot,
      qty: l.quantity,
      unitPricePaisa: formatPaisaString(l.unitPricePaisa),
      lineTotalPaisa: formatPaisaString(l.lineTotalPaisa),
      priceNpr: Number((l.unitPricePaisa + l.modifiersUnitPaisa) / 100n),
      modifiers: l.modifiers.map((m) => m.titleSnapshot),
    }));

    const created = await tx.cafeOrder.create({
      data: {
        slug: generateSlug("ord", orderNumber),
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        tableId: resolvedTableId,
        createdById: auth.userId,
        clientUuid: body.clientUuid ?? null,
        orderNumber,
        orderType: normalizeOrderType(body.orderType),
        status: "open",
        lifecycleStatus: body.mode,
        fulfillmentStatus: "queued",
        paymentStatus: "unpaid",
        quoteId: body.expectedQuoteId ?? null,
        items: legacyJsonItems,
        subtotalNpr: Number(pricing.subtotalPaisa / 100n),
        discountNpr: Number(pricing.discountPaisa / 100n),
        discountPercent: body.discountPercent,
        vatNpr: Number(pricing.vatPaisa / 100n),
        totalNpr: Number(pricing.totalPaisa / 100n),
        subtotalPaisa: pricing.subtotalPaisa,
        discountPaisa: pricing.discountPaisa,
        serviceChargePaisa: pricing.serviceChargePaisa,
        taxableBasePaisa: pricing.taxableBasePaisa,
        vatPaisa: pricing.vatPaisa,
        roundingPaisa: pricing.roundingPaisa,
        totalPaisa: pricing.totalPaisa,
        taxMode: pricing.taxMode,
        vatBp: pricing.vatBp,
        serviceChargeBp: pricing.serviceChargeBp,
        pricingSnapshot: serializedPricing,
        approvedById,
        version: 1n,
      },
    });

    for (const line of pricing.lines) {
      const createdItem = await tx.orderItem.create({
        data: {
          tenantId: auth.tenantId,
          orderId: created.orderId,
          menuItemId: line.menuItemId,
          variantId: line.variantId,
          itemNameSnapshot: line.itemNameSnapshot,
          variantNameSnapshot: line.variantNameSnapshot,
          taxCategorySnapshot: line.taxCategory,
          quantity: line.quantity,
          unitPricePaisa: line.unitPricePaisa,
          modifiersUnitPaisa: line.modifiersUnitPaisa,
          lineSubtotalPaisa: line.lineSubtotalPaisa,
          lineDiscountPaisa: line.lineDiscountPaisa,
          lineServiceChargePaisa: line.lineServiceChargePaisa,
          lineVatPaisa: line.lineVatPaisa,
          lineTotalPaisa: line.lineTotalPaisa,
          catalogVersionSnapshot: line.catalogVersion,
        },
      });
      if (line.modifiers.length > 0) {
        await tx.orderItemModifier.createMany({
          data: line.modifiers.map((m) => ({
            tenantId: auth.tenantId,
            orderItemId: createdItem.orderItemId,
            modifierId: m.modifierId,
            titleSnapshot: m.titleSnapshot,
            priceDeltaPaisa: m.priceDeltaPaisa,
            quantity: m.quantity,
          })),
        });
      }
    }

    if (resolvedTableId && body.mode === "confirmed") {
      await tx.cafeTable.update({
        where: { tableId: resolvedTableId },
        data: { status: "occupied" },
      });
    }

    if (body.mode === "confirmed") {
      await postOrderInventoryConsumptionInTx(tx, {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        orderId: created.orderId,
        orderRevision: created.version,
        actorId: auth.userId,
        allowNegativeStock: true,
      });
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        role: auth.role,
        ...(approvedById ? { approvedBy: approvedById } : {}),
        action: "order.created",
        entity: "CafeOrder",
        entityId: created.orderId,
        entitySlug: created.slug,
        after: {
          orderNumber: created.orderNumber,
          lifecycleStatus: created.lifecycleStatus,
          totalPaisa: formatPaisaString(created.totalPaisa),
        },
        ...(body.reason !== undefined ? { reason: body.reason } : {}),
        severity: "info",
      },
      tx,
    );

    const full = await tx.cafeOrder.findUniqueOrThrow({
      where: { orderId: created.orderId },
      include: ORDER_INCLUDE,
    });
    const responseData = serializeOrder(full);

    if (idempotencyKey) {
      await storeIdempotencyRecord(tx, {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        actorId: auth.userId,
        operation: "order.create",
        idempotencyKey,
        requestHash,
        responseStatus: 201,
        responseBody: responseData as unknown as Prisma.InputJsonValue,
        resourceId: created.orderId,
      });
    }

    return { status: 201, data: responseData, replayed: false };
  });
}

export async function listOrdersV2(
  auth: AuthContext,
  query: {
    outletId?: string;
    outletSlug?: string;
    lifecycleStatus?: OrderLifecycle;
    page: number;
    limit: number;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveOutletInTx(
      tx,
      auth,
      query.outletId,
      query.outletSlug,
    );
    const where: Prisma.CafeOrderWhereInput = {
      tenantId: auth.tenantId,
      outletId: outlet.outletId,
      ...(auth.canonicalRole === "cashier" ? { createdById: auth.userId } : {}),
      ...(query.lifecycleStatus ? { lifecycleStatus: query.lifecycleStatus } : {}),
    };
    const skip = (query.page - 1) * query.limit;
    const [orders, total] = await Promise.all([
      tx.cafeOrder.findMany({
        where,
        include: ORDER_INCLUDE,
        orderBy: { createdAt: "desc" },
        skip,
        take: query.limit,
      }),
      tx.cafeOrder.count({ where }),
    ]);
    return {
      items: orders.map(serializeOrder),
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / query.limit)),
      },
    };
  });
}

async function findOrderByIdOrSlug(
  tx: Prisma.TransactionClient,
  tenantId: string,
  idOrSlug: string,
) {
  const isUuid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      idOrSlug,
    );
  return tx.cafeOrder.findFirst({
    where: {
      tenantId,
      ...(isUuid ? { orderId: idOrSlug } : { slug: idOrSlug }),
    },
    include: ORDER_INCLUDE,
  });
}

export async function getOrderDetailV2(auth: AuthContext, idOrSlug: string) {
  return withTenantTx(auth, async (tx) => {
    const order = await findOrderByIdOrSlug(tx, auth.tenantId, idOrSlug);
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);
    return serializeOrder(order);
  });
}

export async function updateOrderV2(
  auth: AuthContext,
  orderId: string,
  body: {
    expectedVersion: string;
    tableId?: string | null;
    orderType?: "dine_in" | "takeaway" | "delivery" | "DINE_IN" | "TAKEAWAY" | "DELIVERY";
    items: Array<{
      itemId: string;
      variantId?: string | null;
      quantity: number;
      expectedCatalogVersion?: string;
      modifiers?: Array<{ modifierId: string; quantity?: number }>;
    }>;
    discountPercent: number;
    discountPaisa?: string;
    managerPin?: string;
    reason?: string;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await findOrderByIdOrSlug(tx, auth.tenantId, orderId);
    if (!existing) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, existing.outletId);

    if (existing.version.toString() !== body.expectedVersion) {
      throw new AppError(
        "Order was modified concurrently; please refresh",
        409,
        "VERSION_CONFLICT",
      );
    }

    assertOrderEditable(
      existing.lifecycleStatus as OrderLifecycle,
      existing.paymentStatus as "unpaid" | "paid" | "refunded",
    );

    const { pricing, approvedById } =
      await pricingService.resolveAndCalculatePricingInTx(
        tx,
        auth,
        existing.outletId,
        {
          outletId: existing.outletId,
          items: body.items,
          discountPercent: body.discountPercent,
          ...(body.discountPaisa !== undefined
            ? { discountPaisa: body.discountPaisa }
            : {}),
          ...(body.managerPin !== undefined ? { managerPin: body.managerPin } : {}),
        },
      );

    const serializedPricing = pricingService.serializePricingOutput(pricing);

    await tx.orderItem.deleteMany({
      where: { tenantId: auth.tenantId, orderId: existing.orderId },
    });

    for (const line of pricing.lines) {
      const createdItem = await tx.orderItem.create({
        data: {
          tenantId: auth.tenantId,
          orderId: existing.orderId,
          menuItemId: line.menuItemId,
          variantId: line.variantId,
          itemNameSnapshot: line.itemNameSnapshot,
          variantNameSnapshot: line.variantNameSnapshot,
          taxCategorySnapshot: line.taxCategory,
          quantity: line.quantity,
          unitPricePaisa: line.unitPricePaisa,
          modifiersUnitPaisa: line.modifiersUnitPaisa,
          lineSubtotalPaisa: line.lineSubtotalPaisa,
          lineDiscountPaisa: line.lineDiscountPaisa,
          lineServiceChargePaisa: line.lineServiceChargePaisa,
          lineVatPaisa: line.lineVatPaisa,
          lineTotalPaisa: line.lineTotalPaisa,
          catalogVersionSnapshot: line.catalogVersion,
        },
      });
      if (line.modifiers.length > 0) {
        await tx.orderItemModifier.createMany({
          data: line.modifiers.map((m) => ({
            tenantId: auth.tenantId,
            orderItemId: createdItem.orderItemId,
            modifierId: m.modifierId,
            titleSnapshot: m.titleSnapshot,
            priceDeltaPaisa: m.priceDeltaPaisa,
            quantity: m.quantity,
          })),
        });
      }
    }

    const updated = await tx.cafeOrder.updateMany({
      where: {
        orderId: existing.orderId,
        tenantId: auth.tenantId,
        version: existing.version,
      },
      data: {
        ...(body.tableId !== undefined ? { tableId: body.tableId } : {}),
        ...(body.orderType ? { orderType: normalizeOrderType(body.orderType) } : {}),
        discountPercent: body.discountPercent,
        subtotalNpr: Number(pricing.subtotalPaisa / 100n),
        discountNpr: Number(pricing.discountPaisa / 100n),
        vatNpr: Number(pricing.vatPaisa / 100n),
        totalNpr: Number(pricing.totalPaisa / 100n),
        subtotalPaisa: pricing.subtotalPaisa,
        discountPaisa: pricing.discountPaisa,
        serviceChargePaisa: pricing.serviceChargePaisa,
        taxableBasePaisa: pricing.taxableBasePaisa,
        vatPaisa: pricing.vatPaisa,
        roundingPaisa: pricing.roundingPaisa,
        totalPaisa: pricing.totalPaisa,
        pricingSnapshot: serializedPricing,
        approvedById: approvedById ?? existing.approvedById,
        version: { increment: 1n },
      },
    });
    if (updated.count === 0) {
      throw new AppError("Concurrent order update detected", 409, "VERSION_CONFLICT");
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: existing.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "order.updated",
        entity: "CafeOrder",
        entityId: existing.orderId,
        entitySlug: existing.slug,
        before: { totalPaisa: formatPaisaString(existing.totalPaisa) },
        after: { totalPaisa: formatPaisaString(pricing.totalPaisa) },
        ...(body.reason !== undefined ? { reason: body.reason } : {}),
        severity: "info",
      },
      tx,
    );

    const full = await tx.cafeOrder.findUniqueOrThrow({
      where: { orderId: existing.orderId },
      include: ORDER_INCLUDE,
    });
    return serializeOrder(full);
  });
}

async function releaseTableIfUnused(
  tx: Prisma.TransactionClient,
  tenantId: string,
  outletId: string,
  tableId: string | null,
  excludeOrderId: string,
) {
  if (!tableId) return;
  const remaining = await tx.cafeOrder.count({
    where: {
      tenantId,
      outletId,
      tableId,
      orderId: { not: excludeOrderId },
      lifecycleStatus: { in: ["confirmed"] },
    },
  });
  if (remaining === 0) {
    await tx.cafeTable.update({
      where: { tableId },
      data: { status: "available" },
    });
  }
}

export async function transitionOrderLifecycleV2(
  auth: AuthContext,
  idOrSlug: string,
  target: "held" | "draft" | "confirmed" | "cancelled" | "voided",
  body: {
    expectedVersion?: string;
    expectedQuoteId?: string;
    reason?: string;
    managerPin?: string;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await findOrderByIdOrSlug(tx, auth.tenantId, idOrSlug);
    if (!existing) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, existing.outletId);

    if (body.expectedVersion && existing.version.toString() !== body.expectedVersion) {
      throw new AppError("Order version conflict", 409, "VERSION_CONFLICT");
    }

    if (existing.paymentStatus !== "unpaid") {
      throw new AppError(
        "Paid or refunded orders cannot be transitioned here",
        409,
        "ORDER_ALREADY_FINALIZED",
      );
    }

    assertValidLifecycleTransition(
      existing.lifecycleStatus as OrderLifecycle,
      target,
    );

    let approvedById: string | null = null;
    if (target === "voided") {
      if (auth.canonicalRole === "waiter") {
        throw new AppError("Waiters cannot void orders", 403, "FORBIDDEN_ROLE");
      }
      if (auth.canonicalRole === "cashier") {
        approvedById = await pricingService.verifyManagerPinForDiscount(
          tx,
          auth.tenantId,
          existing.outletId,
          body.managerPin,
        );
      }
    }

    if (target === "confirmed" && existing.tableId) {
      const otherActive = await tx.cafeOrder.findFirst({
        where: {
          tenantId: auth.tenantId,
          outletId: existing.outletId,
          tableId: existing.tableId,
          orderId: { not: existing.orderId },
          lifecycleStatus: "confirmed",
        },
        select: { orderId: true },
      });
      if (otherActive) {
        throw new AppError("Table is already occupied", 409, "TABLE_OCCUPIED");
      }
      await tx.cafeTable.update({
        where: { tableId: existing.tableId },
        data: { status: "occupied" },
      });
    }

    const legacyStatus =
      target === "voided" || target === "cancelled" ? "voided" : "open";

    const updated = await tx.cafeOrder.updateMany({
      where: {
        orderId: existing.orderId,
        tenantId: auth.tenantId,
        version: existing.version,
      },
      data: {
        lifecycleStatus: target,
        status: legacyStatus,
        ...(target === "cancelled"
          ? {
              cancelledReason: body.reason ?? "Cancelled by staff",
              cancelledById: auth.userId,
            }
          : {}),
        ...(target === "voided"
          ? {
              refundReason: body.reason ?? "Voided before payment",
              voidedById: auth.userId,
              approvedById: approvedById ?? existing.approvedById,
            }
          : {}),
        version: { increment: 1n },
      },
    });
    if (updated.count === 0) {
      throw new AppError("Concurrent order transition detected", 409, "VERSION_CONFLICT");
    }

    if (target === "confirmed") {
      await postOrderInventoryConsumptionInTx(tx, {
        tenantId: auth.tenantId,
        outletId: existing.outletId,
        orderId: existing.orderId,
        orderRevision: existing.version + 1n,
        actorId: auth.userId,
        allowNegativeStock: true,
      });
    } else if (target === "voided") {
      await postPreparedVoidWasteInTx(tx, {
        tenantId: auth.tenantId,
        outletId: existing.outletId,
        orderId: existing.orderId,
        actorId: auth.userId,
        reason: body.reason ?? "Voided before payment",
      });
    }

    if (target === "voided" || target === "cancelled" || target === "held") {
      await releaseTableIfUnused(
        tx,
        auth.tenantId,
        existing.outletId,
        existing.tableId,
        existing.orderId,
      );
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: existing.outletId,
        userId: auth.userId,
        role: auth.role,
        ...(approvedById ? { approvedBy: approvedById } : {}),
        action: `order.${target}`,
        entity: "CafeOrder",
        entityId: existing.orderId,
        entitySlug: existing.slug,
        before: { lifecycleStatus: existing.lifecycleStatus },
        after: { lifecycleStatus: target },
        ...(body.reason !== undefined ? { reason: body.reason } : {}),
        severity: target === "voided" || target === "cancelled" ? "warning" : "info",
      },
      tx,
    );

    const full = await tx.cafeOrder.findUniqueOrThrow({
      where: { orderId: existing.orderId },
      include: ORDER_INCLUDE,
    });
    return serializeOrder(full);
  });
}

export async function blockUnverifiedSettlement(): Promise<never> {
  throw new AppError(
    "Payment settlement is disabled until Phase 3 payment engine verification is enabled.",
    403,
    "UNVERIFIED_DIGITAL_SETTLEMENT_BLOCKED",
  );
}
