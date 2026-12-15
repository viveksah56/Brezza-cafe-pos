import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { formatPaisaString } from "@/modules/pricing/domain/money.js";
import type {
  GatewayEnvironmentType,
  GatewayProviderType,
} from "../domain/payment.types.js";

export async function listReconciliationRuns(auth: AuthContext, outletId?: string) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, outletId ?? null);
    const runs = await tx.reconciliationRun.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      },
      include: { items: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return runs.map((r) => ({
      runId: r.runId,
      outletId: r.outletId,
      provider: r.provider,
      environment: r.environment,
      businessDate: r.businessDate,
      status: r.status,
      grossPaisa: formatPaisaString(r.grossPaisa),
      refundPaisa: formatPaisaString(r.refundPaisa),
      netPaisa: formatPaisaString(r.netPaisa),
      discrepancyCount: r.discrepancyCount,
      createdAt: r.createdAt.toISOString(),
      items: r.items.map((it) => ({
        itemId: it.itemId,
        intentId: it.intentId,
        paymentId: it.paymentId,
        mismatchType: it.mismatchType,
        expectedPaisa: formatPaisaString(it.expectedPaisa),
        observedPaisa: formatPaisaString(it.observedPaisa),
        externalRef: it.externalRef,
        resolutionStatus: it.resolutionStatus,
        resolutionNote: it.resolutionNote,
      })),
    }));
  });
}

export async function createReconciliationRun(
  auth: AuthContext,
  input: {
    outletId: string;
    provider: GatewayProviderType;
    environment: GatewayEnvironmentType;
    businessDate: string;
  },
) {
  const scopedOutletId = resolveScopedOutletId(auth, input.outletId);
  if (!scopedOutletId) {
    throw new AppError("Outlet ID is required", 400, "OUTLET_NOT_FOUND");
  }

  return withTenantTx(auth, async (tx) => {
    const [payments, refunds, unknownIntents] = await Promise.all([
      tx.payment.findMany({
        where: {
          tenantId: auth.tenantId,
          outletId: scopedOutletId,
          provider: input.provider,
          environment: input.environment,
        },
      }),
      tx.refund.findMany({
        where: {
          tenantId: auth.tenantId,
          outletId: scopedOutletId,
          status: "succeeded",
          payment: { provider: input.provider, environment: input.environment },
        },
      }),
      tx.paymentIntent.findMany({
        where: {
          tenantId: auth.tenantId,
          outletId: scopedOutletId,
          provider: input.provider,
          environment: input.environment,
          status: { in: ["unknown", "pending"] },
          expiresAt: { lt: new Date() },
        },
      }),
    ]);

    const grossPaisa = payments.reduce((s, p) => s + p.amountPaisa, 0n);
    const refundPaisa = refunds.reduce((s, r) => s + r.amountPaisa, 0n);
    const netPaisa = grossPaisa - refundPaisa;

    const run = await tx.reconciliationRun.create({
      data: {
        tenantId: auth.tenantId,
        outletId: scopedOutletId,
        provider: input.provider,
        environment: input.environment,
        businessDate: input.businessDate,
        status: "completed",
        grossPaisa,
        refundPaisa,
        netPaisa,
        discrepancyCount: unknownIntents.length,
        createdById: auth.userId,
        completedAt: new Date(),
      },
    });

    for (const intent of unknownIntents) {
      await tx.reconciliationItem.create({
        data: {
          tenantId: auth.tenantId,
          runId: run.runId,
          intentId: intent.intentId,
          mismatchType: "missing_provider",
          expectedPaisa: intent.requestedPaisa,
          observedPaisa: 0n,
          externalRef: intent.externalRef,
          evidence: { status: intent.status, expiresAt: intent.expiresAt.toISOString() },
        },
      });
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: scopedOutletId,
        userId: auth.userId,
        role: auth.role,
        action: "reconciliation.run_completed",
        entity: "ReconciliationRun",
        entityId: run.runId,
        after: {
          provider: input.provider,
          grossPaisa: formatPaisaString(grossPaisa),
          discrepancyCount: unknownIntents.length,
        },
        severity: "info",
      },
      tx,
    );

    return {
      runId: run.runId,
      grossPaisa: formatPaisaString(grossPaisa),
      refundPaisa: formatPaisaString(refundPaisa),
      netPaisa: formatPaisaString(netPaisa),
      discrepancyCount: unknownIntents.length,
    };
  });
}

export async function resolveReconciliationItem(
  auth: AuthContext,
  itemId: string,
  input: { status: "resolved" | "ignored"; note: string },
) {
  return withTenantTx(auth, async (tx) => {
    const item = await tx.reconciliationItem.findFirst({
      where: { tenantId: auth.tenantId, itemId },
    });
    if (!item) throw new AppError("Reconciliation item not found", 404, "NOT_FOUND");

    const updated = await tx.reconciliationItem.update({
      where: { itemId: item.itemId },
      data: {
        resolutionStatus: input.status,
        resolvedById: auth.userId,
        resolutionNote: input.note,
        resolvedAt: new Date(),
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "reconciliation.item_resolved",
        entity: "ReconciliationItem",
        entityId: updated.itemId,
        after: { resolutionStatus: updated.resolutionStatus },
        reason: input.note,
        severity: "notice",
      },
      tx,
    );

    return {
      itemId: updated.itemId,
      resolutionStatus: updated.resolutionStatus,
      resolutionNote: updated.resolutionNote,
    };
  });
}
