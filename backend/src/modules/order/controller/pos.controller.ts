import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as menuService from "@/modules/menu/services/menu.service.js";
import * as pricingService from "@/modules/pricing/services/pricing.service.js";
import * as posOrderV2 from "../services/pos-order-v2.service.js";
import * as posService from "../services/pos.service.js";

export async function getDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const outletSlug =
      typeof req.query.outletSlug === "string" && req.query.outletSlug.trim()
        ? req.query.outletSlug.trim()
        : undefined;
    const dateRange =
      typeof req.query.dateRange === "string" && req.query.dateRange.trim()
        ? req.query.dateRange.trim()
        : undefined;
    const data = await posService.getRoleDashboard(auth, outletSlug, dateRange);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getPosCatalogHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const outletId =
      typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await menuService.getPosCatalog(auth, outletId);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function quoteOrderHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as Parameters<
      typeof pricingService.createPriceQuote
    >[1];
    const data = await pricingService.createPriceQuote(auth, body);
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function listOrdersHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const q = req.query as unknown as {
      outletId?: string;
      outletSlug?: string;
      lifecycleStatus?:
        | "draft"
        | "held"
        | "confirmed"
        | "completed"
        | "cancelled"
        | "voided";
      page?: number;
      limit?: number;
    };
    const result = await posOrderV2.listOrdersV2(auth, {
      ...(q.outletId !== undefined ? { outletId: q.outletId } : {}),
      ...(q.outletSlug !== undefined ? { outletSlug: q.outletSlug } : {}),
      ...(q.lifecycleStatus !== undefined
        ? { lifecycleStatus: q.lifecycleStatus }
        : {}),
      page: Number(q.page ?? 1),
      limit: Number(q.limit ?? 50),
    });
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getOrderDetailHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const data = await posOrderV2.getOrderDetailV2(auth, String(req.params.id));
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function createOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as Parameters<
      typeof posOrderV2.createOrderV2
    >[1];
    const idempotencyKey =
      req.header("idempotency-key") ?? req.header("Idempotency-Key");
    const result = await posOrderV2.createOrderV2(auth, body, idempotencyKey);
    res.status(result.status).json(result.data);
  } catch (error) {
    next(error);
  }
}

export async function updateOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as Parameters<
      typeof posOrderV2.updateOrderV2
    >[2];
    const data = await posOrderV2.updateOrderV2(
      auth,
      String(req.params.id),
      body,
    );
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function holdOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = (res.locals.validatedBody ?? {}) as Parameters<
      typeof posOrderV2.transitionOrderLifecycleV2
    >[3];
    const data = await posOrderV2.transitionOrderLifecycleV2(
      auth,
      String(req.params.id),
      "held",
      body,
    );
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function resumeOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = (res.locals.validatedBody ?? {}) as Parameters<
      typeof posOrderV2.transitionOrderLifecycleV2
    >[3];
    const data = await posOrderV2.transitionOrderLifecycleV2(
      auth,
      String(req.params.id),
      "draft",
      body,
    );
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function confirmOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = (res.locals.validatedBody ?? {}) as Parameters<
      typeof posOrderV2.transitionOrderLifecycleV2
    >[3];
    const data = await posOrderV2.transitionOrderLifecycleV2(
      auth,
      String(req.params.id),
      "confirmed",
      body,
    );
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function cancelOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = (res.locals.validatedBody ?? {}) as Parameters<
      typeof posOrderV2.transitionOrderLifecycleV2
    >[3];
    const data = await posOrderV2.transitionOrderLifecycleV2(
      auth,
      String(req.params.id),
      "cancelled",
      body,
    );
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function voidOrderHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const idOrSlug = String(req.params.id ?? req.params.slug);
    const body = res.locals.validatedBody as {
      reason: string;
      managerPin?: string;
      expectedVersion?: string;
    };
    const data = await posOrderV2.transitionOrderLifecycleV2(
      auth,
      idOrSlug,
      "voided",
      body,
    );
    res.status(200).json(data);
  } catch (error) {
    next(error);
  }
}

export async function payOrderHandler(
  _req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    await posOrderV2.blockUnverifiedSettlement();
  } catch (error) {
    next(error);
  }
}

export async function refundOrderHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const { reason } = res.locals.validatedBody as { reason: string };
    const data = await posService.refundOrder(auth, slug, reason);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listKdsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const outletSlug =
      typeof req.query.outletSlug === "string"
        ? req.query.outletSlug
        : undefined;
    const data = await posService.listKdsQueue(auth, outletSlug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function updateKdsStatusHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const { slug } = res.locals.validatedParams as { slug: string };
    const { status } = res.locals.validatedBody as {
      status: "open" | "preparing" | "ready";
    };
    const data = await posService.updateKdsStatus(auth, slug, status);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listTablesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const outletSlug =
      typeof req.query.outletSlug === "string"
        ? req.query.outletSlug
        : undefined;
    const data = await posService.listTables(auth, outletSlug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createTableHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      outletSlug?: string;
      name: string;
      capacity: number;
    };
    const data = await posService.createTable(auth, body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function getShiftHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const outletSlug =
      typeof req.query.outletSlug === "string"
        ? req.query.outletSlug
        : undefined;
    const data = await posService.getActiveShift(auth, outletSlug);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function openShiftHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      outletSlug?: string;
      openingFloat?: number;
      openingFloatPaisa?: string;
    };
    const openingFloat =
      body.openingFloat ??
      (body.openingFloatPaisa ? Number(BigInt(body.openingFloatPaisa) / 100n) : 0);
    const data = await posService.openShift(auth, {
      outletSlug: body.outletSlug,
      openingFloat,
    });
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function closeShiftHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as {
      countedCash?: number;
      countedCashPaisa?: string;
    };
    const countedCash =
      body.countedCash ??
      (body.countedCashPaisa ? Number(BigInt(body.countedCashPaisa) / 100n) : 0);
    const data = await posService.closeShift(auth, countedCash);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
