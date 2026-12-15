import { Router, type Request, type Response } from "express";
import {
  addMetadataSheet,
  addStyledSheet,
  collectPdfBuffer,
  createPdfDocument,
  createWorkbook,
  DocumentPaperSize,
  drawDocumentHeader,
  drawPdfTable,
  PDF_COLORS,
  sanitizeFilename,
} from "../../documents/index.js";
import { z } from "zod";
import { requireAuth, requireRoles, type AuthContext } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import { paisaStringSchema } from "@/modules/menu/schema/menu.schema.js";
import { OPERATIONS_ROLES } from "./constants/operations-roles.constant.js";
import * as kitchenService from "@/modules/kitchen/kitchen.service.js";
import * as receiptService from "@/modules/receipt/receipt.service.js";
import * as reportService from "@/modules/report/report.service.js";
import * as shiftService from "@/modules/shift/shift.service.js";
import * as tableService from "@/modules/table/table.service.js";

const uuidParam = z.object({ id: z.string().uuid() });

const openShiftV3Schema = z
  .object({
    outletId: z.string().uuid().optional(),
    registerId: z.string().uuid().optional(),
    openingFloatPaisa: paisaStringSchema,
  })
  .strict();

const cashMovementSchema = z
  .object({
    type: z.enum(["cash_in", "cash_out", "safe_drop"]),
    amountPaisa: paisaStringSchema,
    reason: z.string().trim().min(2).max(300),
    managerPin: z.string().regex(/^\d{4,6}$/).optional(),
  })
  .strict();

const closeShiftV3Schema = z
  .object({
    countedCashPaisa: paisaStringSchema,
    managerPin: z.string().regex(/^\d{4,6}$/).optional(),
  })
  .strict();

const updateKotStatusSchema = z
  .object({
    status: z.enum(["queued", "preparing", "ready", "served", "voided"]),
  })
  .strict();

const transferTableSchema = z
  .object({
    targetTableId: z.string().uuid(),
  })
  .strict();

const mergeTableSchema = z
  .object({
    secondaryTableId: z.string().uuid(),
  })
  .strict();

const reprintReceiptSchema = z
  .object({
    format: z.enum(["thermal_58mm", "thermal_80mm", "a4_pdf"]).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

function authCtx(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export const operationsRouter = Router();
operationsRouter.use(requireAuth);

// Shifts
operationsRouter.post(
  "/shifts/open",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.SHIFT_WRITE),
  validateRequest({ body: openShiftV3Schema }),
  async (req: Request, res: Response) => {
    const data = await shiftService.openShiftV3(authCtx(res), req.body);
    res.status(201).json(data);
  },
);

operationsRouter.post(
  "/shifts/:id/cash-movements",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.SHIFT_WRITE),
  validateRequest({ params: uuidParam, body: cashMovementSchema }),
  async (req: Request, res: Response) => {
    const data = await shiftService.recordCashMovement(
      authCtx(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json(data);
  },
);

operationsRouter.get(
  "/shifts/:id/summary",
  requireRoles(...OPERATIONS_ROLES.SHIFT_SUMMARY),
  validateRequest({ params: uuidParam }),
  async (req: Request, res: Response) => {
    const data = await shiftService.getShiftSummary(authCtx(res), String(req.params.id));
    res.status(200).json(data);
  },
);

operationsRouter.post(
  "/shifts/:id/close",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.SHIFT_WRITE),
  validateRequest({ params: uuidParam, body: closeShiftV3Schema }),
  async (req: Request, res: Response) => {
    const data = await shiftService.closeShiftV3(
      authCtx(res),
      String(req.params.id),
      req.body,
    );
    res.status(200).json(data);
  },
);

// Kitchen
operationsRouter.post(
  "/kitchen/orders/:id/tickets",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.KITCHEN_TICKET_CREATE),
  validateRequest({ params: uuidParam }),
  async (req: Request, res: Response) => {
    const data = await kitchenService.generateKitchenTicketForOrder(
      authCtx(res),
      String(req.params.id),
    );
    res.status(201).json(data);
  },
);

operationsRouter.get(
  "/kitchen/tickets",
  requireRoles(...OPERATIONS_ROLES.KITCHEN_ACCESS),
  async (req: Request, res: Response) => {
    const outletId =
      typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await kitchenService.listKitchenTickets(authCtx(res), outletId);
    res.status(200).json(data);
  },
);

operationsRouter.patch(
  "/kitchen/tickets/:id/status",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.KITCHEN_ACCESS),
  validateRequest({ params: uuidParam, body: updateKotStatusSchema }),
  async (req: Request, res: Response) => {
    const data = await kitchenService.updateKitchenTicketStatus(
      authCtx(res),
      String(req.params.id),
      req.body.status,
    );
    res.status(200).json(data);
  },
);

// Tables
operationsRouter.post(
  "/tables/:id/transfer",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.TABLE_TRANSFER),
  validateRequest({ params: uuidParam, body: transferTableSchema }),
  async (req: Request, res: Response) => {
    const data = await tableService.transferTableOrder(
      authCtx(res),
      String(req.params.id),
      req.body.targetTableId,
    );
    res.status(200).json(data);
  },
);

operationsRouter.post(
  "/tables/:id/merge",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.TABLE_MERGE),
  validateRequest({ params: uuidParam, body: mergeTableSchema }),
  async (req: Request, res: Response) => {
    const data = await tableService.mergeTables(
      authCtx(res),
      String(req.params.id),
      req.body.secondaryTableId,
    );
    res.status(200).json(data);
  },
);

// Receipts
operationsRouter.get(
  "/orders/:id/receipt",
  requireRoles(...OPERATIONS_ROLES.RECEIPT_READ),
  validateRequest({ params: uuidParam }),
  async (req: Request, res: Response) => {
    const data = await receiptService.getOrCreateOrderReceipt(
      authCtx(res),
      String(req.params.id),
    );
    res.status(200).json(data);
  },
);

operationsRouter.post(
  "/receipts/:id/reprint",
  requireActiveTenantWrite(),
  requireRoles(...OPERATIONS_ROLES.RECEIPT_REPRINT),
  validateRequest({ params: uuidParam, body: reprintReceiptSchema }),
  async (req: Request, res: Response) => {
    const data = await receiptService.reprintReceipt(
      authCtx(res),
      String(req.params.id),
      req.body,
    );
    res.status(200).json(data);
  },
);

// Reports
operationsRouter.get(
  "/reports/sales",
  requireRoles(...OPERATIONS_ROLES.REPORTS_READ),
  async (req: Request, res: Response) => {
    const outletId =
      typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await reportService.getSalesReport(authCtx(res), outletId);
    res.status(200).json(data);
  },
);

operationsRouter.get(
  "/reports/payments",
  requireRoles(...OPERATIONS_ROLES.REPORTS_READ),
  async (req: Request, res: Response) => {
    const outletId =
      typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await reportService.getPaymentsReport(authCtx(res), outletId);
    res.status(200).json(data);
  },
);

operationsRouter.get(
  "/reports/shifts",
  requireRoles(...OPERATIONS_ROLES.REPORTS_READ),
  async (req: Request, res: Response) => {
    const outletId =
      typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const data = await reportService.getShiftsReport(authCtx(res), outletId);
    res.status(200).json(data);
  },
);

operationsRouter.get(
  "/orders/:id/document",
  requireRoles(...OPERATIONS_ROLES.RECEIPT_READ),
  validateRequest({ params: uuidParam }),
  async (req: Request, res: Response) => {
    const paperSizeRaw =
      typeof req.query.paperSize === "string" ? req.query.paperSize : "A4";
    const paperSize = (
      ["A4", "A5", "58mm", "80mm"].includes(paperSizeRaw)
        ? paperSizeRaw
        : "A4"
    ) as DocumentPaperSize;
    const receipt = await receiptService.getOrCreateOrderReceipt(
      authCtx(res),
      String(req.params.id),
    );
    const snapshot = (receipt as { snapshot?: Record<string, unknown> }).snapshot ?? {};
    const orderNumber = String(snapshot.orderNumber ?? req.params.id);
    const outletName = String(snapshot.outletName ?? "Outlet");
    const totalPaisa = String(snapshot.totalPaisa ?? "0");
    const items = Array.isArray(snapshot.items)
      ? (snapshot.items as Array<Record<string, unknown>>)
      : [];

    const doc = createPdfDocument({
      paperSize,
      title: `Order ${orderNumber} Receipt`,
    });
    const bufferPromise = collectPdfBuffer(doc);
    drawDocumentHeader(doc, {
      brandName: outletName,
      subtitle: `Order ${orderNumber} · ${paperSize} Receipt`,
      documentTitle: `Sales Receipt #${orderNumber}`,
      status: String(snapshot.status ?? "issued"),
    });

    if (items.length > 0 && paperSize !== DocumentPaperSize.THERMAL_58MM) {
      drawPdfTable(
        doc,
        [
          { header: "Item", width: 220, value: (i) => String(i.name ?? "Item") },
          { header: "Qty", width: 55, align: "right", value: (i) => String(i.quantity ?? 1) },
          {
            header: "Total",
            width: 110,
            align: "right",
            value: (i) => `NPR ${(Number(i.lineTotalPaisa ?? 0) / 100).toFixed(2)}`,
          },
        ],
        items,
      );
    } else {
      for (const item of items) {
        doc
          .fontSize(8.5)
          .fillColor(PDF_COLORS.textPrimary)
          .text(
            `${String(item.name ?? "Item")} x${String(item.quantity ?? 1)} — NPR ${(Number(item.lineTotalPaisa ?? 0) / 100).toFixed(2)}`,
          );
      }
    }

    doc
      .fontSize(10.5)
      .fillColor(PDF_COLORS.heading)
      .text(`Grand Total: NPR ${(Number(totalPaisa) / 100).toFixed(2)}`);
    doc.end();

    const buffer = await bufferPromise;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${sanitizeFilename(`Order-${orderNumber}-${paperSize}.pdf`)}"`,
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.send(buffer);
  },
);

operationsRouter.get(
  "/reports/export",
  requireRoles(...OPERATIONS_ROLES.REPORTS_READ),
  async (req: Request, res: Response) => {
    const format = req.query.format === "pdf" ? "pdf" : "xlsx";
    const outletId =
      typeof req.query.outletId === "string" ? req.query.outletId : undefined;
    const auth = authCtx(res);

    const [sales, payments, shifts] = await Promise.all([
      reportService.getSalesReport(auth, outletId),
      reportService.getPaymentsReport(auth, outletId),
      reportService.getShiftsReport(auth, outletId),
    ]);

    if (format === "pdf") {
      const doc = createPdfDocument({
        paperSize: DocumentPaperSize.A4,
        title: "Brezza Operational Sales & Financial Report",
      });
      const bufferPromise = collectPdfBuffer(doc);
      drawDocumentHeader(doc, {
        brandName: "Brezza Café POS",
        subtitle: `Generated ${new Date().toISOString()} · Timezone: Asia/Kathmandu`,
        documentTitle: "Sales, Payments & Shift Report",
      });
      doc.fontSize(10).fillColor(PDF_COLORS.textPrimary);
      doc.text(`Sales Summary: ${JSON.stringify(sales).slice(0, 400)}`);
      doc.moveDown(0.5);
      doc.text(`Payments Summary: ${JSON.stringify(payments).slice(0, 400)}`);
      doc.moveDown(0.5);
      doc.text(`Shifts Summary: ${JSON.stringify(shifts).slice(0, 400)}`);
      doc.end();

      const buffer = await bufferPromise;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="Brezza-Operations-Report.pdf"`,
      );
      res.setHeader("Cache-Control", "private, no-store");
      res.send(buffer);
      return;
    }

    const wb = createWorkbook("Brezza Café POS");
    addStyledSheet(wb, {
      name: "01 Summary",
      title: "Brezza Operational Report Summary",
      columns: [
        { header: "Section", key: "section", width: 22, value: (r) => r.section },
        { header: "Snapshot", key: "data", width: 64, value: (r) => r.data },
      ],
      rows: [
        { section: "Sales", data: JSON.stringify(sales) },
        { section: "Payments", data: JSON.stringify(payments) },
        { section: "Shifts", data: JSON.stringify(shifts) },
      ],
    });
    addMetadataSheet(wb, {
      "Report Name": "Brezza Operational Report",
      "Outlet Scope": outletId ?? "All Authorized Outlets",
      Currency: "NPR",
      Timezone: "Asia/Kathmandu",
      "Generated At": new Date().toISOString(),
    });
    const buffer = Buffer.from(await wb.xlsx.writeBuffer());
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="Brezza-Operations-Report.xlsx"`,
    );
    res.setHeader("Cache-Control", "private, no-store");
    res.send(buffer);
  },
);
