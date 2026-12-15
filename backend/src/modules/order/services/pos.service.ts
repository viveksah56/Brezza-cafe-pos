import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";
import { CASHIER_MAX_DISCOUNT_PERCENT } from "@/lib/rbac.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { verifySecret } from "@/utils/password.js";
import { generateSlug } from "@/utils/slug.js";
import type { Prisma } from "../../../../generated/prisma/client.js";

async function resolveTargetOutlet(
  tx: Prisma.TransactionClient,
  auth: AuthContext,
  outletSlug?: string,
) {
  let requestedOutletId: string | null = null;
  if (outletSlug) {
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

  const firstOutlet = await tx.outlet.findFirst({
    where: { tenantId: auth.tenantId },
    orderBy: { createdAt: "asc" },
  });
  if (!firstOutlet) {
    throw new AppError("No outlets configured for café", 400, "OUTLET_NOT_CONFIGURED");
  }
  return firstOutlet;
}

async function verifyManagerPinOverride(
  tx: Prisma.TransactionClient,
  tenantId: string,
  outletId: string,
  pin: string | undefined,
  actionLabel: string,
): Promise<string> {
  if (!pin) {
    throw new AppError(
      `Manager PIN approval is required to ${actionLabel}`,
      403,
      "MANAGER_PIN_REQUIRED",
    );
  }

  const approvers = await tx.user.findMany({
    where: {
      tenantId,
      deletedAt: null,
      isActive: true,
      status: "active",
      pinHash: { not: null },
      OR: [
        { role: { in: ["owner", "admin"] } },
        {
          role: { in: ["branch_manager", "manager"] },
          OR: [{ outletId }, { outletId: null }],
        },
      ],
    },
    select: { userId: true, pinHash: true },
  });

  for (const approver of approvers) {
    if (!approver.pinHash) continue;
    try {
      if (await verifySecret(approver.pinHash, pin)) {
        return approver.userId;
      }
    } catch {
      // Skip malformed legacy pinHash
    }
  }

  throw new AppError("Invalid Manager PIN for override", 403, "INVALID_MANAGER_PIN");
}

function resolveDashboardWindow(dateRange?: string): {
  rangeKey: "today" | "yesterday" | "7d" | "30d";
  gte: Date;
  lt?: Date;
} {
  // Asia/Kathmandu is UTC+05:45 (345 minutes)
  const KTM_OFFSET_MS = 345 * 60 * 1000;
  const nowKtm = new Date(Date.now() + KTM_OFFSET_MS);
  const startOfTodayKtmUtc = new Date(
    Date.UTC(
      nowKtm.getUTCFullYear(),
      nowKtm.getUTCMonth(),
      nowKtm.getUTCDate(),
      0,
      0,
      0,
      0,
    ) - KTM_OFFSET_MS,
  );

  switch (dateRange) {
    case "yesterday": {
      const yesterdayStart = new Date(
        startOfTodayKtmUtc.getTime() - 24 * 60 * 60 * 1000,
      );
      return { rangeKey: "yesterday", gte: yesterdayStart, lt: startOfTodayKtmUtc };
    }
    case "7d":
      return {
        rangeKey: "7d",
        gte: new Date(startOfTodayKtmUtc.getTime() - 6 * 24 * 60 * 60 * 1000),
      };
    case "30d":
      return {
        rangeKey: "30d",
        gte: new Date(startOfTodayKtmUtc.getTime() - 29 * 24 * 60 * 60 * 1000),
      };
    case "today":
    default:
      return { rangeKey: "today", gte: startOfTodayKtmUtc };
  }
}

export async function getRoleDashboard(
  auth: AuthContext,
  outletSlug?: string,
  dateRange?: string,
) {
  return withTenantTx(auth, async (tx) => {
    let requestedOutletId: string | null = null;
    if (outletSlug && outletSlug !== "all") {
      const o = await tx.outlet.findFirst({
        where: { tenantId: auth.tenantId, slug: outletSlug },
        select: { outletId: true },
      });
      if (!o) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
      requestedOutletId = o.outletId;
    }

    const scopedOutletId = resolveScopedOutletId(auth, requestedOutletId);
    const window = resolveDashboardWindow(dateRange);

    const orderWhere = {
      tenantId: auth.tenantId,
      ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      ...(auth.canonicalRole === "cashier" ? { createdById: auth.userId } : {}),
      createdAt: window.lt ? { gte: window.gte, lt: window.lt } : { gte: window.gte },
    };

    const [
      tenant,
      outlets,
      staffCount,
      orders,
      openAlertsCount,
      lowStockCount,
      udharoAgg,
      activeShift,
      recentAudits,
    ] = await Promise.all([
      tx.tenant.findUnique({
        where: { tenantId: auth.tenantId },
        select: {
          slug: true,
          name: true,
          planId: true,
          status: true,
          trialEndsAt: true,
          subscriptionEndsAt: true,
        },
      }),
      tx.outlet.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId && auth.canonicalRole !== "owner"
            ? { outletId: scopedOutletId }
            : {}),
        },
        select: { slug: true, name: true, address: true },
      }),
      tx.user.count({
        where: { tenantId: auth.tenantId, deletedAt: null, isActive: true },
      }),
      tx.cafeOrder.findMany({
        where: orderWhere,
        orderBy: { createdAt: "desc" },
        select: {
          slug: true,
          orderNumber: true,
          orderType: true,
          status: true,
          totalNpr: true,
          totalPaisa: true,
          paymentMethod: true,
          items: true,
          createdAt: true,
          outlet: { select: { slug: true, name: true } },
          orderItems: {
            select: {
              itemNameSnapshot: true,
              quantity: true,
              lineTotalPaisa: true,
            },
          },
        },
      }),
      auth.canonicalRole === "owner" || auth.canonicalRole === "manager"
        ? tx.auditAlert.count({
            where: { tenantId: auth.tenantId, status: "open" },
          })
        : Promise.resolve(0),
      tx.inventoryAlert.count({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
          status: "open",
        },
      }),
      tx.customerCreditAccount.aggregate({
        where: { tenantId: auth.tenantId },
        _sum: { outstandingPaisa: true },
      }),
      tx.shift.findFirst({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
          ...(auth.canonicalRole === "cashier" ? { userId: auth.userId } : {}),
          closedAt: null,
        },
        orderBy: { openedAt: "desc" },
        select: {
          slug: true,
          openingFloat: true,
          openedAt: true,
        },
      }),
      tx.auditLog.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
          ...(auth.canonicalRole === "cashier" ? { userId: auth.userId } : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 8,
        select: {
          slug: true,
          action: true,
          severity: true,
          reason: true,
          createdAt: true,
          actor: { select: { name: true, role: true } },
        },
      }),
    ]);

    const orderAmountNpr = (o: (typeof orders)[number]) =>
      o.totalPaisa > 0n ? Math.round(Number(o.totalPaisa) / 100) : o.totalNpr;

    const paidOrders = orders.filter((o) => o.status === "paid");
    const totalSalesNpr = paidOrders.reduce((sum, o) => sum + orderAmountNpr(o), 0);
    const averageBillNpr =
      paidOrders.length > 0 ? Math.round(totalSalesNpr / paidOrders.length) : 0;

    const cashSalesNpr = paidOrders
      .filter((o) => o.paymentMethod === "cash")
      .reduce((sum, o) => sum + orderAmountNpr(o), 0);
    const cashInDrawerNpr = (activeShift?.openingFloat ?? 0) + cashSalesNpr;

    const paymentSplitMap = new Map<string, number>();
    for (const o of paidOrders) {
      const m = o.paymentMethod ?? "cash";
      paymentSplitMap.set(m, (paymentSplitMap.get(m) ?? 0) + orderAmountNpr(o));
    }
    const paymentSplit = Array.from(paymentSplitMap.entries()).map(
      ([method, amountNpr]) => ({ method, amountNpr }),
    );

    const itemCountMap = new Map<string, { qty: number; revenueNpr: number }>();
    for (const o of paidOrders) {
      if (o.orderItems.length > 0) {
        for (const li of o.orderItems) {
          const itemName = li.itemNameSnapshot?.trim() || "Historical Item";
          const qty = Math.max(0, Number(li.quantity || 0));
          const revNpr = Math.round(Number(li.lineTotalPaisa || 0n) / 100);
          if (qty <= 0) continue;
          const curr = itemCountMap.get(itemName) ?? { qty: 0, revenueNpr: 0 };
          itemCountMap.set(itemName, {
            qty: curr.qty + qty,
            revenueNpr: curr.revenueNpr + revNpr,
          });
        }
      } else {
        const items = Array.isArray(o.items)
          ? (o.items as Array<{
              name?: string;
              itemNameSnapshot?: string;
              qty?: number;
              quantity?: number;
              priceNpr?: number;
              lineTotalPaisa?: string | number;
            }>)
          : [];
        for (const item of items) {
          const itemName =
            item.name?.trim() ||
            item.itemNameSnapshot?.trim() ||
            "Historical Item";
          const qty = Math.max(0, Number(item.qty ?? item.quantity ?? 0));
          if (qty <= 0) continue;
          const revNpr =
            item.lineTotalPaisa !== undefined
              ? Math.round(Number(item.lineTotalPaisa) / 100)
              : Math.round(qty * Number(item.priceNpr ?? 0));
          const curr = itemCountMap.get(itemName) ?? { qty: 0, revenueNpr: 0 };
          itemCountMap.set(itemName, {
            qty: curr.qty + qty,
            revenueNpr: curr.revenueNpr + revNpr,
          });
        }
      }
    }
    const topItems = Array.from(itemCountMap.entries())
      .map(([name, v]) => ({ name, ...v }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    const exceptionsCount = orders.filter(
      (o) => o.status === "voided" || o.status === "refunded",
    ).length;

    const recentOrders = orders.slice(0, 6).map((o) => ({
      slug: o.slug,
      orderNumber: o.orderNumber,
      outletName: o.outlet?.name ?? "Outlet",
      orderType: o.orderType,
      status: o.status,
      totalNpr: orderAmountNpr(o),
      paymentMethod: o.paymentMethod,
      createdAt: o.createdAt,
    }));

    const outstandingUdharoNpr = Math.round(
      Number(udharoAgg._sum.outstandingPaisa ?? 0n) / 100,
    );

    return {
      role: auth.canonicalRole,
      dateRange: window.rangeKey,
      tenant,
      capabilities: auth.capabilities,
      outlets,
      staffCount,
      metrics: {
        totalSalesNpr,
        ordersCount: paidOrders.length,
        openOrdersCount: orders.filter(
          (o) => o.status === "open" || o.status === "preparing",
        ).length,
        averageBillNpr,
        cashInDrawerNpr,
        exceptionsCount,
        openAlertsCount,
        lowStockCount,
        outstandingUdharoNpr,
      },
      activeShift,
      paymentSplit,
      topItems,
      recentOrders,
      recentAudits,
    };
  });
}

export async function listOrders(auth: AuthContext, outletSlug?: string) {
  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveTargetOutlet(tx, auth, outletSlug);
    return tx.cafeOrder.findMany({
      where: {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        ...(auth.canonicalRole === "cashier" ? { createdById: auth.userId } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        slug: true,
        orderNumber: true,
        orderType: true,
        status: true,
        items: true,
        subtotalNpr: true,
        discountNpr: true,
        discountPercent: true,
        vatNpr: true,
        totalNpr: true,
        paymentMethod: true,
        paidAt: true,
        refundReason: true,
        createdAt: true,
        table: { select: { slug: true, name: true } },
        createdBy: { select: { slug: true, name: true } },
      },
    });
  });
}

export async function createOrder(
  auth: AuthContext,
  body: {
    outletSlug?: string | undefined;
    tableSlug?: string | undefined;
    orderType: "dine_in" | "takeaway" | "delivery";
    items: Array<{
      name: string;
      qty: number;
      priceNpr: number;
      modifiers?: string[] | undefined;
    }>;
    discountPercent: number;
    managerPin?: string | undefined;
    reason?: string | undefined;
  },
) {
  if (env.NODE_ENV === "production") {
    throw new AppError(
      "Order creation via client-supplied pricing is disabled in production until Phase 2 catalog pricing is enabled.",
      403,
      "CLIENT_PRICING_DISABLED_IN_PRODUCTION",
    );
  }

  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveTargetOutlet(tx, auth, body.outletSlug);

    if (auth.canonicalRole === "waiter" && body.discountPercent > 0) {
      throw new AppError(
        "Waiters are not permitted to apply discounts",
        403,
        "FORBIDDEN_ROLE",
      );
    }

    let approvedBy: string | undefined;
    if (
      auth.canonicalRole === "cashier" &&
      body.discountPercent > CASHIER_MAX_DISCOUNT_PERCENT
    ) {
      approvedBy = await verifyManagerPinOverride(
        tx,
        auth.tenantId,
        outlet.outletId,
        body.managerPin,
        `apply a ${body.discountPercent}% discount (limit ${CASHIER_MAX_DISCOUNT_PERCENT}%)`,
      );
    }

    let tableId: string | null = null;
    if (body.tableSlug) {
      const table = await tx.cafeTable.findFirst({
        where: {
          tenantId: auth.tenantId,
          outletId: outlet.outletId,
          slug: body.tableSlug,
        },
      });
      if (!table) {
        throw new AppError("Table not found in this outlet", 404, "TABLE_NOT_FOUND");
      }
      tableId = table.tableId;
    }

    const subtotalNpr = body.items.reduce(
      (sum, item) => sum + item.qty * item.priceNpr,
      0,
    );
    const discountNpr = Math.round((subtotalNpr * body.discountPercent) / 100);
    const taxable = Math.max(0, subtotalNpr - discountNpr);
    const vatNpr = Math.round((taxable * outlet.vatRateBp) / 10000);
    const totalNpr = taxable + vatNpr;

    const countToday = await tx.cafeOrder.count({
      where: { tenantId: auth.tenantId },
    });
    const orderNumber = `ORD-${String(countToday + 101).padStart(4, "0")}`;

    const created = await tx.cafeOrder.create({
      data: {
        slug: generateSlug("ord", orderNumber),
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        tableId,
        createdById: auth.userId,
        orderNumber,
        orderType: body.orderType,
        status: "open",
        items: body.items,
        subtotalNpr,
        discountNpr,
        discountPercent: body.discountPercent,
        vatNpr,
        totalNpr,
      },
    });

    if (tableId) {
      await tx.cafeTable.update({
        where: { tableId },
        data: { status: "occupied" },
      });
    }

    if (approvedBy) {
      await auditService.recordAuditEvent(
        {
          tenantId: auth.tenantId,
          outletId: outlet.outletId,
          userId: auth.userId,
          role: auth.role,
          approvedBy,
          action: "order.discount_override",
          entity: "order",
          entityId: created.orderId,
          entitySlug: created.slug,
          after: {
            orderNumber,
            discountPercent: body.discountPercent,
            discountNpr,
          },
          reason: body.reason ?? "Manager PIN override for discount",
          severity: "notice",
        },
        tx,
      );
    }

    return {
      slug: created.slug,
      orderNumber: created.orderNumber,
      status: created.status,
      totalNpr: created.totalNpr,
    };
  });
}

export async function payOrder(
  auth: AuthContext,
  orderSlug: string,
  paymentMethod: "cash" | "fonepay" | "card" | "esewa" | "khalti",
) {
  if (env.NODE_ENV === "production" && paymentMethod !== "cash") {
    throw new AppError(
      "Unverified digital settlement is blocked in production until Phase 3 payment verification is enabled.",
      403,
      "UNVERIFIED_DIGITAL_SETTLEMENT_BLOCKED",
    );
  }

  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, slug: orderSlug },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    if (
      order.status === "paid" ||
      order.status === "voided" ||
      order.status === "refunded"
    ) {
      throw new AppError(
        `Order is already ${order.status}`,
        400,
        "ORDER_ALREADY_FINALIZED",
      );
    }

    const updated = await tx.cafeOrder.update({
      where: { orderId: order.orderId },
      data: {
        status: "paid",
        paymentMethod,
        paidAt: new Date(),
      },
    });

    if (order.tableId) {
      await tx.cafeTable.update({
        where: { tableId: order.tableId },
        data: { status: "available" },
      });
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "order.paid",
        entity: "order",
        entityId: order.orderId,
        entitySlug: order.slug,
        after: {
          orderNumber: order.orderNumber,
          paymentMethod,
          totalNpr: order.totalNpr,
        },
        severity: "info",
      },
      tx,
    );

    return { slug: updated.slug, status: updated.status, paymentMethod };
  });
}

export async function voidOrder(
  auth: AuthContext,
  orderSlug: string,
  body: { reason: string; managerPin?: string | undefined },
) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, slug: orderSlug },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    if (order.status === "paid" || order.status === "refunded") {
      throw new AppError(
        "Paid orders cannot be voided; a Manager or Owner must issue a refund",
        400,
        "ORDER_ALREADY_FINALIZED",
      );
    }

    let approvedBy: string | undefined;
    if (auth.canonicalRole === "cashier") {
      approvedBy = await verifyManagerPinOverride(
        tx,
        auth.tenantId,
        order.outletId,
        body.managerPin,
        "void an order before payment",
      );
    }

    const updated = await tx.cafeOrder.update({
      where: { orderId: order.orderId },
      data: { status: "voided" },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        userId: auth.userId,
        role: auth.role,
        ...(approvedBy ? { approvedBy } : {}),
        action: "order.voided",
        entity: "order",
        entityId: order.orderId,
        entitySlug: order.slug,
        after: { orderNumber: order.orderNumber, status: "voided" },
        reason: body.reason,
        severity: "warning",
      },
      tx,
    );

    return { slug: updated.slug, status: updated.status };
  });
}

export async function refundOrder(
  auth: AuthContext,
  orderSlug: string,
  reason: string,
) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, slug: orderSlug },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    if (order.status !== "paid") {
      throw new AppError(
        "Only paid orders can be refunded",
        400,
        "ORDER_NOT_PAID",
      );
    }

    const updated = await tx.cafeOrder.update({
      where: { orderId: order.orderId },
      data: {
        status: "refunded",
        refundReason: reason,
        refundedById: auth.userId,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "order.refunded",
        entity: "order",
        entityId: order.orderId,
        entitySlug: order.slug,
        after: { orderNumber: order.orderNumber, totalNpr: order.totalNpr },
        reason,
        severity: "warning",
      },
      tx,
    );

    return { slug: updated.slug, status: updated.status };
  });
}

export async function listKdsQueue(auth: AuthContext, outletSlug?: string) {
  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveTargetOutlet(tx, auth, outletSlug);
    return tx.cafeOrder.findMany({
      where: {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        status: { in: ["open", "preparing", "ready"] },
      },
      orderBy: { createdAt: "asc" },
      select: {
        slug: true,
        orderNumber: true,
        orderType: true,
        status: true,
        items: true,
        createdAt: true,
        table: { select: { name: true } },
      },
    });
  });
}

export async function updateKdsStatus(
  auth: AuthContext,
  orderSlug: string,
  status: "open" | "preparing" | "ready",
) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, slug: orderSlug },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    const updated = await tx.cafeOrder.update({
      where: { orderId: order.orderId },
      data: { status },
    });
    return { slug: updated.slug, status: updated.status };
  });
}

export async function listTables(auth: AuthContext, outletSlug?: string) {
  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveTargetOutlet(tx, auth, outletSlug);
    return tx.cafeTable.findMany({
      where: { tenantId: auth.tenantId, outletId: outlet.outletId },
      orderBy: { name: "asc" },
      select: {
        slug: true,
        name: true,
        capacity: true,
        status: true,
        orders: {
          where: { status: { in: ["open", "preparing", "ready"] } },
          select: { slug: true, orderNumber: true, totalNpr: true, status: true },
        },
      },
    });
  });
}

export async function createTable(
  auth: AuthContext,
  body: { outletSlug?: string | undefined; name: string; capacity: number },
) {
  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveTargetOutlet(tx, auth, body.outletSlug);
    return tx.cafeTable.create({
      data: {
        slug: generateSlug("tbl", body.name),
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        name: body.name,
        capacity: body.capacity,
      },
      select: { slug: true, name: true, capacity: true, status: true },
    });
  });
}

export async function getActiveShift(auth: AuthContext, outletSlug?: string) {
  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveTargetOutlet(tx, auth, outletSlug);
    return tx.shift.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        closedAt: null,
      },
      orderBy: { openedAt: "desc" },
      select: { slug: true, openingFloat: true, openedAt: true },
    });
  });
}

export async function openShift(
  auth: AuthContext,
  body: { outletSlug?: string | undefined; openingFloat: number },
) {
  return withTenantTx(auth, async (tx) => {
    const outlet = await resolveTargetOutlet(tx, auth, body.outletSlug);
    const existing = await tx.shift.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        closedAt: null,
      },
    });
    if (existing) {
      throw new AppError(
        "You already have an open shift",
        400,
        "SHIFT_ALREADY_OPEN",
      );
    }

    const shift = await tx.shift.create({
      data: {
        slug: generateSlug("shf", outlet.name),
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        openingFloat: body.openingFloat,
        openingFloatPaisa: BigInt(body.openingFloat) * 100n,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "shift.opened",
        entity: "shift",
        entityId: shift.shiftId,
        entitySlug: shift.slug,
        after: { openingFloat: shift.openingFloat },
        severity: "info",
      },
      tx,
    );

    return {
      slug: shift.slug,
      openingFloat: shift.openingFloat,
      openedAt: shift.openedAt,
    };
  });
}

export async function closeShift(auth: AuthContext, countedCash: number) {
  return withTenantTx(auth, async (tx) => {
    const shift = await tx.shift.findFirst({
      where: {
        tenantId: auth.tenantId,
        userId: auth.userId,
        closedAt: null,
      },
      orderBy: { openedAt: "desc" },
    });
    if (!shift) throw new AppError("No open shift found", 404, "SHIFT_NOT_FOUND");

    const cashOrders = await tx.cafeOrder.findMany({
      where: {
        tenantId: auth.tenantId,
        outletId: shift.outletId,
        createdById: auth.userId,
        status: "paid",
        paymentMethod: "cash",
        paidAt: { gte: shift.openedAt },
      },
      select: { totalNpr: true },
    });
    const expectedCash =
      shift.openingFloat + cashOrders.reduce((s, o) => s + o.totalNpr, 0);

    const closed = await tx.shift.update({
      where: { shiftId: shift.shiftId },
      data: {
        countedCash,
        expectedCash,
        countedCashPaisa: BigInt(countedCash) * 100n,
        expectedCashPaisa: BigInt(expectedCash) * 100n,
        closedAt: new Date(),
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: shift.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "shift.closed",
        entity: "shift",
        entityId: shift.shiftId,
        entitySlug: shift.slug,
        after: {
          expectedCash,
          countedCash,
          varianceNpr: countedCash - expectedCash,
        },
        severity: countedCash === expectedCash ? "info" : "warning",
      },
      tx,
    );

    return {
      slug: closed.slug,
      expectedCash,
      countedCash,
      varianceNpr: countedCash - expectedCash,
    };
  });
}
