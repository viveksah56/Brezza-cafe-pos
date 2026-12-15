import crypto from "node:crypto";
import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { hashCanonicalRequest } from "@/modules/order/domain/idempotency.js";
import {
  allocateLargestRemainder,
  formatPaisaString,
  parsePaisaString,
} from "@/modules/pricing/domain/money.js";
import type { Prisma } from "../../../../generated/prisma/client.js";
import { getGatewayAdapter } from "../domain/gateway-registry.js";
import {
  assertValidIntentTransition,
  type PaymentIntentStatusValue,
} from "../domain/payment-state-machine.js";
import type {
  GatewayEnvironmentType,
  GatewayProviderType,
  PaymentEvidenceTypeValue,
} from "../domain/payment.types.js";
import * as merchantConfigService from "./merchant-config.service.js";

function serializeBill(b: {
  billId: string;
  orderId: string;
  outletId: string;
  billNumber: string;
  splitType: string;
  subtotalPaisa: bigint;
  discountPaisa: bigint;
  serviceChargePaisa: bigint;
  taxableBasePaisa: bigint;
  vatPaisa: bigint;
  roundingPaisa: bigint;
  totalPaisa: bigint;
  paidPaisa: bigint;
  status: string;
  version: bigint;
}) {
  const remaining = b.totalPaisa - b.paidPaisa;
  return {
    billId: b.billId,
    orderId: b.orderId,
    outletId: b.outletId,
    billNumber: b.billNumber,
    splitType: b.splitType,
    subtotalPaisa: formatPaisaString(b.subtotalPaisa),
    discountPaisa: formatPaisaString(b.discountPaisa),
    serviceChargePaisa: formatPaisaString(b.serviceChargePaisa),
    taxableBasePaisa: formatPaisaString(b.taxableBasePaisa),
    vatPaisa: formatPaisaString(b.vatPaisa),
    roundingPaisa: b.roundingPaisa.toString(),
    totalPaisa: formatPaisaString(b.totalPaisa),
    paidPaisa: formatPaisaString(b.paidPaisa),
    remainingPaisa: formatPaisaString(remaining > 0n ? remaining : 0n),
    status: b.status,
    version: b.version.toString(),
  };
}

function serializeIntent(i: {
  intentId: string;
  orderId: string;
  billId: string;
  provider: string;
  environment: string;
  requestedPaisa: bigint;
  currency: string;
  status: string;
  correlationToken: string;
  externalRef: string | null;
  providerTxnId: string | null;
  checkoutUrl: string | null;
  qrPayload: string | null;
  expiresAt: Date;
  settledAt: Date | null;
  failureCode: string | null;
  failureReason: string | null;
}) {
  return {
    intentId: i.intentId,
    orderId: i.orderId,
    billId: i.billId,
    provider: i.provider,
    environment: i.environment,
    requestedPaisa: formatPaisaString(i.requestedPaisa),
    currency: i.currency,
    status: i.status,
    correlationToken: i.correlationToken,
    externalRef: i.externalRef,
    providerTxnId: i.providerTxnId,
    checkoutUrl: i.checkoutUrl,
    qrPayload: i.qrPayload,
    expiresAt: i.expiresAt.toISOString(),
    settledAt: i.settledAt ? i.settledAt.toISOString() : null,
    failureCode: i.failureCode,
    failureReason: i.failureReason,
  };
}

function serializePayment(p: {
  paymentId: string;
  orderId: string;
  billId: string;
  intentId: string;
  provider: string;
  environment: string;
  evidenceType: string;
  amountPaisa: bigint;
  tenderedPaisa: bigint;
  changePaisa: bigint;
  merchantRef: string;
  providerTxnId: string | null;
  settledAt: Date;
}) {
  return {
    paymentId: p.paymentId,
    orderId: p.orderId,
    billId: p.billId,
    intentId: p.intentId,
    provider: p.provider,
    environment: p.environment,
    evidenceType: p.evidenceType,
    amountPaisa: formatPaisaString(p.amountPaisa),
    tenderedPaisa: formatPaisaString(p.tenderedPaisa),
    changePaisa: formatPaisaString(p.changePaisa),
    merchantRef: p.merchantRef,
    providerTxnId: p.providerTxnId,
    settledAt: p.settledAt.toISOString(),
  };
}

export async function getOrCreateOrderBills(auth: AuthContext, orderId: string) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, orderId },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    let bills = await tx.bill.findMany({
      where: { tenantId: auth.tenantId, orderId: order.orderId, status: { not: "voided" } },
      orderBy: { billNumber: "asc" },
    });

    if (bills.length === 0) {
      const fullBill = await tx.bill.create({
        data: {
          tenantId: auth.tenantId,
          outletId: order.outletId,
          orderId: order.orderId,
          billNumber: `${order.orderNumber}-B1`,
          splitType: "full",
          subtotalPaisa: order.subtotalPaisa,
          discountPaisa: order.discountPaisa,
          serviceChargePaisa: order.serviceChargePaisa,
          taxableBasePaisa: order.taxableBasePaisa,
          vatPaisa: order.vatPaisa,
          roundingPaisa: order.roundingPaisa,
          totalPaisa: order.totalPaisa,
          paidPaisa: 0n,
          status: "open",
        },
      });
      bills = [fullBill];
    }

    return bills.map(serializeBill);
  });
}

export type SplitOrderBillsInput =
  | { splitType: "equal"; parts: number }
  | { splitType: "custom"; amountsPaisa: string[] }
  | { splitType: "percentage"; percentagesBps: number[] };

export async function splitOrderBills(
  auth: AuthContext,
  orderId: string,
  input: SplitOrderBillsInput,
) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, orderId },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    if (
      order.lifecycleStatus === "voided" ||
      order.lifecycleStatus === "cancelled" ||
      order.paymentStatus !== "unpaid"
    ) {
      throw new AppError(
        "Cannot split a settled, voided, or cancelled order",
        409,
        "PAYMENT_ALREADY_SETTLED",
      );
    }

    const [existingPaid, activeReservations] = await Promise.all([
      tx.payment.count({
        where: { tenantId: auth.tenantId, orderId: order.orderId },
      }),
      tx.paymentIntent.count({
        where: {
          tenantId: auth.tenantId,
          orderId: order.orderId,
          status: { in: ["created", "initiating", "pending", "unknown"] },
        },
      }),
    ]);
    if (existingPaid > 0 || activeReservations > 0) {
      throw new AppError(
        "Cannot re-split an order after payments or active reservations exist",
        409,
        "PAYMENT_ALREADY_SETTLED",
      );
    }

    let weights: bigint[];
    let exactTotals: bigint[] | null = null;
    if (input.splitType === "equal") {
      weights = Array.from({ length: input.parts }, () => 1n);
    } else if (input.splitType === "custom") {
      exactTotals = input.amountsPaisa.map((val) => BigInt(val));
      if (exactTotals.some((v) => v <= 0n)) {
        throw new AppError("Each custom split amount must be greater than zero", 400, "INVALID_SPLIT_AMOUNT");
      }
      const sum = exactTotals.reduce((acc, v) => acc + v, 0n);
      if (sum !== order.totalPaisa) {
        throw new AppError(
          `Custom split amounts (${formatPaisaString(sum)}) must equal order total (${formatPaisaString(order.totalPaisa)})`,
          400,
          "SPLIT_TOTAL_MISMATCH",
        );
      }
      weights = exactTotals;
    } else {
      const bpsSum = input.percentagesBps.reduce((acc, v) => acc + v, 0);
      if (bpsSum !== 10000) {
        throw new AppError(
          "Percentage split must sum to exactly 100%",
          400,
          "SPLIT_PERCENTAGE_MISMATCH",
        );
      }
      weights = input.percentagesBps.map((bps) => BigInt(bps));
    }

    await tx.bill.updateMany({
      where: { tenantId: auth.tenantId, orderId: order.orderId, status: "open" },
      data: { status: "voided" },
    });

    const partsCount = weights.length;
    const subAlloc = allocateLargestRemainder(order.subtotalPaisa, weights);
    const discAlloc = allocateLargestRemainder(order.discountPaisa, weights);
    const scAlloc = allocateLargestRemainder(order.serviceChargePaisa, weights);
    const tbAlloc = allocateLargestRemainder(order.taxableBasePaisa, weights);
    const vatAlloc = allocateLargestRemainder(order.vatPaisa, weights);
    const totalAlloc = exactTotals ?? allocateLargestRemainder(order.totalPaisa, weights);

    const createdBills = [];
    for (let i = 0; i < partsCount; i += 1) {
      const bill = await tx.bill.create({
        data: {
          tenantId: auth.tenantId,
          outletId: order.outletId,
          orderId: order.orderId,
          billNumber: `${order.orderNumber}-S${i + 1}`,
          splitType: input.splitType,
          subtotalPaisa: subAlloc[i]!,
          discountPaisa: discAlloc[i]!,
          serviceChargePaisa: scAlloc[i]!,
          taxableBasePaisa: tbAlloc[i]!,
          vatPaisa: vatAlloc[i]!,
          roundingPaisa: i === 0 ? order.roundingPaisa : 0n,
          totalPaisa: totalAlloc[i]!,
          paidPaisa: 0n,
          status: "open",
        },
      });
      createdBills.push(bill);
    }

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: order.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "bill.split",
        entity: "CafeOrder",
        entityId: order.orderId,
        after: { splitType: input.splitType, parts: partsCount, totalPaisa: formatPaisaString(order.totalPaisa) },
        severity: "info",
      },
      tx,
    );

    return createdBills.map(serializeBill);
  });
}

async function applySettlementInTx(
  tx: Prisma.TransactionClient,
  params: {
    tenantId: string;
    intentId: string;
    actorId: string;
    evidenceType: PaymentEvidenceTypeValue;
    verifiedAmountPaisa: bigint;
    tenderedPaisa: bigint;
    changePaisa: bigint;
    merchantRef: string;
    providerTxnId: string | null;
  },
) {
  // Lock intent and bill rows
  await tx.$queryRaw`
    SELECT intent_id FROM public.payment_intents
    WHERE tenant_id = ${params.tenantId}::uuid AND intent_id = ${params.intentId}::uuid
    FOR UPDATE
  `;

  const intent = await tx.paymentIntent.findUniqueOrThrow({
    where: { intentId: params.intentId },
  });

  if (intent.status === "succeeded") {
    const existingPayment = await tx.payment.findFirst({
      where: { tenantId: params.tenantId, intentId: intent.intentId },
    });
    return { intent, payment: existingPayment, alreadySettled: true };
  }

  await tx.$queryRaw`
    SELECT bill_id FROM public.bills
    WHERE tenant_id = ${params.tenantId}::uuid AND bill_id = ${intent.billId}::uuid
    FOR UPDATE
  `;

  const bill = await tx.bill.findUniqueOrThrow({ where: { billId: intent.billId } });
  const remaining = bill.totalPaisa - bill.paidPaisa;
  const allocatablePaisa =
    remaining > 0n
      ? params.verifiedAmountPaisa <= remaining
        ? params.verifiedAmountPaisa
        : remaining
      : 0n;
  const excessPaisa = params.verifiedAmountPaisa - allocatablePaisa;

  const now = new Date();
  const payment = await tx.payment.create({
    data: {
      tenantId: params.tenantId,
      outletId: intent.outletId,
      orderId: intent.orderId,
      billId: intent.billId,
      intentId: intent.intentId,
      shiftId: intent.shiftId,
      actorId: params.actorId,
      provider: intent.provider,
      environment: intent.environment,
      evidenceType: params.evidenceType,
      amountPaisa: params.verifiedAmountPaisa,
      tenderedPaisa: params.tenderedPaisa,
      changePaisa: params.changePaisa,
      merchantRef: params.merchantRef,
      providerTxnId: params.providerTxnId,
      settledAt: now,
    },
  });

  if (allocatablePaisa > 0n) {
    await tx.paymentAllocation.create({
      data: {
        tenantId: params.tenantId,
        paymentId: payment.paymentId,
        orderId: intent.orderId,
        billId: intent.billId,
        amountPaisa: allocatablePaisa,
      },
    });
  }

  if (excessPaisa > 0n) {
    // Late or genuine duplicate external settlement: preserve collection, allocate only remaining obligation,
    // and commit reconciliation exception for excess customer liability without inflating sales revenue.
    const run = await tx.reconciliationRun.create({
      data: {
        tenantId: params.tenantId,
        outletId: intent.outletId,
        provider: intent.provider,
        environment: intent.environment,
        businessDate: now.toISOString().slice(0, 10),
        status: "completed",
        discrepancyCount: 1,
        createdById: params.actorId,
        completedAt: now,
      },
    });
    await tx.reconciliationItem.create({
      data: {
        tenantId: params.tenantId,
        runId: run.runId,
        intentId: intent.intentId,
        mismatchType: "unallocated_funds",
        expectedPaisa: remaining > 0n ? remaining : 0n,
        observedPaisa: params.verifiedAmountPaisa,
        externalRef: params.providerTxnId ?? intent.externalRef,
        evidence: {
          reason: "Late or duplicate verified collection exceeded remaining bill balance",
          paymentId: payment.paymentId,
          allocatedPaisa: formatPaisaString(allocatablePaisa),
          excessLiabilityPaisa: formatPaisaString(excessPaisa),
        },
      },
    });
  }

  const updatedIntent = await tx.paymentIntent.update({
    where: { intentId: intent.intentId },
    data: {
      status: "succeeded",
      providerTxnId: params.providerTxnId ?? intent.providerTxnId,
      settledAt: now,
    },
  });

  const newBillPaid = bill.paidPaisa + allocatablePaisa;
  const newBillStatus = newBillPaid >= bill.totalPaisa ? "paid" : "partial";

  await tx.bill.update({
    where: { billId: bill.billId },
    data: {
      paidPaisa: newBillPaid,
      status: newBillStatus,
      version: { increment: 1n },
    },
  });

  // Check if all open/partial bills on the order are now paid
  const order = await tx.cafeOrder.findUniqueOrThrow({
    where: { orderId: intent.orderId },
  });
  const totalOrderPaidAgg = await tx.payment.aggregate({
    where: { tenantId: params.tenantId, orderId: order.orderId },
    _sum: { amountPaisa: true },
  });
  const totalOrderPaid = totalOrderPaidAgg._sum.amountPaisa ?? 0n;
  const fullyPaid = totalOrderPaid >= order.totalPaisa;

  await tx.cafeOrder.update({
    where: { orderId: order.orderId },
    data: {
      paymentStatus: fullyPaid ? "paid" : "unpaid",
      ...(fullyPaid
        ? {
            lifecycleStatus: "completed",
            status: "paid",
            paidAt: now,
          }
        : {}),
      version: { increment: 1n },
    },
  });

  if (fullyPaid && order.tableId) {
    const remainingActive = await tx.cafeOrder.count({
      where: {
        tenantId: params.tenantId,
        outletId: order.outletId,
        tableId: order.tableId,
        orderId: { not: order.orderId },
        lifecycleStatus: "confirmed",
      },
    });
    if (remainingActive === 0) {
      await tx.cafeTable.update({
        where: { tableId: order.tableId },
        data: { status: "available" },
      });
    }
  }

  if (intent.provider === "cash" && intent.shiftId) {
    await tx.cashMovement.create({
      data: {
        tenantId: params.tenantId,
        outletId: intent.outletId,
        shiftId: intent.shiftId,
        actorId: params.actorId,
        type: "cash_sale",
        amountPaisa: params.verifiedAmountPaisa,
        reason: `Cash settlement for ${order.orderNumber}`,
        referenceId: payment.paymentId,
      },
    });
  }

  await auditService.recordAuditEvent(
    {
      tenantId: params.tenantId,
      outletId: intent.outletId,
      userId: params.actorId,
      role: "cashier",
      action: "payment.settled",
      entity: "Payment",
      entityId: payment.paymentId,
      after: {
        orderId: order.orderId,
        billId: bill.billId,
        provider: intent.provider,
        amountPaisa: formatPaisaString(params.verifiedAmountPaisa),
        evidenceType: params.evidenceType,
      },
      severity: "info",
    },
    tx,
  );

  return { intent: updatedIntent, payment, alreadySettled: false };
}

export async function createAndProcessPaymentIntent(
  auth: AuthContext,
  billId: string,
  input: {
    provider: GatewayProviderType;
    amountPaisa: string;
    tenderedPaisa?: string;
    manualRef?: string;
    returnUrl?: string;
  },
  idempotencyKeyHeader?: string,
) {
  const idempotencyKey = idempotencyKeyHeader?.trim() || crypto.randomUUID();
  const requestedPaisa = parsePaisaString(input.amountPaisa);
  if (requestedPaisa <= 0n) {
    throw new AppError("Payment amount must be positive", 422, "PAYMENT_AMOUNT_MISMATCH");
  }

  const requestHash = hashCanonicalRequest({ billId, ...input });

  // Phase A: DB reservation & intent creation inside scoped transaction
  const reserved = await withTenantTx(auth, async (tx) => {
    await tx.$queryRaw`
      SELECT bill_id FROM public.bills
      WHERE tenant_id = ${auth.tenantId}::uuid AND bill_id = ${billId}::uuid
      FOR UPDATE
    `;

    const bill = await tx.bill.findFirst({
      where: { tenantId: auth.tenantId, billId },
    });
    if (!bill) throw new AppError("Bill not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, bill.outletId);

    const existingByIdem = await tx.paymentIntent.findUnique({
      where: {
        tenantId_outletId_actorId_idempotencyKey: {
          tenantId: auth.tenantId,
          outletId: bill.outletId,
          actorId: auth.userId,
          idempotencyKey,
        },
      },
    });
    if (existingByIdem) {
      if (existingByIdem.requestHash !== requestHash) {
        throw new AppError(
          "Idempotency key reused with different payment payload",
          409,
          "IDEMPOTENCY_CONFLICT",
        );
      }
      const existingPayment = await tx.payment.findFirst({
        where: { tenantId: auth.tenantId, intentId: existingByIdem.intentId },
      });
      return {
        replayed: true as const,
        intent: existingByIdem,
        payment: existingPayment,
        orderNumber: "",
        merchantCtx: null,
        tenderedPaisa: 0n,
        changePaisa: 0n,
      };
    }

    if (bill.status === "paid" || bill.status === "voided") {
      throw new AppError("Bill is already settled or voided", 409, "PAYMENT_ALREADY_SETTLED");
    }

    const order = await tx.cafeOrder.findUniqueOrThrow({
      where: { orderId: bill.orderId },
    });
    if (order.lifecycleStatus === "voided" || order.lifecycleStatus === "cancelled") {
      throw new AppError("Order is voided or cancelled", 409, "ORDER_ALREADY_CLOSED");
    }

    // Active pending/initiating intents reserve balance against concurrent over-initiation;
    // UNKNOWN intents ALWAYS retain their reservation until authoritatively resolved (PR-08).
    const activePendingAgg = await tx.paymentIntent.aggregate({
      where: {
        tenantId: auth.tenantId,
        billId: bill.billId,
        OR: [
          { status: "unknown" },
          {
            status: { in: ["created", "initiating", "pending"] },
            expiresAt: { gt: new Date() },
          },
        ],
      },
      _sum: { requestedPaisa: true },
    });
    const reservedByPending = activePendingAgg._sum.requestedPaisa ?? 0n;
    const availableToReserve = bill.totalPaisa - bill.paidPaisa - reservedByPending;
    if (requestedPaisa > availableToReserve) {
      throw new AppError(
        "Requested amount exceeds remaining bill balance",
        422,
        "PAYMENT_AMOUNT_MISMATCH",
      );
    }

    // Open shift requirement for cash
    let shiftId: string | null = null;
    const openShift = await tx.shift.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId: bill.outletId,
        userId: auth.userId,
        closedAt: null,
      },
      orderBy: { openedAt: "desc" },
    });
    if (input.provider === "cash" && !openShift) {
      throw new AppError(
        "An open shift is required for cash tender",
        403,
        "SHIFT_CLOSED",
      );
    }
    shiftId = openShift?.shiftId ?? null;

    let tenderedPaisa = requestedPaisa;
    let changePaisa = 0n;
    if (input.provider === "cash") {
      if (input.tenderedPaisa !== undefined) {
        tenderedPaisa = parsePaisaString(input.tenderedPaisa);
      }
      if (tenderedPaisa < requestedPaisa) {
        throw new AppError(
          "Tendered cash is less than requested amount",
          422,
          "INSUFFICIENT_CASH_TENDERED",
        );
      }
      changePaisa = tenderedPaisa - requestedPaisa;
    }

    if (input.provider === "manual_card") {
      if (!input.manualRef || input.manualRef.trim().length < 3) {
        throw new AppError(
          "Terminal approval reference is required for manual card",
          422,
          "VALIDATION_ERROR",
        );
      }
      const dupManual = await tx.payment.findFirst({
        where: {
          tenantId: auth.tenantId,
          provider: "manual_card",
          merchantRef: input.manualRef.trim(),
        },
      });
      if (dupManual) {
        throw new AppError(
          "Manual card terminal reference already recorded",
          409,
          "DUPLICATE_MANUAL_REFERENCE",
        );
      }
    }

    const merchantCtx = await merchantConfigService.resolveMerchantContextInTx(
      tx,
      auth.tenantId,
      bill.outletId,
      input.provider,
    );

    const correlationToken = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    const intent = await tx.paymentIntent.create({
      data: {
        tenantId: auth.tenantId,
        outletId: bill.outletId,
        orderId: order.orderId,
        billId: bill.billId,
        configId: merchantCtx.configId,
        configVersion: merchantCtx.configVersion,
        actorId: auth.userId,
        shiftId,
        provider: input.provider,
        environment: merchantCtx.environment,
        requestedPaisa,
        currency: "NPR",
        status: "initiating",
        idempotencyKey,
        requestHash,
        correlationToken,
        externalRef:
          input.provider === "manual_card" ? input.manualRef?.trim() ?? null : null,
        expiresAt,
      },
    });

    return {
      replayed: false as const,
      intent,
      payment: null,
      orderNumber: order.orderNumber,
      merchantCtx,
      tenderedPaisa,
      changePaisa,
    };
  });

  if (reserved.replayed) {
    return {
      replayed: true,
      intent: serializeIntent(reserved.intent),
      payment: reserved.payment ? serializePayment(reserved.payment) : null,
    };
  }

  // Phase B: External provider initiation OUTSIDE DB transaction
  const adapter = getGatewayAdapter(input.provider);
  const merchantRef =
    input.provider === "manual_card"
      ? input.manualRef!.trim()
      : `${reserved.orderNumber}-${reserved.intent.intentId.slice(0, 8)}`;

  const initResult = await adapter.initiate(
    {
      intentId: reserved.intent.intentId,
      correlationToken: reserved.intent.correlationToken,
      merchantRef,
      amountPaisa: requestedPaisa,
      currency: "NPR",
      ...(input.returnUrl ? { returnUrl: input.returnUrl } : {}),
      orderNumber: reserved.orderNumber,
    },
    reserved.merchantCtx!,
  );

  // Phase C: Persist initiation result / settle cash & manual_card atomically
  return withTenantTx(auth, async (tx) => {
    await tx.paymentAttempt.create({
      data: {
        tenantId: auth.tenantId,
        intentId: reserved.intent.intentId,
        operation: "initiate",
        status: initResult.status,
        externalRef: initResult.externalRef ?? null,
        providerTxnId: initResult.providerTxnId ?? null,
        safeMetadata: (initResult.safeMetadata ?? {}) as Prisma.InputJsonValue,
      },
    });

    if (initResult.status === "succeeded" && initResult.evidenceType) {
      const settled = await applySettlementInTx(tx, {
        tenantId: auth.tenantId,
        intentId: reserved.intent.intentId,
        actorId: auth.userId,
        evidenceType: initResult.evidenceType,
        verifiedAmountPaisa: requestedPaisa,
        tenderedPaisa: reserved.tenderedPaisa,
        changePaisa: reserved.changePaisa,
        merchantRef,
        providerTxnId: initResult.providerTxnId ?? null,
      });
      return {
        replayed: false,
        intent: serializeIntent(settled.intent),
        payment: settled.payment ? serializePayment(settled.payment) : null,
      };
    }

    const updated = await tx.paymentIntent.update({
      where: { intentId: reserved.intent.intentId },
      data: {
        status: initResult.status,
        externalRef: initResult.externalRef ?? reserved.intent.externalRef,
        checkoutUrl: initResult.checkoutUrl ?? null,
        qrPayload: initResult.qrPayload ?? null,
        failureCode: initResult.failureCode ?? null,
        failureReason: initResult.failureReason ?? null,
      },
    });

    if (initResult.status === "pending" || initResult.status === "unknown") {
      await tx.paymentJob.create({
        data: {
          tenantId: auth.tenantId,
          intentId: updated.intentId,
          jobType: "verify_intent",
          status: "queued",
          nextAttemptAt: new Date(Date.now() + 15_000),
        },
      });
    }

    return {
      replayed: false,
      intent: serializeIntent(updated),
      payment: null,
      ...(initResult.formFields ? { formFields: initResult.formFields } : {}),
    };
  });
}

export async function verifyPaymentIntent(
  auth: AuthContext,
  intentId: string,
  extraPayload?: Record<string, string>,
) {
  const prep = await withTenantTx(auth, async (tx) => {
    const intent = await tx.paymentIntent.findFirst({
      where: { tenantId: auth.tenantId, intentId },
    });
    if (!intent) throw new AppError("Payment intent not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, intent.outletId);

    if (intent.status === "succeeded") {
      const payment = await tx.payment.findFirst({
        where: { tenantId: auth.tenantId, intentId: intent.intentId },
      });
      return { alreadySettled: true as const, intent, payment, merchantCtx: null };
    }

    const merchantCtx = await merchantConfigService.resolveMerchantContextInTx(
      tx,
      auth.tenantId,
      intent.outletId,
      intent.provider as GatewayProviderType,
    );
    return { alreadySettled: false as const, intent, payment: null, merchantCtx };
  });

  if (prep.alreadySettled) {
    return {
      intent: serializeIntent(prep.intent),
      payment: prep.payment ? serializePayment(prep.payment) : null,
    };
  }

  const adapter = getGatewayAdapter(prep.intent.provider as GatewayProviderType);
  const lookup = await adapter.lookup(
    {
      intentId: prep.intent.intentId,
      merchantRef: prep.intent.intentId,
      externalRef: prep.intent.externalRef,
      expectedAmountPaisa: prep.intent.requestedPaisa,
      currency: "NPR",
      ...(extraPayload ? { extraPayload } : {}),
    },
    prep.merchantCtx!,
  );

  return withTenantTx(auth, async (tx) => {
    await tx.paymentAttempt.create({
      data: {
        tenantId: auth.tenantId,
        intentId: prep.intent.intentId,
        operation: "lookup",
        status: lookup.status,
        externalRef: prep.intent.externalRef,
        providerTxnId: lookup.providerTxnId ?? null,
        safeMetadata: (lookup.safeMetadata ?? {}) as Prisma.InputJsonValue,
      },
    });

    if (lookup.status === "succeeded" && lookup.evidenceType) {
      if (
        lookup.verifiedAmountPaisa !== undefined &&
        lookup.verifiedAmountPaisa !== prep.intent.requestedPaisa
      ) {
        throw new AppError(
          "Verified provider amount does not match requested intent amount",
          422,
          "PAYMENT_AMOUNT_MISMATCH",
        );
      }

      const settled = await applySettlementInTx(tx, {
        tenantId: auth.tenantId,
        intentId: prep.intent.intentId,
        actorId: auth.userId,
        evidenceType: lookup.evidenceType,
        verifiedAmountPaisa: prep.intent.requestedPaisa,
        tenderedPaisa: prep.intent.requestedPaisa,
        changePaisa: 0n,
        merchantRef: prep.intent.externalRef ?? prep.intent.intentId,
        providerTxnId: lookup.providerTxnId ?? null,
      });
      return {
        intent: serializeIntent(settled.intent),
        payment: settled.payment ? serializePayment(settled.payment) : null,
      };
    }

    assertValidIntentTransition(
      prep.intent.status as PaymentIntentStatusValue,
      lookup.status,
    );
    const updated = await tx.paymentIntent.update({
      where: { intentId: prep.intent.intentId },
      data: {
        status: lookup.status,
        failureCode: lookup.failureCode ?? null,
        failureReason: lookup.failureReason ?? null,
      },
    });
    return { intent: serializeIntent(updated), payment: null };
  });
}

export async function cancelPaymentIntent(auth: AuthContext, intentId: string) {
  return withTenantTx(auth, async (tx) => {
    const intent = await tx.paymentIntent.findFirst({
      where: { tenantId: auth.tenantId, intentId },
    });
    if (!intent) throw new AppError("Payment intent not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, intent.outletId);

    assertValidIntentTransition(
      intent.status as PaymentIntentStatusValue,
      "cancelled",
    );

    const updated = await tx.paymentIntent.update({
      where: { intentId: intent.intentId },
      data: { status: "cancelled" },
    });
    return serializeIntent(updated);
  });
}

export async function listOrderPayments(auth: AuthContext, orderId: string) {
  return withTenantTx(auth, async (tx) => {
    const order = await tx.cafeOrder.findFirst({
      where: { tenantId: auth.tenantId, orderId },
    });
    if (!order) throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    resolveScopedOutletId(auth, order.outletId);

    const [bills, intents, payments] = await Promise.all([
      tx.bill.findMany({
        where: { tenantId: auth.tenantId, orderId: order.orderId, status: { not: "voided" } },
        orderBy: { billNumber: "asc" },
      }),
      tx.paymentIntent.findMany({
        where: { tenantId: auth.tenantId, orderId: order.orderId },
        orderBy: { createdAt: "desc" },
      }),
      tx.payment.findMany({
        where: { tenantId: auth.tenantId, orderId: order.orderId },
        orderBy: { settledAt: "asc" },
      }),
    ]);

    const reservedPaisa = intents
      .filter((i) => ["created", "initiating", "pending", "unknown"].includes(i.status))
      .reduce((acc, i) => acc + i.requestedPaisa, 0n);

    return {
      orderId: order.orderId,
      orderNumber: order.orderNumber,
      orderType: order.orderType,
      paymentStatus: order.paymentStatus,
      items: Array.isArray(order.items) ? order.items : [],
      subtotalPaisa: formatPaisaString(order.subtotalPaisa),
      discountPaisa: formatPaisaString(order.discountPaisa),
      discountPercent: order.discountPercent,
      serviceChargePaisa: formatPaisaString(order.serviceChargePaisa),
      vatPaisa: formatPaisaString(order.vatPaisa),
      totalPaisa: formatPaisaString(order.totalPaisa),
      reservedPaisa: formatPaisaString(reservedPaisa),
      bills: bills.map(serializeBill),
      intents: intents.map(serializeIntent),
      payments: payments.map(serializePayment),
    };
  });
}

export async function handlePublicNotification(
  provider: GatewayProviderType,
  correlationToken: string,
  rawPayload: Record<string, unknown>,
) {
  const { prisma } = await import("@/lib/dbConnect.js");
  const rows = await prisma.$queryRaw<
    Array<{
      intent_id: string;
      tenant_id: string;
      outlet_id: string;
      actor_id: string;
      provider: string;
      environment: string;
    }>
  >`SELECT * FROM public.fn_payment_lookup_intent_by_correlation(${correlationToken})`;

  const match = rows[0];
  if (!match || match.provider !== provider) {
    throw new AppError("Invalid payment notification correlation", 404, "NOT_FOUND");
  }

  const dedupeKey = hashCanonicalRequest(rawPayload);
  const auth: AuthContext = {
    tenantId: match.tenant_id,
    userId: match.actor_id,
    assignedOutletId: match.outlet_id,
    role: "cashier",
    canonicalRole: "cashier",
    tenantSlug: "",
    userSlug: "",
    planId: "starter",
    tenantStatus: "active",
    capabilities: {} as AuthContext["capabilities"],
  };

  await withTenantTx(auth, async (tx) => {
    const exists = await tx.paymentEvent.findUnique({
      where: {
        tenantId_provider_dedupeKey: {
          tenantId: match.tenant_id,
          provider,
          dedupeKey,
        },
      },
    });
    if (!exists) {
      await tx.paymentEvent.create({
        data: {
          tenantId: match.tenant_id,
          intentId: match.intent_id,
          provider,
          dedupeKey,
          eventType: "provider.notification",
          payloadDigest: dedupeKey,
          safePayload: { receivedAt: new Date().toISOString() },
        },
      });
    }
  });

  const extraPayload: Record<string, string> = {};
  if (typeof rawPayload.data === "string") {
    extraPayload.data = rawPayload.data;
  }

  return verifyPaymentIntent(auth, match.intent_id, extraPayload);
}

export type { GatewayEnvironmentType };
