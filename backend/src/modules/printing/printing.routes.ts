import { Router, type Request, type Response } from "express";
import { paginationQuerySchema } from "@/common/pagination/index.js";
import { requireAuth, requireRoles, type AuthContext } from "@/middleware/auth.middleware.js";
import * as printingService from "./printing.service.js";
import { PrintPaperSize } from "./printing.types.js";

export const printingRouter = Router();
printingRouter.use(requireAuth);

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

printingRouter.get("/printing/capabilities", (_req: Request, res: Response) => {
  res.json({ success: true, data: printingService.getPrintingCapabilities() });
});

printingRouter.get(
  "/printing/jobs",
  requireRoles("owner", "admin", "manager", "cashier", "accountant"),
  async (req: Request, res: Response) => {
    const parsed = paginationQuerySchema.parse(req.query);
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const outletId = typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const result = await printingService.listPrintJobs(getAuth(res), {
      page: parsed.page,
      pageSize: parsed.pageSize ?? parsed.limit,
      search: parsed.search,
      status,
      outletId,
    });
    res.json({
      success: true,
      data: result.items,
      meta: { pagination: result.pagination },
    });
  },
);

printingRouter.post(
  "/printing/jobs/:id/reprint",
  requireRoles("owner", "admin", "manager", "cashier"),
  async (req: Request, res: Response) => {
    const reason = typeof req.body?.reason === "string" ? req.body.reason : undefined;
    const data = await printingService.reprintPrintJob(
      getAuth(res),
      String(req.params.id),
      reason,
    );
    res.json({ success: true, data });
  },
);

printingRouter.post(
  "/printing/routing/resolve",
  requireRoles("owner", "admin", "manager", "cashier", "waiter"),
  (req: Request, res: Response) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const rules = Array.isArray(req.body?.rules) ? req.body.rules : [];
    const data = printingService.resolveStationsForItems(items, rules);
    res.json({ success: true, data });
  },
);

printingRouter.post(
  "/printing/escpos/preview",
  requireRoles("owner", "admin", "manager", "cashier"),
  (req: Request, res: Response) => {
    const body = req.body as {
      documentRef?: string;
      isReprint?: boolean;
      openCashDrawer?: boolean;
      paperSize?: PrintPaperSize;
      lines?: string[];
      totalLine?: string;
    };
    const data = printingService.previewEscPosReceipt({
      documentRef: String(body.documentRef ?? "TEST-PRINT"),
      isReprint: Boolean(body.isReprint),
      ...(body.openCashDrawer !== undefined
        ? { openCashDrawer: Boolean(body.openCashDrawer) }
        : {}),
      ...(body.paperSize ? { paperSize: body.paperSize } : {}),
      lines: Array.isArray(body.lines) ? body.lines.map(String) : [],
      ...(body.totalLine ? { totalLine: String(body.totalLine) } : {}),
    });
    res.json({ success: true, data });
  },
);
