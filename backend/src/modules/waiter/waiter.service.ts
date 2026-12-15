import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";

function getNepalBusinessDayRangeUtc(now = new Date()): {
  businessDate: string;
  startUtc: Date;
  endUtc: Date;
} {
  const offsetMs = 345 * 60 * 1000;
  const local = new Date(now.getTime() + offsetMs);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const day = local.getUTCDate();
  const startUtc = new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - offsetMs);
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);
  const businessDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { businessDate, startUtc, endUtc };
}

export async function getWaiterDashboard(
  auth: AuthContext,
  requestedOutletId?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const effectiveOutletId = resolveScopedOutletId(auth, requestedOutletId);
    const { businessDate, startUtc, endUtc } = getNepalBusinessDayRangeUtc();

    const outlet = effectiveOutletId
      ? await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId, outletId: effectiveOutletId },
          select: { outletId: true, name: true, slug: true },
        })
      : await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId },
          orderBy: { createdAt: "asc" },
          select: { outletId: true, name: true, slug: true },
        });

    const outletFilter = outlet ? { outletId: outlet.outletId } : {};

    const [
      tables,
      activeOrders,
      readyTickets,
      preparingTicketsCount,
      servedTicketsTodayCount,
    ] = await Promise.all([
      tx.cafeTable.findMany({
        where: { tenantId: auth.tenantId, ...outletFilter },
        orderBy: { name: "asc" },
        select: {
          tableId: true,
          slug: true,
          name: true,
          capacity: true,
          status: true,
        },
      }),
      tx.cafeOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["open", "preparing", "ready"] },
        },
        orderBy: { createdAt: "desc" },
        take: 30,
        select: {
          orderId: true,
          orderNumber: true,
          orderType: true,
          status: true,
          totalPaisa: true,
          createdAt: true,
          table: { select: { tableId: true, name: true } },
        },
      }),
      tx.kitchenTicket.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: "ready",
        },
        orderBy: { updatedAt: "asc" },
        take: 30,
        select: {
          ticketId: true,
          ticketNumber: true,
          station: true,
          createdAt: true,
          updatedAt: true,
          order: {
            select: {
              orderId: true,
              orderNumber: true,
              table: { select: { name: true } },
            },
          },
          lines: {
            select: {
              ticketLineId: true,
              itemNameSnapshot: true,
              quantity: true,
            },
          },
        },
      }),
      tx.kitchenTicket.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["queued", "preparing"] },
        },
      }),
      tx.kitchenTicket.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: "served",
          updatedAt: { gte: startUtc, lt: endUtc },
        },
      }),
    ]);

    const occupiedTables = tables.filter((t) => t.status !== "available").length;
    const availableTables = tables.length - occupiedTables;

    const alerts: Array<{
      id: string;
      severity: "warning" | "info";
      title: string;
      detail: string;
      targetRoute: string;
    }> = [];

    if (readyTickets.length > 0) {
      alerts.push({
        id: "ready-to-serve",
        severity: "warning",
        title: `${readyTickets.length} ticket(s) ready to serve`,
        detail: "Collect prepared items from the pass and mark them served.",
        targetRoute: "/waiter",
      });
    }

    return {
      businessDate,
      outlet,
      kpis: {
        totalTables: tables.length,
        occupiedTables,
        availableTables,
        activeOrders: activeOrders.length,
        preparingTickets: preparingTicketsCount,
        readyToServe: readyTickets.length,
        servedTicketsToday: servedTicketsTodayCount,
      },
      tables,
      activeOrders: activeOrders.map((o) => ({
        orderId: o.orderId,
        orderNumber: o.orderNumber,
        orderType: o.orderType,
        status: o.status,
        tableId: o.table?.tableId ?? null,
        tableName: o.table?.name ?? null,
        totalPaisa: o.totalPaisa.toString(),
        createdAt: o.createdAt.toISOString(),
      })),
      readyToServe: readyTickets.map((t) => ({
        ticketId: t.ticketId,
        ticketNumber: t.ticketNumber,
        station: t.station,
        orderId: t.order.orderId,
        orderNumber: t.order.orderNumber,
        tableName: t.order.table?.name ?? "Counter / Takeaway",
        readyAt: t.updatedAt.toISOString(),
        lines: t.lines.map((l) => ({
          ticketLineId: l.ticketLineId,
          itemName: l.itemNameSnapshot,
          quantity: l.quantity,
        })),
      })),
      alerts,
    };
  });
}

export async function markKitchenTicketServed(
  auth: AuthContext,
  ticketId: string,
) {
  return withTenantTx(auth, async (tx) => {
    const ticket = await tx.kitchenTicket.findFirst({
      where: { tenantId: auth.tenantId, ticketId },
    });
    if (!ticket) {
      throw new AppError("Kitchen ticket not found", 404, "TICKET_NOT_FOUND");
    }
    resolveScopedOutletId(auth, ticket.outletId);

    if (ticket.status !== "ready") {
      throw new AppError(
        `Only ready tickets can be marked served (current status: ${ticket.status})`,
        409,
        "INVALID_TICKET_TRANSITION",
      );
    }

    const updated = await tx.kitchenTicket.update({
      where: { ticketId: ticket.ticketId },
      data: { status: "served" },
    });

    await tx.kitchenTicketLine.updateMany({
      where: { tenantId: auth.tenantId, ticketId: ticket.ticketId },
      data: { status: "served" },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: ticket.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "waiter.ticket.served",
        entity: "KitchenTicket",
        entityId: ticket.ticketId,
        entitySlug: ticket.ticketNumber,
        reason: "Marked served by waiter",
        severity: "info",
      },
      tx,
    );

    return {
      ticketId: updated.ticketId,
      ticketNumber: updated.ticketNumber,
      status: updated.status,
    };
  });
}

export async function requestOrderBill(
  auth: AuthContext,
  orderId: string,
  note?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, orderId },
      select: {
        orderId: true,
        orderNumber: true,
        outletId: true,
        status: true,
        totalPaisa: true,
      },
    });
    if (!order) {
      throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    }
    resolveScopedOutletId(auth, order.outletId);

    if (
      order.status === "paid" ||
      order.status === "voided" ||
      order.status === "refunded"
    ) {
      throw new AppError(
        `Cannot request bill for ${order.status} order`,
        409,
        "INVALID_ORDER_STATE",
      );
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "waiter.bill.requested",
        entity: "CafeOrder",
        entityId: order.orderId,
        entitySlug: order.orderNumber,
        reason: note ?? "Customer requested bill via waiter",
        severity: "notice",
      },
      tx,
    );

    return {
      orderId: order.orderId,
      orderNumber: order.orderNumber,
      totalPaisa: order.totalPaisa.toString(),
      billRequestedAt: new Date().toISOString(),
    };
  });
}
