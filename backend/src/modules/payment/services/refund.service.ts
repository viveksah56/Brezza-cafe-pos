import crypto from "node:crypto";
import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { formatPaisaString, parsePaisaString } from "@/modules/pricing/domain/money.js";
import * as pricingService from "@/modules/pricing/services/pricing.service.js";
import { getGatewayAdapter } from "../domain/gateway-registry.js";
import {
  assertValidRefundTransition,
  type RefundStatusValue,
} from "../domain/payment-state-machine.js";
import type { GatewayProviderType } from "../domain/payment.types.js";
import * as merchantConfigService from "./merchant-config.service.js";

function serializeRefund(r: {
  refundId: string;
  orderId: string;
  paymentId: string;
  amountPaisa: bigint;
  reason: string;
  status: string;
  approvedById: string | null;
  providerRefundId: string | null;
  failureReason: string | null;
  completedAt: Date | null;
  createdAt: Date;
}) {
  return {
    refundId: r.refundId,
    orderId: r.orderId,
    paymentId: r.paymentId,
    amountPaisa: formatPaisaString(r.amountPaisa),
    reason: r.reason,
    status: r.status,
    approvedById: r.approvedById,
    providerRefundId: r.providerRefundId,
    failureReason: r.failureReason,
    completedAt: r.completedAt ? r.completedAt.toISOString() : null,
    createdAt: r.createdAt.toISOString(),
  };
}

export async function requestRefund(
  auth: AuthContext,
  paymentId: string,
  input: { amountPaisa: string; reason: string },
  idempotencyKeyHeader?: string,
) {
  const amountPaisa = parsePaisaString(input.amountPaisa);
  if (amountPaisa <= 0n) {
    throw new AppError("Refund amount must be positive", 422, "REFUND_LIMIT_EXCEEDED");
  }
  const idempotencyKey = idempotencyKeyHeader?.trim() || crypto.randomUUID();

  return withTenantTx(auth, async (tx) => {
    await tx.$queryRaw`
      SELECT payment_id FROM public.payments
      WHERE tenant_id = ${auth.tenantId}::uuid AND payment_id = ${paymentId}::uuid
      FOR UPDATE
    `;

    const payment = await tx.payment.findFirst({
      where: { tenantId: auth.tenantId, paymentId },
    });
    if (!payment) throw new AppError("Payment not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, payment.outletId);

    const existing = await tx.refund.findUnique({
      where: {
        tenantId_paymentId_idempotencyKey: {
          tenantId: auth.tenantId,
          paymentId: payment.paymentId,
          idempotencyKey,
        },
      },
    });
    if (existing) {
      return serializeRefund(existing);
    }

    const activeRefundsAgg = await tx.refund.aggregate({
      where: {
        tenantId: auth.tenantId,
        paymentId: payment.paymentId,
        status: { in: ["requested", "approved", "processing", "succeeded", "unknown"] },
      },
      _sum: { amountPaisa: true },
    });
    const alreadyReserved = activeRefundsAgg._sum.amountPaisa ?? 0n;
    if (alreadyReserved + amountPaisa > payment.amountPaisa) {
      throw new AppError(
        "Cumulative refund exceeds original payment amount",
        422,
        "REFUND_LIMIT_EXCEEDED",
      );
    }

    const refund = await tx.refund.create({
      data: {
        tenantId: auth.tenantId,
        outletId: payment.outletId,
        orderId: payment.orderId,
        paymentId: payment.paymentId,
        requestedById: auth.userId,
        amountPaisa,
        reason: input.reason,
        status: "requested",
        idempotencyKey,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: payment.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "refund.requested",
        entity: "Refund",
        entityId: refund.refundId,
        after: {
          paymentId: payment.paymentId,
          amountPaisa: formatPaisaString(amountPaisa),
        },
        reason: input.reason,
        severity: "warning",
      },
      tx,
    );

    return serializeRefund(refund);
  });
}

export async function approveAndExecuteRefund(
  auth: AuthContext,
  refundId: string,
  input: { managerPin?: string; decision?: "approve" | "reject"; reason?: string },
) {
  const decision = input.decision ?? "approve";

  const prep = await withTenantTx(auth, async (tx) => {
    await tx.$queryRaw`
      SELECT refund_id FROM public.refunds
      WHERE tenant_id = ${auth.tenantId}::uuid AND refund_id = ${refundId}::uuid
      FOR UPDATE
    `;

    const refund = await tx.refund.findFirst({
      where: { tenantId: auth.tenantId, refundId },
      include: { payment: true },
    });
    if (!refund) throw new AppError("Refund not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, refund.outletId);

    if (refund.status === "succeeded" || refund.status === "rejected") {
      return { terminal: true as const, refund, merchantCtx: null, shiftId: null };
    }

    let approverId = auth.userId;
    if (input.managerPin) {
      approverId = await pricingService.verifyManagerPinForDiscount(
        tx,
        auth.tenantId,
        refund.outletId,
        input.managerPin,
      );
    }

    if (decision === "reject") {
      assertValidRefundTransition(refund.status as RefundStatusValue, "rejected");
      const rejected = await tx.refund.update({
        where: { refundId: refund.refundId },
        data: {
          status: "rejected",
          approvedById: approverId,
          failureReason: input.reason ?? "Rejected by manager",
        },
      });
      return { terminal: true as const, refund: rejected, merchantCtx: null, shiftId: null };
    }

    let shiftId: string | null = null;
    if (refund.payment.provider === "cash") {
      const openShift = await tx.shift.findFirst({
        where: {
          tenantId: auth.tenantId,
          outletId: refund.outletId,
          closedAt: null,
        },
        orderBy: { openedAt: "desc" },
      });
      if (!openShift) {
        throw new AppError(
          "An open shift is required for cash refund",
          403,
          "SHIFT_CLOSED",
        );
      }
      shiftId = openShift.shiftId;
    }

    assertValidRefundTransition(refund.status as RefundStatusValue, "processing");
    const processing = await tx.refund.update({
      where: { refundId: refund.refundId },
      data: {
        status: "processing",
        approvedById: approverId,
        shiftId,
      },
      include: { payment: true },
    });

    const merchantCtx = await merchantConfigService.resolveMerchantContextInTx(
      tx,
      auth.tenantId,
      refund.outletId,
      refund.payment.provider as GatewayProviderType,
    );

    return { terminal: false as const, refund: processing, merchantCtx, shiftId };
  });

  if (prep.terminal) {
    return serializeRefund(prep.refund);
  }

  const adapter = getGatewayAdapter(prep.refund.payment.provider as GatewayProviderType);
  let refundOutcome: {
    status: "succeeded" | "failed" | "unknown";
    providerRefundId?: string;
    failureReason?: string;
  };

  if (adapter.capabilities.supportsRefund && adapter.refund) {
    refundOutcome = await adapter.refund(
      {
        refundId: prep.refund.refundId,
        originalProviderTxnId: prep.refund.payment.providerTxnId,
        originalExternalRef: prep.refund.payment.merchantRef,
        amountPaisa: prep.refund.amountPaisa,
        reason: prep.refund.reason,
      },
      prep.merchantCtx!,
    );
  } else {
    refundOutcome = {
      status: "failed",
      failureReason: `${prep.refund.payment.provider} automated refund is not supported; use audited manual reversal`,
    };
  }

  return withTenantTx(auth, async (tx) => {
    const now = new Date();
    const updated = await tx.refund.update({
      where: { refundId: prep.refund.refundId },
      data: {
        status: refundOutcome.status,
        providerRefundId: refundOutcome.providerRefundId ?? null,
        failureReason: refundOutcome.failureReason ?? null,
        ...(refundOutcome.status === "succeeded" ? { completedAt: now } : {}),
      },
    });

    if (refundOutcome.status === "succeeded") {
      const allocation = await tx.paymentAllocation.findFirst({
        where: { tenantId: auth.tenantId, paymentId: prep.refund.paymentId },
      });
      if (allocation) {
        await tx.refundAllocation.create({
          data: {
            tenantId: auth.tenantId,
            refundId: updated.refundId,
            paymentAllocationId: allocation.paymentAllocationId,
            amountPaisa: updated.amountPaisa,
          },
        });
      }

      if (prep.refund.payment.provider === "cash" && prep.shiftId) {
        await tx.cashMovement.create({
          data: {
            tenantId: auth.tenantId,
            outletId: prep.refund.outletId,
            shiftId: prep.shiftId,
            actorId: auth.userId,
            approvedById: updated.approvedById,
            type: "cash_refund",
            amountPaisa: updated.amountPaisa,
            reason: updated.reason,
            referenceId: updated.refundId,
          },
        });
      }

      const [paidAgg, refAgg, order] = await Promise.all([
        tx.payment.aggregate({
          where: { tenantId: auth.tenantId, orderId: prep.refund.orderId },
          _sum: { amountPaisa: true },
        }),
        tx.refund.aggregate({
          where: {
            tenantId: auth.tenantId,
            orderId: prep.refund.orderId,
            status: "succeeded",
          },
          _sum: { amountPaisa: true },
        }),
        tx.cafeOrder.findUniqueOrThrow({ where: { orderId: prep.refund.orderId } }),
      ]);

      const totalPaid = paidAgg._sum.amountPaisa ?? 0n;
      const totalRefunded = refAgg._sum.amountPaisa ?? 0n;
      if (totalRefunded >= totalPaid && totalPaid > 0n) {
        await tx.cafeOrder.update({
          where: { orderId: order.orderId },
          data: {
            paymentStatus: "refunded",
            status: "refunded",
            refundReason: updated.reason,
            refundedById: updated.approvedById,
            version: { increment: 1n },
          },
        });
      }
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: prep.refund.outletId,
        userId: auth.userId,
        role: auth.role,
        ...(updated.approvedById ? { approvedBy: updated.approvedById } : {}),
        action: `refund.${refundOutcome.status}`,
        entity: "Refund",
        entityId: updated.refundId,
        after: {
          amountPaisa: formatPaisaString(updated.amountPaisa),
          status: updated.status,
        },
        reason: updated.reason,
        severity: "warning",
      },
      tx,
    );

    return serializeRefund(updated);
  });
}

export async function getRefund(auth: AuthContext, refundId: string) {
  return withTenantTx(auth, async (tx) => {
    const refund = await tx.refund.findFirst({
      where: { tenantId: auth.tenantId, refundId },
    });
    if (!refund) throw new AppError("Refund not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, refund.outletId);
    return serializeRefund(refund);
  });
}
