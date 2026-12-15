import type { NextFunction, Request, Response } from "express";
import { paginationQuerySchema } from "@/common/pagination/index.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type {
  AdminRevokeDeviceBody,
  ListAdminActivityQuery,
  ListAdminCafesQuery,
  ListAdminDevicesQuery,
  OnboardCafeBody,
  RecordPaymentBody,
  UpdateSubscriptionBody,
} from "../schema/platform-admin.schema.js";
import * as platformAdminCafesService from "../services/platform-admin-cafes.service.js";
import * as platformAdminOpsService from "../services/platform-admin-ops.service.js";
import * as platformAdminService from "../services/platform-admin.service.js";

export async function getPlatformOverviewHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await platformAdminService.getPlatformOverview();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function listAdminDevicesHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const query = res.locals.validatedQuery as ListAdminDevicesQuery;
    const { pagination, ...data } = await platformAdminService.listAdminDevices(query);
    res.status(200).json({ success: true, data, meta: { pagination } });
  } catch (error) {
    next(error);
  }
}


export async function getAdminDeviceDetailsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { slug } = res.locals.validatedParams as { slug: string };
    const data = await platformAdminService.getAdminDeviceDetails(slug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function revokeAdminDeviceHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const { reason } = res.locals.validatedBody as AdminRevokeDeviceBody;
    const data = await platformAdminService.revokeAdminDevice({
      slug,
      actorUserId: auth.userId,
      actorRole: auth.role,
      reason,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function listAdminCafesHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const query = res.locals.validatedQuery as ListAdminCafesQuery;
    const result = await platformAdminCafesService.listAdminCafes(query);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: { pagination: result.pagination },
    });
  } catch (error) {
    next(error);
  }
}


export async function onboardCafeHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as OnboardCafeBody;
    const data = await platformAdminCafesService.onboardCafe({
      body,
      actorUserId: auth.userId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateCafeSubscriptionHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const body = res.locals.validatedBody as UpdateSubscriptionBody;
    const data = await platformAdminCafesService.updateCafeSubscription({
      slug,
      body,
      actorUserId: auth.userId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function listCafePaymentsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { slug } = res.locals.validatedParams as { slug: string };
    const data = await platformAdminCafesService.listCafePayments(slug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function recordCafePaymentHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const body = res.locals.validatedBody as RecordPaymentBody;
    const data = await platformAdminCafesService.recordCafePayment({
      slug,
      body,
      actorUserId: auth.userId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listAdminActivityHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const query = res.locals.validatedQuery as ListAdminActivityQuery;
    const data = await platformAdminCafesService.listAdminActivity(query);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function getAdminCafeDetailHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { slug } = res.locals.validatedParams as { slug: string };
    const data = await platformAdminOpsService.getAdminCafeDetail(slug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function addCafeBranchHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const body = res.locals.validatedBody as { name: string; address?: string };
    const data = await platformAdminOpsService.addCafeBranch({
      slug,
      name: body.name,
      address: body.address,
      actorUserId: auth.userId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function resendCafeInviteHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const data = await platformAdminOpsService.resendCafeInvite({
      slug,
      actorUserId: auth.userId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function listPlatformPlansHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await platformAdminOpsService.listPlatformPlans();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function createPlatformPlanHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      planId: string;
      name: string;
      priceNpr: number;
      maxBranches: number;
      maxStaff: number;
      features: string[];
    };
    const data = await platformAdminOpsService.createPlatformPlan({
      ...body,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updatePlatformPlanHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { planId } = res.locals.validatedParams as { planId: string };
    const body = res.locals.validatedBody as Record<string, unknown>;
    const data = await platformAdminOpsService.updatePlatformPlan({
      planId,
      ...(body as {
        name?: string;
        priceNpr?: number;
        maxBranches?: number;
        maxStaff?: number;
        features?: string[];
      }),
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function listSupportCasesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = paginationQuerySchema.parse(req.query);
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const result = await platformAdminOpsService.listSupportCases({
      page: parsed.page,
      pageSize: parsed.pageSize ?? parsed.limit,
      search: parsed.search,
      sortBy: parsed.sortBy,
      sortOrder: parsed.sortOrder,
      status,
    });
    res.status(200).json({
      success: true,
      data: result.items,
      meta: { pagination: result.pagination, summary: result.summary },
    });
  } catch (error) {
    next(error);
  }
}


export async function createSupportCaseHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      tenantSlug: string;
      branchName?: string;
      deviceSlug?: string;
      issue: string;
      notes?: string;
    };
    const data = await platformAdminOpsService.createSupportCase({
      ...body,
      actorUserId: auth.userId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function startSupportSessionHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const body = res.locals.validatedBody as {
      reason: string;
      durationMinutes: number;
    };
    const data = await platformAdminOpsService.startSupportSession({
      caseSlug: slug,
      reason: body.reason,
      durationMinutes: body.durationMinutes,
      actorUserId: auth.userId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function listAdminUsersHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = paginationQuerySchema.parse(req.query);
    const result = await platformAdminOpsService.listAdminUsers({
      page: parsed.page,
      pageSize: parsed.pageSize ?? parsed.limit,
      search: parsed.search,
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


export async function inviteAdminUserHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      name: string;
      email: string;
      role: "platform_admin" | "admin";
      password: string;
    };
    const data = await platformAdminOpsService.inviteAdminUser({
      ...body,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateAdminUserStatusHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const { isActive } = res.locals.validatedBody as { isActive: boolean };
    const data = await platformAdminOpsService.updateAdminUserStatus({
      slug,
      isActive,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function getPlatformSettingsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await platformAdminOpsService.getPlatformSettings();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function updatePlatformSettingsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as Record<string, unknown>;
    const data = await platformAdminOpsService.updatePlatformSettings({
      settings: body,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}


export async function getPlatformMonitoringHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await platformAdminOpsService.getPlatformMonitoring();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listPromotionsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await platformAdminOpsService.listPlatformPromotions();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createPromotionHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      code: string;
      discountType: "percentage_bps" | "fixed_paisa";
      value: number;
      billingInterval: "all" | "monthly" | "yearly";
      maxRedemptions?: number | null;
      expiresAt?: string | null;
    };
    const data = await platformAdminOpsService.createPlatformPromotion({
      ...body,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function togglePromotionHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { id } = res.locals.validatedParams as { id: string };
    const { isActive } = res.locals.validatedBody as { isActive: boolean };
    const data = await platformAdminOpsService.togglePlatformPromotion({
      id,
      isActive,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listAnnouncementsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await platformAdminOpsService.listPlatformAnnouncements();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createAnnouncementHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      title: string;
      message: string;
      audience: "all" | "trial" | "active" | "past_due";
      severity: "info" | "warning" | "maintenance";
      expiresAt?: string | null;
    };
    const data = await platformAdminOpsService.createPlatformAnnouncement({
      ...body,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function publishAnnouncementHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { id } = res.locals.validatedParams as { id: string };
    const data = await platformAdminOpsService.publishPlatformAnnouncement({
      id,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getEmailConfigHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await platformAdminOpsService.getPlatformEmailConfig();
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateEmailConfigHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      provider: "none" | "smtp" | "google_smtp" | "mailtrap";
      host: string;
      port: number;
      fromName: string;
      fromEmail: string;
      username: string;
      secret?: string;
      templates?: platformAdminOpsService.PlatformEmailTemplate[];
    };
    const data = await platformAdminOpsService.updatePlatformEmailConfig({
      ...body,
      actorUserId: auth.userId,
      actorTenantId: auth.tenantId,
      actorRole: auth.role,
    });
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
