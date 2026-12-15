import type { Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type { GatewayProviderType } from "../domain/payment.types.js";
import * as merchantConfigService from "../services/merchant-config.service.js";
import * as paymentWorkspaceService from "../services/payment-workspace.service.js";
import * as reconciliationService from "../services/reconciliation.service.js";
import * as refundService from "../services/refund.service.js";
import * as settlementService from "../services/settlement.service.js";
import { runPaymentRecoverySweep } from "../workers/payment-recovery.worker.js";

function authCtx(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function listConfigsHandler(_req: Request, res: Response) {
  const data = await merchantConfigService.listMerchantConfigs(authCtx(res));
  res.status(200).json(data);
}

export async function upsertConfigHandler(req: Request, res: Response) {
  const data = await merchantConfigService.upsertMerchantConfig(authCtx(res), req.body);
  res.status(201).json(data);
}

export async function testConfigHandler(req: Request, res: Response) {
  const data = await merchantConfigService.testMerchantConfig(
    authCtx(res),
    String(req.params.id),
  );
  res.status(200).json(data);
}

export async function activateConfigHandler(req: Request, res: Response) {
  const data = await merchantConfigService.activateMerchantConfig(
    authCtx(res),
    String(req.params.id),
    Boolean(req.body.active),
  );
  res.status(200).json(data);
}

export async function removeOutletOverrideHandler(req: Request, res: Response) {
  const data = await merchantConfigService.removeOutletOverride(
    authCtx(res),
    String(req.params.id),
  );
  res.status(200).json(data);
}

export async function splitOrderBillsHandler(req: Request, res: Response) {
  const data = await settlementService.splitOrderBills(
    authCtx(res),
    String(req.params.id),
    req.body,
  );
  res.status(200).json(data);
}

export async function listOrderBillsHandler(req: Request, res: Response) {
  const data = await settlementService.getOrCreateOrderBills(
    authCtx(res),
    String(req.params.id),
  );
  res.status(200).json(data);
}

export async function createPaymentIntentHandler(req: Request, res: Response) {
  const idemKey = req.header("idempotency-key") ?? req.header("Idempotency-Key");
  const data = await settlementService.createAndProcessPaymentIntent(
    authCtx(res),
    String(req.params.id),
    req.body,
    idemKey,
  );
  res.status(data.replayed ? 200 : 201).json(data);
}

export async function verifyPaymentIntentHandler(req: Request, res: Response) {
  const data = await settlementService.verifyPaymentIntent(
    authCtx(res),
    String(req.params.id),
    req.body?.extraPayload,
  );
  res.status(200).json(data);
}

export async function cancelPaymentIntentHandler(req: Request, res: Response) {
  const data = await settlementService.cancelPaymentIntent(
    authCtx(res),
    String(req.params.id),
  );
  res.status(200).json(data);
}

export async function listOrderPaymentsHandler(req: Request, res: Response) {
  const data = await settlementService.listOrderPayments(
    authCtx(res),
    String(req.params.id),
  );
  res.status(200).json(data);
}

export async function publicNotificationHandler(req: Request, res: Response) {
  const provider = String(req.params.provider) as GatewayProviderType;
  const correlation = String(req.params.correlation);
  const payload =
    req.body && typeof req.body === "object"
      ? (req.body as Record<string, unknown>)
      : {};
  const data = await settlementService.handlePublicNotification(
    provider,
    correlation,
    payload,
  );
  res.status(200).json(data);
}

export async function requestRefundHandler(req: Request, res: Response) {
  const idemKey = req.header("idempotency-key") ?? req.header("Idempotency-Key");
  const data = await refundService.requestRefund(
    authCtx(res),
    String(req.params.id),
    req.body,
    idemKey,
  );
  res.status(201).json(data);
}

export async function approveRefundHandler(req: Request, res: Response) {
  const data = await refundService.approveAndExecuteRefund(
    authCtx(res),
    String(req.params.id),
    req.body,
  );
  res.status(200).json(data);
}

export async function getRefundHandler(req: Request, res: Response) {
  const data = await refundService.getRefund(authCtx(res), String(req.params.id));
  res.status(200).json(data);
}

export async function listReconciliationRunsHandler(req: Request, res: Response) {
  const outletId =
    typeof req.query.outletId === "string" ? req.query.outletId : undefined;
  const data = await reconciliationService.listReconciliationRuns(
    authCtx(res),
    outletId,
  );
  res.status(200).json(data);
}

export async function createReconciliationRunHandler(req: Request, res: Response) {
  const data = await reconciliationService.createReconciliationRun(
    authCtx(res),
    req.body,
  );
  res.status(201).json(data);
}

export async function resolveReconciliationItemHandler(req: Request, res: Response) {
  const data = await reconciliationService.resolveReconciliationItem(
    authCtx(res),
    String(req.params.id),
    req.body,
  );
  res.status(200).json(data);
}

export async function listPaymentMethodsHandler(req: Request, res: Response) {
  const outletId =
    typeof req.query.outletId === "string" ? req.query.outletId : undefined;
  const data = await merchantConfigService.listAvailablePaymentMethods(
    authCtx(res),
    outletId,
  );
  res.status(200).json(data);
}

export async function getPaymentHealthHandler(_req: Request, res: Response) {
  const data = await merchantConfigService.getPaymentGatewayHealth(authCtx(res));
  res.status(200).json(data);
}

export async function getPaymentWorkspaceSummaryHandler(req: Request, res: Response) {
  const data = await paymentWorkspaceService.getPaymentWorkspaceSummary(authCtx(res), {
    outletId: typeof req.query.outletId === "string" ? req.query.outletId : undefined,
    provider:
      typeof req.query.provider === "string" && req.query.provider !== "all"
        ? (req.query.provider as GatewayProviderType)
        : undefined,
    dateFrom: typeof req.query.dateFrom === "string" ? req.query.dateFrom : undefined,
    dateTo: typeof req.query.dateTo === "string" ? req.query.dateTo : undefined,
  });
  res.status(200).json(data);
}

export async function listPaymentTransactionsHandler(req: Request, res: Response) {
  const data = await paymentWorkspaceService.listPaymentTransactions(authCtx(res), {
    outletId: typeof req.query.outletId === "string" ? req.query.outletId : undefined,
    provider:
      typeof req.query.provider === "string" && req.query.provider !== "all"
        ? (req.query.provider as GatewayProviderType)
        : undefined,
    evidenceType:
      typeof req.query.evidenceType === "string" && req.query.evidenceType !== "all"
        ? req.query.evidenceType
        : undefined,
    dateFrom: typeof req.query.dateFrom === "string" ? req.query.dateFrom : undefined,
    dateTo: typeof req.query.dateTo === "string" ? req.query.dateTo : undefined,
    search: typeof req.query.search === "string" ? req.query.search : undefined,
    page: typeof req.query.page === "string" ? Number(req.query.page) : 1,
    pageSize: typeof req.query.pageSize === "string" ? Number(req.query.pageSize) : 20,
    sortBy: req.query.sortBy === "amountPaisa" ? "amountPaisa" : "settledAt",
    sortDir: req.query.sortDir === "asc" ? "asc" : "desc",
  });
  res.status(200).json(data);
}

export async function listPendingPaymentIntentsHandler(req: Request, res: Response) {
  const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
  const data = await paymentWorkspaceService.listPendingPaymentIntents(authCtx(res), outletId);
  res.status(200).json(data);
}

export async function listPaymentRefundsHandler(req: Request, res: Response) {
  const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
  const data = await paymentWorkspaceService.listPaymentRefunds(authCtx(res), outletId);
  res.status(200).json(data);
}

export async function getPaymentUatStatusHandler(_req: Request, res: Response) {
  const data = await paymentWorkspaceService.getPaymentUatQualificationStatus(authCtx(res));
  res.status(200).json(data);
}

export async function getPaymentOperationsTelemetryHandler(_req: Request, res: Response) {
  const data = await paymentWorkspaceService.getPaymentOperationsTelemetry(authCtx(res));
  res.status(200).json(data);
}

export async function runPaymentRecoverySweepHandler(_req: Request, res: Response) {
  const result = await runPaymentRecoverySweep({ batchSize: 25 });
  res.status(200).json({
    ...result,
    executedAt: new Date().toISOString(),
  });
}
