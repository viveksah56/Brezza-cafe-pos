import type { NextFunction, Request, Response } from "express";
import { paginationQuerySchema } from "@/common/pagination/index.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as subService from "../services/subscription.service.js";
import {
  buildInvoiceDetailWorkbookBuffer,
  buildInvoiceReceiptPdfBuffer,
  buildInvoicesListPdfBuffer,
  buildInvoicesListWorkbookBuffer,
} from "../services/subscription-export.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function getSubscriptionHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.getTenantSubscription(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getEntitlementsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.getTenantSubscription(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function quoteChangeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.quoteTenantPlanChange(getAuth(res), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function applyChangeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.applyTenantPlanChange(getAuth(res), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function cancelSubscriptionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.cancelTenantSubscription(getAuth(res), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listInvoicesHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.listTenantInvoices(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

// Platform Admin handlers
export async function listPlatformPlansHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.listPlatformPlans();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listFeaturesHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.listRegisteredFeatures();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createPlanDraftHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.createPlatformPlanDraft(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updatePlanDraftHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.updatePlatformPlanDraft(String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function publishPlanHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.publishPlatformPlanVersion(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function clonePlanHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.clonePlatformPlanVersion(String(req.params.id));
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function archivePlanHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.archivePlatformPlan(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listPlatformSubscriptionsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.listPlatformSubscriptions();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function suspendSubscriptionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.suspendPlatformSubscription(getAuth(res), String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function reactivateSubscriptionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.reactivatePlatformSubscription(getAuth(res), String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listPlatformInvoicesHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = paginationQuerySchema.parse(req.query);
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const result = await subService.listPlatformBillingInvoices({
      page: parsed.page,
      pageSize: parsed.pageSize ?? parsed.limit,
      search: parsed.search,
      status,
      sortBy: parsed.sortBy,
      sortOrder: parsed.sortOrder,
    });
    res.json({
      success: true,
      data: result.items,
      meta: { pagination: result.pagination },
    });
  } catch (err) {
    next(err);
  }
}

export async function getPlatformInvoiceDetailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.getPlatformBillingInvoiceDetail(String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function downloadPlatformInvoiceReceiptPdfHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const detail = await subService.getPlatformBillingInvoiceDetail(String(req.params.id));
    const buffer = await buildInvoiceReceiptPdfBuffer(detail);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${detail.invoiceNumber}-receipt.pdf"`,
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function downloadPlatformInvoiceExcelHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const detail = await subService.getPlatformBillingInvoiceDetail(String(req.params.id));
    const buffer = await buildInvoiceDetailWorkbookBuffer(detail);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${detail.invoiceNumber}-report.xlsx"`,
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function exportPlatformInvoicesExcelHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const idsParam = typeof req.query.ids === "string" ? req.query.ids : undefined;
    const invoiceIds = idsParam ? idsParam.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const invoices = await subService.listPlatformBillingInvoicesForExport({ invoiceIds, search, status });
    const buffer = await buildInvoicesListWorkbookBuffer(invoices);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="saas-invoices-report.xlsx"`,
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function exportPlatformInvoicesPdfHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const idsParam = typeof req.query.ids === "string" ? req.query.ids : undefined;
    const invoiceIds = idsParam ? idsParam.split(",").map((s) => s.trim()).filter(Boolean) : undefined;
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const invoices = await subService.listPlatformBillingInvoicesForExport({ invoiceIds, search, status });
    const buffer = await buildInvoicesListPdfBuffer(invoices);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="saas-invoices-report.pdf"`,
    );
    res.send(buffer);
  } catch (err) {
    next(err);
  }
}

export async function verifyInvoicePaymentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.verifyPlatformInvoicePayment(getAuth(res), String(req.params.id), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getSubscriptionAnalyticsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.getPlatformSubscriptionAnalytics();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listSupportGrantsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const tenantId = typeof req.query.tenantId === "string" ? req.query.tenantId : undefined;
    const data = await subService.listSupportAccessGrants(tenantId);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createSupportGrantHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.createSupportAccessGrant(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function revokeSupportGrantHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.revokeSupportAccessGrant(getAuth(res), String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function listTenantSupportGrantsHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.listTenantSupportAccessGrants(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function createTenantSupportGrantHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const auth = getAuth(res);
    const data = await subService.createSupportAccessGrant(auth, {
      ...req.body,
      tenantId: auth.tenantId,
    });
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function revokeTenantSupportGrantHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.revokeTenantSupportAccessGrant(getAuth(res), String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getSubscriptionUsageHandler(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.getTenantUsageAndQuotas(getAuth(res));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function assignSubscriptionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.assignSubscriptionToTenant(getAuth(res), req.body);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getPlatformTenantEntitlementsHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.getPlatformTenantEntitlements(String(req.params.tenantId));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function grantTenantOverrideHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.grantTenantFeatureOverride(
      getAuth(res),
      String(req.params.tenantId),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function revokeTenantOverrideHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await subService.revokeTenantFeatureOverride(
      getAuth(res),
      String(req.params.tenantId),
      String(req.params.overrideId),
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
