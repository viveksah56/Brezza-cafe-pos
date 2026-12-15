import type { NextFunction, Request, Response } from "express";
import { paginationQuerySchema } from "@/common/pagination/index.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type {
  AssignStaffOutletInput,
  CreateStaffInput,
  ResetStaffPinInput,
  UpdateStaffStatusInput,
  UpdateTenantInput,
  UploadTenantMediaInput,
} from "../schema/tenant.schema.js";
import * as tenantService from "../services/tenant.service.js";
import { getTenantEffectiveAccessForClient } from "@/modules/platform-admin/lifecycle/lifecycle.service.js";

export async function getTenantHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = res.locals.auth as AuthContext;
    const data = await tenantService.getTenant(tenantId);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getTenantEffectiveAccessHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const outletId =
      typeof req.query.outletId === "string"
        ? req.query.outletId
        : auth.assignedOutletId;
    const data = await getTenantEffectiveAccessForClient({
      tenantId: auth.tenantId,
      userSlug: auth.userSlug,
      outletId,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateTenantHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as UpdateTenantInput;
    const data = await tenantService.updateTenant(tenantId, userId, body);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function uploadTenantMediaHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId, userId } = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as UploadTenantMediaInput;
    const data = await tenantService.uploadTenantMedia(tenantId, userId, body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listStaffHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { tenantId } = res.locals.auth as AuthContext;
    const includeInactive = req.query.includeInactive === "true";
    const parsed = paginationQuerySchema.parse(req.query);
    const role = typeof req.query.role === "string" ? req.query.role : undefined;
    const result = await tenantService.listTenantStaff(tenantId, includeInactive, {
      page: parsed.page,
      pageSize: parsed.pageSize ?? parsed.limit,
      search: parsed.search,
      role,
      sortBy: parsed.sortBy,
      sortOrder: parsed.sortOrder,
    });
    res.status(200).json({
      success: true,
      data: result.items,
      meta: { pagination: result.pagination },
    });
  } catch (error) {
    next(error);
  }
}

export async function createStaffHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const input = res.locals.validatedBody as CreateStaffInput;
    const data = await tenantService.createTenantStaff({
      tenantId: auth.tenantId,
      actorUserId: auth.userId,
      actorRole: auth.role,
      input,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function resetStaffPinHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const input = res.locals.validatedBody as ResetStaffPinInput;
    const data = await tenantService.resetStaffPin({
      tenantId: auth.tenantId,
      staffSlug: slug,
      actorUserId: auth.userId,
      actorRole: auth.role,
      input,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateStaffStatusHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const input = res.locals.validatedBody as UpdateStaffStatusInput;
    const data = await tenantService.updateStaffStatus({
      tenantId: auth.tenantId,
      staffSlug: slug,
      actorUserId: auth.userId,
      actorRole: auth.role,
      input,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function assignStaffOutletHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const input = res.locals.validatedBody as AssignStaffOutletInput;
    const data = await tenantService.assignStaffOutlet({
      tenantId: auth.tenantId,
      staffSlug: slug,
      actorUserId: auth.userId,
      actorRole: auth.role,
      input,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
