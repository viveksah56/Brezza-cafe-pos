import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type {
  ExportAuditEventsBody,
  ListAuditAlertsQuery,
  ListAuditEventsQuery,
  ListExceptionsQuery,
  UpdateAuditAlertBody,
  UpsertAuditRuleBody,
} from "../schema/audit.schema.js";
import * as auditService from "../services/audit.service.js";

function getTenantContext(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function listEventsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const query = res.locals.validatedQuery as ListAuditEventsQuery;
    const data = await auditService.listAuditEvents(tenantId, query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getEventBySlugHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const { slug } = res.locals.validatedParams as { slug: string };
    const data = await auditService.getAuditEventBySlug(tenantId, slug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getOrderTimelineHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const { orderSlug } = res.locals.validatedParams as { orderSlug: string };
    const data = await auditService.getOrderTimelineBySlug(tenantId, orderSlug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getExceptionsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const query = res.locals.validatedQuery as ListExceptionsQuery;
    const data = await auditService.getAuditExceptions(tenantId, query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listRulesHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const data = await auditService.listAuditRules(tenantId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function upsertRuleHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const { slug } = res.locals.validatedParams as { slug: string };
    const body = res.locals.validatedBody as UpsertAuditRuleBody;
    const data = await auditService.upsertAuditRuleBySlug(tenantId, slug, body);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listAlertsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const query = res.locals.validatedQuery as ListAuditAlertsQuery;
    const data = await auditService.listAuditAlerts(tenantId, query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateAlertStatusHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = getTenantContext(res);
    const { slug } = res.locals.validatedParams as { slug: string };
    const body = res.locals.validatedBody as UpdateAuditAlertBody;
    const data = await auditService.updateAuditAlertStatusBySlug(
      tenantId,
      slug,
      userId,
      body,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function verifyChainHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = getTenantContext(res);
    const data = await auditService.verifyAuditChain(tenantId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function exportEventsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = getTenantContext(res);
    const body = res.locals.validatedBody as ExportAuditEventsBody;
    const { csv } = await auditService.exportAuditEventsCsv(tenantId, userId, body);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Content-Disposition", 'attachment; filename="audit-export.csv"');
    res.status(200).send(csv);
  } catch (error) {
    next(error);
  }
}
