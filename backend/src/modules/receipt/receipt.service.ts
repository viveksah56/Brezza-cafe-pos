import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { formatPaisaString } from "@/modules/pricing/domain/money.js";
import type { Prisma } from "../../../generated/prisma/client.js";

function formatKathmanduTimestamp(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

export async function getOrCreateOrderReceipt(auth: AuthContext, orderId: string) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, orderId },
      include: {
        tenant: { select: { name: true, panVatNo: true } },
        outlet: { select: { name: true, address: true } },
        orderItems: { include: { modifiers: true } },
        payments: true,
      },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    const existing = await tx.receipt.findFirst({
      where: { tenantId: auth.tenantId, orderId: order.orderId },
      orderBy: { createdAt: "desc" },
    });
    if (existing) {
      return {
        receiptId: existing.receiptId,
        receiptNumber: existing.receiptNumber,
        isPartial: existing.isPartial,
        reprintCount: existing.reprintCount,
        snapshot: existing.snapshot,
        createdAt: existing.createdAt.toISOString(),
      };
    }

    const paidPaisa = order.payments.reduce((s, p) => s + p.amountPaisa, 0n);
    const isPartial = paidPaisa < order.totalPaisa;
    const now = new Date();

    const snapshot = {
      businessName: order.tenant.name,
      outletName: order.outlet.name,
      outletAddress: order.outlet.address,
      orderNumber: order.orderNumber,
      receiptType: isPartial ? "PARTIAL_PAYMENT_SLIP" : "SETTLED_RECEIPT",
      fiscalDisclaimer: "Operational receipt only — not an IRD-certified tax invoice",
      issuedAtAd: `${formatKathmanduTimestamp(now)} (Asia/Kathmandu)`,
      currency: "NPR",
      subtotalPaisa: formatPaisaString(order.subtotalPaisa),
      discountPaisa: formatPaisaString(order.discountPaisa),
      serviceChargePaisa: formatPaisaString(order.serviceChargePaisa),
      vatPaisa: formatPaisaString(order.vatPaisa),
      totalPaisa: formatPaisaString(order.totalPaisa),
      paidPaisa: formatPaisaString(paidPaisa),
      items: order.orderItems.map((oi) => ({
        name: oi.itemNameSnapshot,
        variant: oi.variantNameSnapshot,
        quantity: oi.quantity,
        unitPricePaisa: formatPaisaString(oi.unitPricePaisa),
        lineTotalPaisa: formatPaisaString(oi.lineTotalPaisa),
        modifiers: oi.modifiers.map((m) => m.titleSnapshot),
      })),
      payments: order.payments.map((p) => ({
        provider: p.provider,
        amountPaisa: formatPaisaString(p.amountPaisa),
        tenderedPaisa: formatPaisaString(p.tenderedPaisa),
        changePaisa: formatPaisaString(p.changePaisa),
      })),
    };

    const receipt = await tx.receipt.create({
      data: {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        orderId: order.orderId,
        paymentId: order.payments[0]?.paymentId ?? null,
        receiptNumber: `RCP-${order.orderNumber}`,
        isPartial,
        snapshot: snapshot as unknown as Prisma.InputJsonValue,
        createdById: auth.userId,
      },
    });

    await tx.printJob.create({
      data: {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        receiptId: receipt.receiptId,
        format: "thermal_80mm",
        status: "generated",
        isReprint: false,
        actorId: auth.userId,
      },
    });

    return {
      receiptId: receipt.receiptId,
      receiptNumber: receipt.receiptNumber,
      isPartial: receipt.isPartial,
      reprintCount: receipt.reprintCount,
      snapshot: receipt.snapshot,
      createdAt: receipt.createdAt.toISOString(),
    };
  });
}

export async function reprintReceipt(
  auth: AuthContext,
  receiptId: string,
  input: { format?: "thermal_58mm" | "thermal_80mm" | "a4_pdf"; reason?: string },
) {
  return withTenantTx(auth, async (tx) => {
    const receipt = await tx.receipt.findFirst({
      where: { tenantId: auth.tenantId, receiptId },
    });
    if (!receipt) throw new AppError("Receipt not found", 404, "NOT_FOUND");
    resolveScopedOutletId(auth, receipt.outletId);

    const updated = await tx.receipt.update({
      where: { receiptId: receipt.receiptId },
      data: { reprintCount: { increment: 1 } },
    });

    const job = await tx.printJob.create({
      data: {
        tenantId: auth.tenantId,
        outletId: receipt.outletId,
        receiptId: receipt.receiptId,
        format: input.format ?? "thermal_80mm",
        status: "generated",
        isReprint: true,
        actorId: auth.userId,
        reason: input.reason ?? "Customer copy reprint",
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: receipt.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "receipt.reprinted",
        entity: "Receipt",
        entityId: receipt.receiptId,
        after: { reprintCount: updated.reprintCount, printJobId: job.printJobId },
        ...(input.reason !== undefined ? { reason: input.reason } : {}),
        severity: "info",
      },
      tx,
    );

    return {
      receiptId: updated.receiptId,
      receiptNumber: updated.receiptNumber,
      reprintCount: updated.reprintCount,
      printJobId: job.printJobId,
      isCopy: true,
      snapshot: updated.snapshot,
    };
  });
}
