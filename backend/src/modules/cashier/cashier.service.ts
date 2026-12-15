import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as shiftService from "@/modules/shift/shift.service.js";
import {
  addMetadataSheet,
  addStyledSheet,
  collectPdfBuffer,
  createPdfDocument,
  createWorkbook,
  DocumentPaperSize,
  drawDocumentHeader,
  drawPdfTable,
} from "../../documents/index.js";

function getNepalBusinessDayRangeUtc(now = new Date()): {
  businessDate: string;
  startUtc: Date;
  endUtc: Date;
} {
  const offsetMs = 345 * 60 * 1000;
  const local = new Date(now.getTime() + offsetMs);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const day = local.getUTCDate();
  const startUtc = new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - offsetMs);
  const endUtc = new Date(startUtc.getTime() + 24 * 60 * 60 * 1000);
  const businessDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { businessDate, startUtc, endUtc };
}

export async function getCashierDashboard(
  auth: AuthContext,
  requestedOutletId?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const effectiveOutletId = resolveScopedOutletId(auth, requestedOutletId);
    const { businessDate, startUtc, endUtc } = getNepalBusinessDayRangeUtc();

    const outlet = effectiveOutletId
      ? await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId, outletId: effectiveOutletId },
          select: { outletId: true, name: true, slug: true },
        })
      : await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId },
          orderBy: { createdAt: "asc" },
          select: { outletId: true, name: true, slug: true },
        });

    const outletFilter = outlet ? { outletId: outlet.outletId } : {};

    const activeShift = await tx.shift.findFirst({
      where: {
        tenantId: auth.tenantId,
        ...outletFilter,
        userId: auth.userId,
        closedAt: null,
      },
      orderBy: { openedAt: "desc" },
      select: {
        shiftId: true,
        slug: true,
        outletId: true,
        registerId: true,
        openingFloatPaisa: true,
        openedAt: true,
      },
    });

    const shiftSummary = activeShift
      ? await shiftService.getShiftSummary(auth, activeShift.shiftId)
      : null;

    const shiftWindowStart = activeShift ? activeShift.openedAt : startUtc;

    const [
      shiftOrders,
      heldOrdersCount,
      pendingPayments,
      failedPrintJobsCount,
      openSyncConflictsCount,
      recentOrders,
    ] = await Promise.all([
      tx.cafeOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          createdById: auth.userId,
          status: "paid",
          paidAt: { gte: shiftWindowStart, lt: endUtc },
        },
        select: {
          totalPaisa: true,
          paymentMethod: true,
        },
      }),
      tx.cafeOrder.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          lifecycleStatus: "held",
        },
      }),
      tx.paymentIntent.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["created", "initiating", "pending", "unknown"] },
        },
        select: { requestedPaisa: true },
      }),
      tx.printJob.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: "failed",
        },
      }),
      tx.syncConflict.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: "open",
        },
      }),
      tx.cafeOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          orderId: true,
          orderNumber: true,
          orderType: true,
          status: true,
          lifecycleStatus: true,
          paymentMethod: true,
          totalPaisa: true,
          createdAt: true,
        },
      }),
    ]);

    let shiftSalesPaisa = 0n;
    let cashCollectionsPaisa = 0n;
    let digitalCollectionsPaisa = 0n;

    for (const o of shiftOrders) {
      shiftSalesPaisa += o.totalPaisa;
      if (o.paymentMethod === "cash") {
        cashCollectionsPaisa += o.totalPaisa;
      } else if (o.paymentMethod) {
        digitalCollectionsPaisa += o.totalPaisa;
      }
    }

    let pendingPaymentPaisa = 0n;
    for (const p of pendingPayments) {
      pendingPaymentPaisa += p.requestedPaisa;
    }

    const alerts: Array<{
      id: string;
      severity: "warning" | "critical" | "info";
      title: string;
      detail: string;
      targetRoute: string;
    }> = [];

    if (!activeShift) {
      alerts.push({
        id: "no-open-shift",
        severity: "warning",
        title: "No open cash shift",
        detail: "Open a register shift with an opening float before collecting cash.",
        targetRoute: "/cashier/register",
      });
    }
    if (pendingPayments.length > 0) {
      alerts.push({
        id: "pending-payments",
        severity: "warning",
        title: `${pendingPayments.length} pending digital payment(s)`,
        detail: "Verify or recover pending digital payment intents before closing shift.",
        targetRoute: "/pos/terminal",
      });
    }
    if (failedPrintJobsCount > 0) {
      alerts.push({
        id: "failed-prints",
        severity: "critical",
        title: `${failedPrintJobsCount} failed print job(s)`,
        detail: "Review failed receipt prints in the Print Queue.",
        targetRoute: "/printing/queue",
      });
    }
    if (openSyncConflictsCount > 0) {
      alerts.push({
        id: "sync-conflicts",
        severity: "critical",
        title: `${openSyncConflictsCount} offline sync conflict(s)`,
        detail: "Escalate or resolve quarantined offline transactions.",
        targetRoute: "/pos/terminal",
      });
    }

    return {
      businessDate,
      outlet,
      activeShift: activeShift
        ? {
            shiftId: activeShift.shiftId,
            slug: activeShift.slug,
            openedAt: activeShift.openedAt.toISOString(),
            openingFloatPaisa: activeShift.openingFloatPaisa.toString(),
            expectedCashPaisa:
              shiftSummary?.expectedCashPaisa ??
              activeShift.openingFloatPaisa.toString(),
            cashInPaisa: shiftSummary?.cashInPaisa ?? "0",
            cashOutPaisa: shiftSummary?.cashOutPaisa ?? "0",
            cashRefundsPaisa: shiftSummary?.cashRefundsPaisa ?? "0",
          }
        : null,
      kpis: {
        shiftSalesPaisa: shiftSalesPaisa.toString(),
        completedOrders: shiftOrders.length,
        cashCollectionsPaisa: cashCollectionsPaisa.toString(),
        digitalCollectionsPaisa: digitalCollectionsPaisa.toString(),
        pendingPaymentPaisa: pendingPaymentPaisa.toString(),
        expectedCashPaisa:
          shiftSummary?.expectedCashPaisa ??
          (activeShift ? activeShift.openingFloatPaisa.toString() : "0"),
        heldOrdersCount,
        failedPrintJobsCount,
      },
      recentOrders: recentOrders.map((o) => ({
        orderId: o.orderId,
        orderNumber: o.orderNumber,
        orderType: o.orderType,
        status: o.status,
        lifecycleStatus: o.lifecycleStatus,
        paymentMethod: o.paymentMethod,
        totalPaisa: o.totalPaisa.toString(),
        createdAt: o.createdAt.toISOString(),
      })),
      alerts,
    };
  });
}

export async function getCashierRegister(
  auth: AuthContext,
  requestedOutletId?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const effectiveOutletId = resolveScopedOutletId(auth, requestedOutletId);

    const outlet = effectiveOutletId
      ? await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId, outletId: effectiveOutletId },
          select: { outletId: true, name: true, slug: true },
        })
      : await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId },
          orderBy: { createdAt: "asc" },
          select: { outletId: true, name: true, slug: true },
        });

    const outletFilter = outlet ? { outletId: outlet.outletId } : {};

    const [activeShift, registers, recentShifts] = await Promise.all([
      tx.shift.findFirst({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          userId: auth.userId,
          closedAt: null,
        },
        orderBy: { openedAt: "desc" },
        select: {
          shiftId: true,
          slug: true,
          registerId: true,
          openingFloatPaisa: true,
          openedAt: true,
        },
      }),
      tx.cashRegister.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          isActive: true,
        },
        orderBy: { name: "asc" },
        select: { registerId: true, name: true, deviceId: true },
      }),
      tx.shift.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          userId: auth.userId,
          closedAt: { not: null },
        },
        orderBy: { closedAt: "desc" },
        take: 10,
        select: {
          shiftId: true,
          slug: true,
          openingFloatPaisa: true,
          expectedCashPaisa: true,
          countedCashPaisa: true,
          variancePaisa: true,
          openedAt: true,
          closedAt: true,
        },
      }),
    ]);

    const summary = activeShift
      ? await shiftService.getShiftSummary(auth, activeShift.shiftId)
      : null;

    const movements = activeShift
      ? await tx.cashMovement.findMany({
          where: { tenantId: auth.tenantId, shiftId: activeShift.shiftId },
          orderBy: { createdAt: "desc" },
          take: 50,
          select: {
            movementId: true,
            type: true,
            amountPaisa: true,
            reason: true,
            createdAt: true,
          },
        })
      : [];

    return {
      outlet,
      activeShift: activeShift
        ? {
            shiftId: activeShift.shiftId,
            slug: activeShift.slug,
            registerId: activeShift.registerId,
            openedAt: activeShift.openedAt.toISOString(),
            openingFloatPaisa: activeShift.openingFloatPaisa.toString(),
            summary,
          }
        : null,
      registers,
      movements: movements.map((m) => ({
        movementId: m.movementId,
        type: m.type,
        amountPaisa: m.amountPaisa.toString(),
        reason: m.reason,
        createdAt: m.createdAt.toISOString(),
      })),
      recentShifts: recentShifts.map((s) => ({
        shiftId: s.shiftId,
        slug: s.slug,
        openingFloatPaisa: s.openingFloatPaisa.toString(),
        expectedCashPaisa: (s.expectedCashPaisa ?? 0n).toString(),
        countedCashPaisa: (s.countedCashPaisa ?? 0n).toString(),
        variancePaisa: (s.variancePaisa ?? 0n).toString(),
        openedAt: s.openedAt.toISOString(),
        closedAt: s.closedAt?.toISOString() ?? null,
      })),
    };
  });
}

export async function exportCashierShiftPdf(
  auth: AuthContext,
  requestedOutletId?: string,
): Promise<Buffer> {
  const dash = await getCashierDashboard(auth, requestedOutletId);

  const doc = createPdfDocument({
    paperSize: DocumentPaperSize.A4,
    title: "Brezza Cashier Shift Summary",
  });
  const bufferPromise = collectPdfBuffer(doc);

  drawDocumentHeader(doc, {
    brandName: "Brezza Café POS",
    subtitle: `Business Date: ${dash.businessDate} · Outlet: ${dash.outlet?.name ?? "Assigned Outlet"}`,
    documentTitle: "Cashier Shift & Register Summary",
  });

  const formatNpr = (paisaStr: string) =>
    `NPR ${(Number(paisaStr) / 100).toLocaleString("en-NP", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  drawPdfTable(
    doc,
    [
      { header: "Shift Metric", width: 290, value: (r) => r[0] ?? "" },
      { header: "Value", width: 205, align: "right", value: (r) => r[1] ?? "" },
    ],
    [
      ["Shift Status", dash.activeShift ? `Open (${dash.activeShift.slug})` : "Closed / None"],
      ["Opening Float", formatNpr(dash.activeShift?.openingFloatPaisa ?? "0")],
      ["Shift Sales", formatNpr(dash.kpis.shiftSalesPaisa)],
      ["Completed Orders", String(dash.kpis.completedOrders)],
      ["Cash Collections", formatNpr(dash.kpis.cashCollectionsPaisa)],
      ["Digital Collections", formatNpr(dash.kpis.digitalCollectionsPaisa)],
      ["Pending Payments", formatNpr(dash.kpis.pendingPaymentPaisa)],
      ["Expected Register Cash", formatNpr(dash.kpis.expectedCashPaisa)],
    ],
  );

  doc.end();
  return bufferPromise;
}

export async function exportCashierShiftXlsx(
  auth: AuthContext,
  requestedOutletId?: string,
): Promise<Buffer> {
  const dash = await getCashierDashboard(auth, requestedOutletId);

  const wb = createWorkbook("Brezza Cashier Shift");
  addMetadataSheet(wb, {
    "Report Name": "Cashier Shift & Register Summary",
    "Business Date": dash.businessDate,
    Outlet: dash.outlet?.name ?? "Assigned Outlet",
    Cashier: auth.userId,
  });

  addStyledSheet(wb, {
    name: "Shift Summary",
    title: "Cashier Shift Summary",
    columns: [
      { header: "Metric", key: "metric", width: 32, value: (r) => r.metric },
      { header: "Value", key: "value", width: 26, value: (r) => r.value },
    ],
    rows: [
      { metric: "Shift Status", value: dash.activeShift ? "Open" : "Closed / None" },
      { metric: "Opening Float (NPR)", value: (Number(dash.activeShift?.openingFloatPaisa ?? "0") / 100).toFixed(2) },
      { metric: "Shift Sales (NPR)", value: (Number(dash.kpis.shiftSalesPaisa) / 100).toFixed(2) },
      { metric: "Completed Orders", value: String(dash.kpis.completedOrders) },
      { metric: "Cash Collections (NPR)", value: (Number(dash.kpis.cashCollectionsPaisa) / 100).toFixed(2) },
      { metric: "Digital Collections (NPR)", value: (Number(dash.kpis.digitalCollectionsPaisa) / 100).toFixed(2) },
      { metric: "Expected Cash (NPR)", value: (Number(dash.kpis.expectedCashPaisa) / 100).toFixed(2) },
    ],
  });

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
