import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";

const KOT_TRANSITIONS: Record<string, readonly string[]> = {
  queued: ["preparing", "ready", "voided"],
  preparing: ["ready", "served", "voided"],
  ready: ["served", "voided"],
  served: [],
  voided: [],
};

export async function generateKitchenTicketForOrder(
  auth: AuthContext,
  orderId: string,
  station = "barista",
) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, orderId },
      include: {
        orderItems: { include: { modifiers: true } },
      },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    const existing = await tx.kitchenTicket.findUnique({
      where: {
        tenantId_outletId_orderId_orderRevision_station: {
          tenantId: auth.tenantId,
          outletId: order.outletId,
          orderId: order.orderId,
          orderRevision: order.version,
          station,
        },
      },
      include: { lines: true },
    });
    if (existing) {
      return {
        ticketId: existing.ticketId,
        ticketNumber: existing.ticketNumber,
        orderId: existing.orderId,
        orderRevision: existing.orderRevision.toString(),
        station: existing.station,
        status: existing.status,
        lines: existing.lines,
      };
    }

    const ticket = await tx.kitchenTicket.create({
      data: {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        orderId: order.orderId,
        ticketNumber: `KOT-${order.orderNumber}-R${order.version.toString()}`,
        orderRevision: order.version,
        station,
        status: "queued",
      },
    });

    if (order.orderItems.length > 0) {
      await tx.kitchenTicketLine.createMany({
        data: order.orderItems.map((oi) => ({
          tenantId: auth.tenantId,
          ticketId: ticket.ticketId,
          orderItemId: oi.orderItemId,
          itemNameSnapshot: oi.itemNameSnapshot,
          variantNameSnapshot: oi.variantNameSnapshot,
          modifiersSummary:
            oi.modifiers.length > 0
              ? oi.modifiers.map((m) => m.titleSnapshot).join(", ")
              : null,
          quantity: oi.quantity,
          status: "queued",
        })),
      });
    }

    const full = await tx.kitchenTicket.findUniqueOrThrow({
      where: { ticketId: ticket.ticketId },
      include: { lines: true },
    });

    return {
      ticketId: full.ticketId,
      ticketNumber: full.ticketNumber,
      orderId: full.orderId,
      orderRevision: full.orderRevision.toString(),
      station: full.station,
      status: full.status,
      lines: full.lines,
    };
  });
}

export async function listKitchenTickets(auth: AuthContext, outletId?: string) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, outletId ?? null);
    const tickets = await tx.kitchenTicket.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
        status: { in: ["queued", "preparing", "ready"] },
      },
      include: {
        lines: true,
        order: { select: { orderNumber: true, orderType: true, table: { select: { name: true } } } },
      },
      orderBy: { createdAt: "asc" },
    });
    return tickets.map((t) => ({
      ticketId: t.ticketId,
      ticketNumber: t.ticketNumber,
      orderId: t.orderId,
      orderNumber: t.order.orderNumber,
      orderType: t.order.orderType,
      tableName: t.order.table?.name ?? null,
      orderRevision: t.orderRevision.toString(),
      station: t.station,
      status: t.status,
      createdAt: t.createdAt.toISOString(),
      lines: t.lines,
    }));
  });
}

export async function updateKitchenTicketStatus(
  auth: AuthContext,
  ticketId: string,
  targetStatus: "queued" | "preparing" | "ready" | "served" | "voided",
) {
  return withTenantTx(auth, async (tx) => {
    const ticket = await tx.kitchenTicket.findFirst({
      where: { tenantId: auth.tenantId, ticketId },
    });
    if (!ticket) throw new AppError("Kitchen ticket not found", 404, "NOT_FOUND");
    resolveScopedOutletId(auth, ticket.outletId);

    const allowed = KOT_TRANSITIONS[ticket.status] ?? [];
    if (ticket.status !== targetStatus && !allowed.includes(targetStatus)) {
      throw new AppError(
        `Cannot transition ticket from ${ticket.status} to ${targetStatus}`,
        409,
        "INVALID_ORDER_TRANSITION",
      );
    }

    const updated = await tx.kitchenTicket.update({
      where: { ticketId: ticket.ticketId },
      data: { status: targetStatus },
    });

    await tx.kitchenTicketLine.updateMany({
      where: { tenantId: auth.tenantId, ticketId: ticket.ticketId },
      data: { status: targetStatus },
    });

    return {
      ticketId: updated.ticketId,
      status: updated.status,
    };
  });
}
