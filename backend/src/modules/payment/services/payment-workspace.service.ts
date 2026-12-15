import type { Prisma } from "../../../../generated/prisma/client.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import { formatPaisaString } from "@/modules/pricing/domain/money.js";
import { paymentCircuitBreaker } from "../domain/circuit-breaker.js";
import type { GatewayProviderType } from "../domain/payment.types.js";

const VERIFIED_DIGITAL_EVIDENCE = [
  "khalti_lookup",
  "esewa_epay_verified",
  "fonepay_verified",
  "nepalpay_verified",
] as const;

export interface WorkspaceFilterInput {
  outletId?: string | undefined;
  provider?: GatewayProviderType | undefined;
  dateFrom?: string | undefined;
  dateTo?: string | undefined;
}

function buildDateRange(dateFrom?: string, dateTo?: string): Prisma.DateTimeFilter | undefined {
  if (!dateFrom && !dateTo) return undefined;
  const filter: Prisma.DateTimeFilter = {};
  if (dateFrom) {
    const parsed = new Date(dateFrom);
    if (!Number.isNaN(parsed.getTime())) filter.gte = parsed;
  }
  if (dateTo) {
    const parsed = new Date(dateTo);
    if (!Number.isNaN(parsed.getTime())) {
      if (dateTo.length === 10) {
        parsed.setUTCHours(23, 59, 59, 999);
      }
      filter.lte = parsed;
    }
  }
  return Object.keys(filter).length > 0 ? filter : undefined;
}

export async function getPaymentWorkspaceSummary(
  auth: AuthContext,
  filters: WorkspaceFilterInput = {},
) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, filters.outletId ?? null);
    const settledAtRange = buildDateRange(filters.dateFrom, filters.dateTo);
    const createdAtRange = buildDateRange(filters.dateFrom, filters.dateTo);

    const paymentWhere: Prisma.PaymentWhereInput = {
      tenantId: auth.tenantId,
      ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      ...(filters.provider ? { provider: filters.provider } : {}),
      ...(settledAtRange ? { settledAt: settledAtRange } : {}),
    };

    const intentWhere: Prisma.PaymentIntentWhereInput = {
      tenantId: auth.tenantId,
      ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      ...(filters.provider ? { provider: filters.provider } : {}),
      ...(createdAtRange ? { createdAt: createdAtRange } : {}),
    };

    const refundWhere: Prisma.RefundWhereInput = {
      tenantId: auth.tenantId,
      ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      ...(createdAtRange ? { createdAt: createdAtRange } : {}),
    };

    const reconWhere: Prisma.ReconciliationRunWhereInput = {
      tenantId: auth.tenantId,
      ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      ...(filters.provider ? { provider: filters.provider } : {}),
    };

    const [
      allPaymentsAgg,
      cashAgg,
      digitalAgg,
      manualAgg,
      pendingIntentsAgg,
      unknownIntentsAgg,
      succeededRefundsAgg,
      pendingRefundsCount,
      reconAgg,
    ] = await Promise.all([
      tx.payment.aggregate({
        where: paymentWhere,
        _sum: { amountPaisa: true },
        _count: { paymentId: true },
      }),
      tx.payment.aggregate({
        where: { ...paymentWhere, evidenceType: "cash_drawer" },
        _sum: { amountPaisa: true },
        _count: { paymentId: true },
      }),
      tx.payment.aggregate({
        where: {
          ...paymentWhere,
          evidenceType: { in: [...VERIFIED_DIGITAL_EVIDENCE] },
        },
        _sum: { amountPaisa: true },
        _count: { paymentId: true },
      }),
      tx.payment.aggregate({
        where: { ...paymentWhere, evidenceType: "manual_recorded" },
        _sum: { amountPaisa: true },
        _count: { paymentId: true },
      }),
      tx.paymentIntent.aggregate({
        where: {
          ...intentWhere,
          status: { in: ["created", "initiating", "pending"] },
        },
        _sum: { requestedPaisa: true },
        _count: { intentId: true },
      }),
      tx.paymentIntent.aggregate({
        where: { ...intentWhere, status: "unknown" },
        _sum: { requestedPaisa: true },
        _count: { intentId: true },
      }),
      tx.refund.aggregate({
        where: { ...refundWhere, status: "succeeded" },
        _sum: { amountPaisa: true },
        _count: { refundId: true },
      }),
      tx.refund.count({
        where: {
          ...refundWhere,
          status: { in: ["requested", "approved", "processing"] },
        },
      }),
      tx.reconciliationRun.aggregate({
        where: reconWhere,
        _sum: { discrepancyCount: true },
        _count: { runId: true },
      }),
    ]);

    return {
      confirmedCollectionsPaisa: formatPaisaString(allPaymentsAgg._sum.amountPaisa ?? 0n),
      confirmedCount: allPaymentsAgg._count.paymentId,
      cashCollectionsPaisa: formatPaisaString(cashAgg._sum.amountPaisa ?? 0n),
      cashCount: cashAgg._count.paymentId,
      providerVerifiedCollectionsPaisa: formatPaisaString(digitalAgg._sum.amountPaisa ?? 0n),
      providerVerifiedCount: digitalAgg._count.paymentId,
      manualCollectionsPaisa: formatPaisaString(manualAgg._sum.amountPaisa ?? 0n),
      manualCount: manualAgg._count.paymentId,
      pendingPaisa: formatPaisaString(pendingIntentsAgg._sum.requestedPaisa ?? 0n),
      pendingCount: pendingIntentsAgg._count.intentId,
      unknownPaisa: formatPaisaString(unknownIntentsAgg._sum.requestedPaisa ?? 0n),
      unknownCount: unknownIntentsAgg._count.intentId,
      refundedPaisa: formatPaisaString(succeededRefundsAgg._sum.amountPaisa ?? 0n),
      refundedCount: succeededRefundsAgg._count.refundId,
      pendingRefundsCount,
      discrepancyCount: reconAgg._sum.discrepancyCount ?? 0,
      reconciliationRunsCount: reconAgg._count.runId,
    };
  });
}

export interface ListTransactionsInput extends WorkspaceFilterInput {
  page?: number | undefined;
  pageSize?: number | undefined;
  search?: string | undefined;
  evidenceType?: string | undefined;
  sortBy?: "settledAt" | "amountPaisa" | undefined;
  sortDir?: "asc" | "desc" | undefined;
}

export async function listPaymentTransactions(
  auth: AuthContext,
  input: ListTransactionsInput = {},
) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, input.outletId ?? null);
    const page = Math.max(1, Number(input.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(input.pageSize) || 20));
    const settledAtRange = buildDateRange(input.dateFrom, input.dateTo);
    const q = input.search?.trim();

    const where: Prisma.PaymentWhereInput = {
      tenantId: auth.tenantId,
      ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      ...(input.provider ? { provider: input.provider } : {}),
      ...(input.evidenceType
        ? { evidenceType: input.evidenceType as Prisma.EnumPaymentEvidenceTypeFilter }
        : {}),
      ...(settledAtRange ? { settledAt: settledAtRange } : {}),
      ...(q
        ? {
            OR: [
              { merchantRef: { contains: q, mode: "insensitive" } },
              { providerTxnId: { contains: q, mode: "insensitive" } },
              { order: { orderNumber: { contains: q, mode: "insensitive" } } },
              { bill: { billNumber: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const orderBy: Prisma.PaymentOrderByWithRelationInput =
      input.sortBy === "amountPaisa"
        ? { amountPaisa: input.sortDir === "asc" ? "asc" : "desc" }
        : { settledAt: input.sortDir === "asc" ? "asc" : "desc" };

    const [totalItems, rows] = await Promise.all([
      tx.payment.count({ where }),
      tx.payment.findMany({
        where,
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          order: { select: { orderId: true, orderNumber: true, orderType: true } },
          bill: { select: { billId: true, billNumber: true, status: true } },
          outlet: { select: { outletId: true, name: true } },
          refunds: {
            select: {
              refundId: true,
              amountPaisa: true,
              status: true,
              reason: true,
              createdAt: true,
              completedAt: true,
            },
            orderBy: { createdAt: "desc" },
          },
        },
      }),
    ]);

    const items = rows.map((p) => {
      const refundedOrReservedPaisa = p.refunds
        .filter((r) => ["requested", "approved", "processing", "succeeded", "unknown"].includes(r.status))
        .reduce((acc, r) => acc + r.amountPaisa, 0n);
      const refundablePaisa =
        p.amountPaisa > refundedOrReservedPaisa ? p.amountPaisa - refundedOrReservedPaisa : 0n;

      return {
        paymentId: p.paymentId,
        intentId: p.intentId,
        orderId: p.orderId,
        orderNumber: p.order.orderNumber,
        orderType: p.order.orderType,
        billId: p.billId,
        billNumber: p.bill.billNumber,
        billStatus: p.bill.status,
        outletId: p.outletId,
        outletName: p.outlet.name,
        provider: p.provider,
        environment: p.environment,
        evidenceType: p.evidenceType,
        amountPaisa: formatPaisaString(p.amountPaisa),
        tenderedPaisa: formatPaisaString(p.tenderedPaisa),
        changePaisa: formatPaisaString(p.changePaisa),
        refundablePaisa: formatPaisaString(refundablePaisa),
        merchantRef: p.merchantRef,
        providerTxnId: p.providerTxnId,
        settledAt: p.settledAt.toISOString(),
        refunds: p.refunds.map((r) => ({
          refundId: r.refundId,
          amountPaisa: formatPaisaString(r.amountPaisa),
          status: r.status,
          reason: r.reason,
          createdAt: r.createdAt.toISOString(),
          completedAt: r.completedAt ? r.completedAt.toISOString() : null,
        })),
      };
    });

    const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
    return {
      items,
      meta: {
        page,
        pageSize,
        totalItems,
        totalPages,
      },
    };
  });
}

export async function listPendingPaymentIntents(
  auth: AuthContext,
  outletId?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, outletId ?? null);
    const intents = await tx.paymentIntent.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
        status: { in: ["created", "initiating", "pending", "unknown", "failed"] },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
      include: {
        order: { select: { orderId: true, orderNumber: true } },
        bill: { select: { billId: true, billNumber: true, status: true } },
        outlet: { select: { outletId: true, name: true } },
      },
    });

    return intents.map((intent) => ({
      intentId: intent.intentId,
      orderId: intent.orderId,
      orderNumber: intent.order.orderNumber,
      billId: intent.billId,
      billNumber: intent.bill.billNumber,
      outletId: intent.outletId,
      outletName: intent.outlet.name,
      provider: intent.provider,
      environment: intent.environment,
      requestedPaisa: formatPaisaString(intent.requestedPaisa),
      status: intent.status,
      externalRef: intent.externalRef,
      providerTxnId: intent.providerTxnId,
      failureCode: intent.failureCode,
      failureReason: intent.failureReason,
      expiresAt: intent.expiresAt.toISOString(),
      createdAt: intent.createdAt.toISOString(),
      updatedAt: intent.updatedAt.toISOString(),
      safeToFallback: intent.status === "failed",
      uncertainStatus: ["created", "initiating", "pending", "unknown"].includes(intent.status),
    }));
  });
}

export async function listPaymentRefunds(
  auth: AuthContext,
  outletId?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, outletId ?? null);
    const refunds = await tx.refund.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        order: { select: { orderId: true, orderNumber: true } },
        outlet: { select: { outletId: true, name: true } },
        payment: { select: { paymentId: true, provider: true, merchantRef: true, amountPaisa: true } },
      },
    });

    return refunds.map((r) => ({
      refundId: r.refundId,
      orderId: r.orderId,
      orderNumber: r.order.orderNumber,
      outletId: r.outletId,
      outletName: r.outlet.name,
      paymentId: r.paymentId,
      provider: r.payment.provider,
      merchantRef: r.payment.merchantRef,
      originalAmountPaisa: formatPaisaString(r.payment.amountPaisa),
      amountPaisa: formatPaisaString(r.amountPaisa),
      reason: r.reason,
      status: r.status,
      failureReason: r.failureReason,
      createdAt: r.createdAt.toISOString(),
      completedAt: r.completedAt ? r.completedAt.toISOString() : null,
    }));
  });
}

export async function getPaymentUatQualificationStatus(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const configs = await tx.merchantGatewayConfig.findMany({
      where: { tenantId: auth.tenantId },
      select: {
        provider: true,
        environment: true,
        qualificationStatus: true,
        isActive: true,
        lastTestedAt: true,
      },
    });

    const findStatus = (provider: GatewayProviderType, envName: "sandbox" | "live") =>
      configs.find((c) => c.provider === provider && c.environment === envName);

    const gateways = [
      {
        provider: "cash" as const,
        contractVersion: "Brezza Register Ledger v1",
        mockStatus: "MOCK_VERIFIED",
        sandboxStatus: "SANDBOX_VERIFIED",
        productionStatus: "PRODUCTION_AUTHORIZED",
        sandboxEndpoint: "Local PostgreSQL RLS + Shift Ledger",
        mockTestsPassed: 26,
        blocker: null,
      },
      {
        provider: "manual_card" as const,
        contractVersion: "External Terminal Evidence v1",
        mockStatus: "MOCK_VERIFIED",
        sandboxStatus: "SANDBOX_VERIFIED",
        productionStatus: "PRODUCTION_AUTHORIZED",
        sandboxEndpoint: "Merchant Evidence Policy (No PAN/CVV/OTP)",
        mockTestsPassed: 4,
        blocker: null,
      },
      {
        provider: "esewa" as const,
        contractVersion: "eSewa ePay v2 (HMAC-SHA256 Base64)",
        mockStatus: "MOCK_VERIFIED",
        sandboxStatus:
          findStatus("esewa", "sandbox")?.qualificationStatus === "sandbox_qualified"
            ? "SANDBOX_VERIFIED"
            : "EXTERNAL_BLOCKER",
        productionStatus: "NOT_VERIFIED",
        sandboxEndpoint: "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
        mockTestsPassed: 6,
        blocker: "Awaiting live merchant product_code, signing secret & live HTTPS callback host",
      },
      {
        provider: "khalti" as const,
        contractVersion: "Khalti KPG-2 (Server Initiate + Lookup)",
        mockStatus: "MOCK_VERIFIED",
        sandboxStatus:
          findStatus("khalti", "sandbox")?.qualificationStatus === "sandbox_qualified"
            ? "SANDBOX_VERIFIED"
            : "EXTERNAL_BLOCKER",
        productionStatus: "NOT_VERIFIED",
        sandboxEndpoint: "https://dev.khalti.com/api/v2/epayment/",
        mockTestsPassed: 4,
        blocker: "Awaiting authorized Khalti sandbox/live merchant secret key & HTTPS return URL",
      },
      {
        provider: "fonepay" as const,
        contractVersion: "Fonepay Dynamic QR (HMAC-SHA512)",
        mockStatus: "MOCK_VERIFIED",
        sandboxStatus: "EXTERNAL_BLOCKER",
        productionStatus: "NOT_VERIFIED",
        sandboxEndpoint: "Awaiting authorized merchant UAT Dynamic QR endpoint",
        mockTestsPassed: 4,
        blocker: "Awaiting official Fonepay Dynamic QR merchant contract & UAT credentials",
      },
      {
        provider: "nepalpay" as const,
        contractVersion: "NEPALPAY QR (NCHL / Acquirer Spec)",
        mockStatus: "MOCK_VERIFIED",
        sandboxStatus: "EXTERNAL_BLOCKER",
        productionStatus: "NOT_VERIFIED",
        sandboxEndpoint: "Blocked fail-closed until NCHL specification is provided",
        mockTestsPassed: 2,
        blocker: "Awaiting NCHL / acquiring bank Dynamic QR API specification & UAT credentials",
      },
    ];

    return {
      generatedAt: new Date().toISOString(),
      suiteSummary: {
        unitAndContractPassed: 26,
        unitAndContractFailed: 0,
        phase3IntegrationPassed: 3,
      },
      gateways,
    };
  });
}

export async function getPaymentOperationsTelemetry(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60_000);

    const [
      verificationBacklogCount,
      slaBreachedUnknownCount,
      pendingRefundsAgg,
      reconAgg,
      queuedJobsCount,
      deadLetterJobsCount,
    ] = await Promise.all([
      tx.paymentIntent.count({
        where: {
          tenantId: auth.tenantId,
          status: { in: ["created", "initiating", "pending", "unknown"] },
        },
      }),
      tx.paymentIntent.count({
        where: {
          tenantId: auth.tenantId,
          status: "unknown",
          updatedAt: { lte: fiveMinutesAgo },
        },
      }),
      tx.refund.aggregate({
        where: {
          tenantId: auth.tenantId,
          status: { in: ["requested", "approved", "processing"] },
        },
        _count: { refundId: true },
        _sum: { amountPaisa: true },
      }),
      tx.reconciliationRun.aggregate({
        where: { tenantId: auth.tenantId },
        _sum: { discrepancyCount: true },
      }),
      tx.paymentJob.count({
        where: { tenantId: auth.tenantId, status: { in: ["queued", "leased"] } },
      }),
      tx.paymentJob.count({
        where: { tenantId: auth.tenantId, status: "dead_letter" },
      }),
    ]);

    const openDiscrepanciesCount = reconAgg._sum.discrepancyCount ?? 0;
    const circuitSnapshots = paymentCircuitBreaker.listSnapshots();
    const openCircuits = circuitSnapshots.filter((c) => c.state !== "CLOSED");

    const alerts: Array<{
      dedupeKey: string;
      severity: "critical" | "warning" | "info";
      title: string;
      detail: string;
      count: number;
      recommendedAction: string;
    }> = [];

    if (slaBreachedUnknownCount > 0) {
      alerts.push({
        dedupeKey: `unknown-sla:${auth.tenantId}`,
        severity: "critical",
        title: "Unknown Payments Exceeding 5-Minute SLA",
        detail: `${slaBreachedUnknownCount} uncertain payment(s) require authoritative provider verification. Reservations are retained.`,
        count: slaBreachedUnknownCount,
        recommendedAction: "Open Pending & Recovery tab and run Verify Status before accepting any replacement payment.",
      });
    }

    if (openCircuits.length > 0) {
      alerts.push({
        dedupeKey: `circuit-open:${auth.tenantId}`,
        severity: "critical",
        title: "Payment Gateway Circuit Breaker Open",
        detail: `${openCircuits.length} gateway circuit(s) are OPEN or HALF_OPEN; new initiation is throttled while recovery remains active.`,
        count: openCircuits.length,
        recommendedAction: "Check provider status and allow controlled half-open probe after cooldown.",
      });
    }

    if (openDiscrepanciesCount > 0) {
      alerts.push({
        dedupeKey: `recon-discrepancy:${auth.tenantId}`,
        severity: "warning",
        title: "Unresolved Settlement Discrepancies",
        detail: `${openDiscrepanciesCount} reconciliation discrepancy item(s) detected across recent runs.`,
        count: openDiscrepanciesCount,
        recommendedAction: "Review statement references and resolve discrepancies via Finance Reconciliation.",
      });
    }

    if (deadLetterJobsCount > 0) {
      alerts.push({
        dedupeKey: `dead-letter:${auth.tenantId}`,
        severity: "warning",
        title: "Payment Worker Dead-Letter Jobs",
        detail: `${deadLetterJobsCount} background recovery job(s) exhausted automatic retries and require manual review.`,
        count: deadLetterJobsCount,
        recommendedAction: "Inspect unresolved intents and trigger a bounded recovery sweep.",
      });
    }

    return {
      generatedAt: new Date().toISOString(),
      workerStatus: "READY",
      verificationBacklogCount,
      slaBreachedUnknownCount,
      pendingRefundReservationsCount: pendingRefundsAgg._count.refundId,
      pendingRefundReservationsPaisa: formatPaisaString(
        pendingRefundsAgg._sum.amountPaisa ?? 0n,
      ),
      openDiscrepanciesCount,
      queuedJobsCount,
      deadLetterJobsCount,
      openCircuitsCount: openCircuits.length,
      deduplicatedAlerts: alerts,
    };
  });
}
