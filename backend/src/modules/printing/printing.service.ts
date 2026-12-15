import type { Prisma } from "../../../generated/prisma/client.js";
import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as receiptService from "@/modules/receipt/receipt.service.js";
import { buildEscPosBuffer } from "./adapters/escpos.adapter.js";
import { resolveKitchenStationRouting } from "./routing/station-routing.service.js";
import {
  PrinterConnectionType,
  PrintPaperSize,
  type PrintStationRule,
  type RoutableOrderItem,
} from "./printing.types.js";

export async function listPrintJobs(
  auth: AuthContext,
  query: {
    page?: number | undefined;
    pageSize?: number | undefined;
    search?: string | undefined;
    status?: string | undefined;
    outletId?: string | undefined;
  },
) {
  const { page, pageSize, skip, take } = parseOffsetPagination(query);
  const search = normalizeSearchText(query.search);

  const where: Prisma.PrintJobWhereInput = {
    tenantId: auth.tenantId,
    ...(query.outletId ? { outletId: query.outletId } : {}),
    ...(query.status && query.status !== "all"
      ? {
          status: query.status as Exclude<
            Prisma.PrintJobWhereInput["status"],
            undefined
          >,
        }
      : {}),
    ...(search
      ? {
          OR: [
            {
              receipt: {
                receiptNumber: { contains: search, mode: "insensitive" },
              },
            },
            { reason: { contains: search, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [rows, totalItems] = await withTenantTx(auth, (tx) =>
    Promise.all([
      tx.printJob.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { printJobId: "asc" }],
        skip,
        take,
        include: {
          outlet: { select: { name: true } },
          receipt: { select: { receiptNumber: true, orderId: true } },
        },
      }),
      tx.printJob.count({ where }),
    ]),
  );

  return {
    items: rows.map((row) => ({
      printJobId: row.printJobId,
      outletId: row.outletId,
      outletName: row.outlet.name,
      receiptId: row.receiptId,
      receiptNumber: row.receipt.receiptNumber,
      orderId: row.receipt.orderId,
      format: row.format,
      status: row.status,
      isReprint: row.isReprint,
      reason: row.reason,
      createdAt: row.createdAt.toISOString(),
    })),
    pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
  };
}

export async function reprintPrintJob(
  auth: AuthContext,
  printJobId: string,
  reason?: string,
) {
  const existing = await withTenantTx(auth, (tx) =>
    tx.printJob.findFirst({
      where: { tenantId: auth.tenantId, printJobId },
    }),
  );
  if (!existing) {
    throw new AppError("Print job not found", 404, "PRINT_JOB_NOT_FOUND");
  }

  return receiptService.reprintReceipt(auth, existing.receiptId, {
    format: existing.format,
    ...(reason ? { reason } : {}),
  });
}

export function previewEscPosReceipt(input: {
  documentRef: string;
  isReprint: boolean;
  openCashDrawer?: boolean;
  paperSize?: PrintPaperSize;
  lines: string[];
  totalLine?: string;
}) {
  const columns = input.paperSize === PrintPaperSize.THERMAL_58MM ? 32 : 42;
  const buf = buildEscPosBuffer(
    {
      documentType: "receipt",
      documentRef: input.documentRef,
      isReprint: input.isReprint,
      ...(input.openCashDrawer !== undefined
        ? { openCashDrawer: input.openCashDrawer }
        : {}),
      lines: input.lines,
      ...(input.totalLine !== undefined ? { totalLine: input.totalLine } : {}),
    },
    { columns },
  );
  return {
    encoding: "base64",
    byteLength: buf.byteLength,
    payloadBase64: buf.toString("base64"),
  };
}

export function resolveStationsForItems(
  items: RoutableOrderItem[],
  rules: PrintStationRule[],
) {
  return resolveKitchenStationRouting(items, rules);
}

export function getPrintingCapabilities() {
  return {
    adapters: [
      {
        connectionType: PrinterConnectionType.BROWSER_PDF,
        status: "available",
        paperSizes: [
          PrintPaperSize.A4,
          PrintPaperSize.A5,
          PrintPaperSize.THERMAL_80MM,
          PrintPaperSize.THERMAL_58MM,
        ],
      },
      {
        connectionType: PrinterConnectionType.ESCPOS_BRIDGE,
        status: "payload_ready_hardware_external",
        paperSizes: [PrintPaperSize.THERMAL_80MM, PrintPaperSize.THERMAL_58MM],
      },
    ],
    physicalHardwareAttached: false,
  };
}
