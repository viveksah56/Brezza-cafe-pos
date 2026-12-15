import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import * as expenseService from "@/modules/expense/services/expense.service.js";
import * as inventoryService from "@/modules/inventory/services/inventory.service.js";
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
} from "../../documents/index.js";

/**
 * Delegated manager approval limits in integer paisa.
 * Owners and tenant admins are not capped by manager delegation limits.
 */
export const MANAGER_APPROVAL_LIMITS_PAISA = {
  expense: 500_000n, // NPR 5,000
  purchase_order: 2_500_000n, // NPR 25,000
} as const;

function getNepalBusinessDayRangeUtc(now = new Date()): {
  businessDate: string;
  startUtc: Date;
  endUtc: Date;
} {
  // Asia/Kathmandu is fixed at UTC+05:45 (345 minutes)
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

function isDelegatedManagerRole(auth: AuthContext): boolean {
  return auth.role === "manager" || auth.role === "branch_manager";
}

export async function getManagerOutlets(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const scopedOutletId = resolveScopedOutletId(auth, undefined);
    const outlets = await tx.outlet.findMany({
      where: {
        tenantId: auth.tenantId,
        ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      },
      orderBy: { name: "asc" },
      select: {
        outletId: true,
        slug: true,
        name: true,
        address: true,
        vatRateBp: true,
        serviceChargeBp: true,
      },
    });

    const { startUtc, endUtc } = getNepalBusinessDayRangeUtc();
    const outletIds = outlets.map((o) => o.outletId);

    const [openOrdersByOutlet, openShiftsByOutlet, lowStockByOutlet] =
      outletIds.length === 0
        ? [[], [], []]
        : await Promise.all([
            tx.cafeOrder.groupBy({
              by: ["outletId"],
              where: {
                tenantId: auth.tenantId,
                outletId: { in: outletIds },
                status: { in: ["open", "preparing", "ready"] },
              },
              _count: true,
            }),
            tx.shift.groupBy({
              by: ["outletId"],
              where: {
                tenantId: auth.tenantId,
                outletId: { in: outletIds },
                closedAt: null,
              },
              _count: true,
            }),
            tx.inventoryAlert.groupBy({
              by: ["outletId"],
              where: {
                tenantId: auth.tenantId,
                outletId: { in: outletIds },
                status: "open",
              },
              _count: true,
            }),
          ]);

    const todayPaidByOutlet =
      outletIds.length === 0
        ? []
        : await tx.cafeOrder.groupBy({
            by: ["outletId"],
            where: {
              tenantId: auth.tenantId,
              outletId: { in: outletIds },
              status: "paid",
              paidAt: { gte: startUtc, lt: endUtc },
            },
            _sum: { totalPaisa: true },
            _count: { orderId: true },
          });

    const openOrdersMap = new Map(openOrdersByOutlet.map((r) => [r.outletId, r._count]));
    const openShiftsMap = new Map(openShiftsByOutlet.map((r) => [r.outletId, r._count]));
    const lowStockMap = new Map(lowStockByOutlet.map((r) => [r.outletId, r._count]));
    const paidMap = new Map(
      todayPaidByOutlet.map((r) => [
        r.outletId,
        {
          netSalesPaisa: (r._sum.totalPaisa ?? 0n).toString(),
          completedOrders: r._count.orderId,
        },
      ]),
    );

    return outlets.map((o) => ({
      ...o,
      openOrders: openOrdersMap.get(o.outletId) ?? 0,
      openShifts: openShiftsMap.get(o.outletId) ?? 0,
      lowStockAlerts: lowStockMap.get(o.outletId) ?? 0,
      todayNetSalesPaisa: paidMap.get(o.outletId)?.netSalesPaisa ?? "0",
      todayCompletedOrders: paidMap.get(o.outletId)?.completedOrders ?? 0,
    }));
  });
}

export async function getManagerDashboard(
  auth: AuthContext,
  requestedOutletId?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const effectiveOutletId = resolveScopedOutletId(auth, requestedOutletId);
    const { businessDate, startUtc, endUtc } = getNepalBusinessDayRangeUtc();

    const outletFilter = effectiveOutletId ? { outletId: effectiveOutletId } : {};

    const [
      outlets,
      paidOrders,
      activeOrderCount,
      settledPayments,
      tables,
      kitchenTickets,
      openShifts,
      lowStockAlerts,
      pendingExpensesCount,
      pendingPoCount,
      cashDiscrepancyCount,
      failedPrintJobsCount,
      openSyncConflictsCount,
    ] = await Promise.all([
      tx.outlet.findMany({
        where: {
          tenantId: auth.tenantId,
          ...(auth.assignedOutletId ? { outletId: auth.assignedOutletId } : {}),
        },
        orderBy: { name: "asc" },
        select: { outletId: true, name: true, slug: true },
      }),
      tx.cafeOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: "paid",
          paidAt: { gte: startUtc, lt: endUtc },
        },
        select: {
          totalPaisa: true,
          paidAt: true,
        },
      }),
      tx.cafeOrder.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["open", "preparing", "ready"] },
        },
      }),
      tx.payment.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          settledAt: { gte: startUtc, lt: endUtc },
        },
        select: {
          provider: true,
          amountPaisa: true,
        },
      }),
      tx.cafeTable.findMany({
        where: { tenantId: auth.tenantId, ...outletFilter },
        select: { status: true },
      }),
      tx.kitchenTicket.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["queued", "preparing", "ready"] },
        },
        select: { status: true },
      }),
      tx.shift.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          closedAt: null,
        },
        orderBy: { openedAt: "desc" },
        take: 25,
        select: {
          shiftId: true,
          slug: true,
          openedAt: true,
          openingFloatPaisa: true,
          outlet: { select: { outletId: true, name: true } },
          user: { select: { userId: true, name: true, role: true } },
        },
      }),
      tx.inventoryAlert.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "open" },
      }),
      tx.expense.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "draft" },
      }),
      tx.purchaseOrder.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "draft" },
      }),
      tx.shift.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          closedAt: { not: null },
          variancePaisa: { not: 0n },
        },
      }),
      tx.printJob.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "failed" },
      }),
      tx.syncConflict.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "open" },
      }),
    ]);

    let netSalesPaisa = 0n;
    const hourlyBuckets = new Map<number, { salesPaisa: bigint; orders: number }>();
    const offsetMs = 345 * 60 * 1000;

    for (const order of paidOrders) {
      netSalesPaisa += order.totalPaisa;
      if (order.paidAt) {
        const localHour = new Date(order.paidAt.getTime() + offsetMs).getUTCHours();
        const current = hourlyBuckets.get(localHour) ?? { salesPaisa: 0n, orders: 0 };
        current.salesPaisa += order.totalPaisa;
        current.orders += 1;
        hourlyBuckets.set(localHour, current);
      }
    }

    const completedOrderCount = paidOrders.length;
    const averageBillPaisa =
      completedOrderCount > 0 ? netSalesPaisa / BigInt(completedOrderCount) : 0n;

    let cashCollectedPaisa = 0n;
    const paymentByMethodMap = new Map<string, bigint>();
    for (const p of settledPayments) {
      paymentByMethodMap.set(
        p.provider,
        (paymentByMethodMap.get(p.provider) ?? 0n) + p.amountPaisa,
      );
      if (p.provider === "cash") {
        cashCollectedPaisa += p.amountPaisa;
      }
    }

    const occupiedTables = tables.filter((t) => t.status !== "available").length;
    const preparingOrders = kitchenTickets.filter(
      (k) => k.status === "queued" || k.status === "preparing",
    ).length;
    const readyOrders = kitchenTickets.filter((k) => k.status === "ready").length;
    const totalPendingApprovals = pendingExpensesCount + pendingPoCount;

    const alerts: Array<{
      id: string;
      category: string;
      severity: "critical" | "warning" | "info";
      title: string;
      detail: string;
      targetRoute: string;
    }> = [];

    if (totalPendingApprovals > 0) {
      alerts.push({
        id: "pending-approvals",
        category: "Approvals",
        severity: "warning",
        title: `${totalPendingApprovals} pending approval request(s)`,
        detail: `${pendingExpensesCount} expense(s) and ${pendingPoCount} purchase order(s) awaiting review.`,
        targetRoute: "/manager/approvals",
      });
    }
    if (lowStockAlerts > 0) {
      alerts.push({
        id: "low-stock",
        category: "Inventory",
        severity: "warning",
        title: `${lowStockAlerts} low-stock ingredient alert(s)`,
        detail: "Review stock levels and create purchase orders before service impact.",
        targetRoute: "/inventory",
      });
    }
    if (failedPrintJobsCount > 0) {
      alerts.push({
        id: "failed-prints",
        category: "Printing",
        severity: "critical",
        title: `${failedPrintJobsCount} failed print job(s)`,
        detail: "Inspect failed receipt or KOT print jobs in the Print Queue.",
        targetRoute: "/printing/queue",
      });
    }
    if (openSyncConflictsCount > 0) {
      alerts.push({
        id: "sync-conflicts",
        category: "Sync",
        severity: "critical",
        title: `${openSyncConflictsCount} open offline sync conflict(s)`,
        detail: "Review quarantined offline transactions requiring manager reconciliation.",
        targetRoute: "/audit",
      });
    }
    if (cashDiscrepancyCount > 0) {
      alerts.push({
        id: "cash-discrepancies",
        category: "Cash & Shifts",
        severity: "info",
        title: `${cashDiscrepancyCount} closed shift(s) with cash variance`,
        detail: "Inspect expected vs counted cash variance in Reports & Approval Centre.",
        targetRoute: "/manager/approvals",
      });
    }

    return {
      businessDate,
      refreshedAt: new Date().toISOString(),
      outletScope: effectiveOutletId ?? "all_authorized_outlets",
      authorizedOutlets: outlets,
      approvalLimitsPaisa: {
        expense: isDelegatedManagerRole(auth)
          ? MANAGER_APPROVAL_LIMITS_PAISA.expense.toString()
          : null,
        purchaseOrder: isDelegatedManagerRole(auth)
          ? MANAGER_APPROVAL_LIMITS_PAISA.purchase_order.toString()
          : null,
      },
      sales: {
        netSalesPaisa: netSalesPaisa.toString(),
        completedOrderCount,
        averageBillPaisa: averageBillPaisa.toString(),
        cashCollectedPaisa: cashCollectedPaisa.toString(),
      },
      operations: {
        activeOrders: activeOrderCount,
        preparingOrders,
        readyOrders,
        occupiedTables,
        totalTables: tables.length,
        openShifts: openShifts.length,
        failedPrintJobs: failedPrintJobsCount,
        openSyncConflicts: openSyncConflictsCount,
      },
      inventory: {
        lowStockItems: lowStockAlerts,
        pendingPurchaseOrders: pendingPoCount,
      },
      approvals: {
        pendingExpenses: pendingExpensesCount,
        pendingPurchaseOrders: pendingPoCount,
        cashDiscrepancyShifts: cashDiscrepancyCount,
        pendingCount: totalPendingApprovals,
      },
      staffOnDuty: openShifts.map((s) => ({
        shiftId: s.shiftId,
        shiftSlug: s.slug,
        userId: s.user.userId,
        name: s.user.name,
        role: s.user.role,
        outletId: s.outlet.outletId,
        outletName: s.outlet.name,
        openedAt: s.openedAt.toISOString(),
        openingFloatPaisa: s.openingFloatPaisa.toString(),
      })),
      hourlySales: Array.from(hourlyBuckets.entries())
        .sort(([a], [b]) => a - b)
        .map(([hour, data]) => ({
          hour: `${String(hour).padStart(2, "0")}:00`,
          salesPaisa: data.salesPaisa.toString(),
          orders: data.orders,
        })),
      paymentBreakdown: Array.from(paymentByMethodMap.entries()).map(
        ([method, amountPaisa]) => ({
          method,
          amountPaisa: amountPaisa.toString(),
        }),
      ),
      alerts,
    };
  });
}

export async function getManagerOperations(
  auth: AuthContext,
  requestedOutletId?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const effectiveOutletId = resolveScopedOutletId(auth, requestedOutletId);
    const { businessDate } = getNepalBusinessDayRangeUtc();
    const outletFilter = effectiveOutletId ? { outletId: effectiveOutletId } : {};

    const [
      openOrdersCount,
      activeKitchenTicketsCount,
      openShiftsCount,
      pendingPaymentsCount,
      failedPrintJobsCount,
      openSyncConflictsCount,
      lowStockCount,
      pendingExpensesCount,
      pendingPoCount,
      cashDiscrepanciesCount,
    ] = await Promise.all([
      tx.cafeOrder.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["open", "preparing", "ready"] },
        },
      }),
      tx.kitchenTicket.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["queued", "preparing", "ready"] },
        },
      }),
      tx.shift.count({
        where: { tenantId: auth.tenantId, ...outletFilter, closedAt: null },
      }),
      tx.paymentIntent.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: ["created", "initiating", "pending", "unknown"] },
        },
      }),
      tx.printJob.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "failed" },
      }),
      tx.syncConflict.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "open" },
      }),
      tx.inventoryAlert.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "open" },
      }),
      tx.expense.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "draft" },
      }),
      tx.purchaseOrder.count({
        where: { tenantId: auth.tenantId, ...outletFilter, status: "draft" },
      }),
      tx.shift.count({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          closedAt: { not: null },
          variancePaisa: { not: 0n },
        },
      }),
    ]);

    const checks = [
      {
        key: "open_orders",
        label: "Active / Open Orders",
        count: openOrdersCount,
        ready: openOrdersCount === 0,
        targetRoute: "/pos/terminal",
      },
      {
        key: "kitchen_tickets",
        label: "Active Kitchen Tickets",
        count: activeKitchenTicketsCount,
        ready: activeKitchenTicketsCount === 0,
        targetRoute: "/pos/kds",
      },
      {
        key: "open_shifts",
        label: "Open Cash Registers / Shifts",
        count: openShiftsCount,
        ready: openShiftsCount === 0,
        targetRoute: "/reports",
      },
      {
        key: "pending_payments",
        label: "Pending Payment Verifications",
        count: pendingPaymentsCount,
        ready: pendingPaymentsCount === 0,
        targetRoute: "/finance",
      },
      {
        key: "failed_prints",
        label: "Failed Print Jobs",
        count: failedPrintJobsCount,
        ready: failedPrintJobsCount === 0,
        targetRoute: "/printing/queue",
      },
      {
        key: "sync_conflicts",
        label: "Open Offline Sync Conflicts",
        count: openSyncConflictsCount,
        ready: openSyncConflictsCount === 0,
        targetRoute: "/audit",
      },
      {
        key: "pending_approvals",
        label: "Pending Expense & Purchase Approvals",
        count: pendingExpensesCount + pendingPoCount,
        ready: pendingExpensesCount + pendingPoCount === 0,
        targetRoute: "/manager/approvals",
      },
      {
        key: "low_stock",
        label: "Open Low-Stock Alerts",
        count: lowStockCount,
        ready: lowStockCount === 0,
        targetRoute: "/inventory",
      },
    ];

    const closingReady =
      openOrdersCount === 0 &&
      activeKitchenTicketsCount === 0 &&
      openShiftsCount === 0 &&
      pendingPaymentsCount === 0 &&
      openSyncConflictsCount === 0;

    return {
      businessDate,
      outletScope: effectiveOutletId ?? "all_authorized_outlets",
      closingReady,
      cashDiscrepanciesCount,
      checks,
    };
  });
}

export async function listManagerApprovals(
  auth: AuthContext,
  requestedOutletId?: string,
  statusFilter: "pending" | "history" | "all" = "pending",
) {
  return withTenantTx(auth, async (tx) => {
    const effectiveOutletId = resolveScopedOutletId(auth, requestedOutletId);
    const outletFilter = effectiveOutletId ? { outletId: effectiveOutletId } : {};

    const expenseStatuses =
      statusFilter === "pending"
        ? (["draft"] as const)
        : statusFilter === "history"
          ? (["approved", "rejected", "paid"] as const)
          : (["draft", "approved", "rejected", "paid"] as const);

    const poStatuses =
      statusFilter === "pending"
        ? (["draft"] as const)
        : statusFilter === "history"
          ? (["approved", "received", "cancelled"] as const)
          : (["draft", "approved", "received", "cancelled"] as const);

    const [expenses, purchaseOrders, varianceShifts] = await Promise.all([
      tx.expense.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: [...expenseStatuses] },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          expenseId: true,
          slug: true,
          description: true,
          amountPaisa: true,
          status: true,
          createdAt: true,
          createdById: true,
          outlet: { select: { outletId: true, name: true } },
          category: { select: { name: true } },
          createdBy: { select: { userId: true, name: true, role: true } },
        },
      }),
      tx.purchaseOrder.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          status: { in: [...poStatuses] },
        },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          poId: true,
          poNumber: true,
          totalPaisa: true,
          status: true,
          notes: true,
          createdAt: true,
          createdById: true,
          outlet: { select: { outletId: true, name: true } },
          supplier: { select: { name: true } },
        },
      }),
      tx.shift.findMany({
        where: {
          tenantId: auth.tenantId,
          ...outletFilter,
          closedAt: { not: null },
          variancePaisa: { not: 0n },
        },
        orderBy: { closedAt: "desc" },
        take: 20,
        select: {
          shiftId: true,
          slug: true,
          expectedCashPaisa: true,
          countedCashPaisa: true,
          variancePaisa: true,
          closedAt: true,
          outlet: { select: { outletId: true, name: true } },
          user: { select: { userId: true, name: true, role: true } },
        },
      }),
    ]);

    const delegated = isDelegatedManagerRole(auth);

    const items = [
      ...expenses.map((e) => {
        const withinLimit =
          !delegated || e.amountPaisa <= MANAGER_APPROVAL_LIMITS_PAISA.expense;
        const selfCreated = e.createdById === auth.userId;
        return {
          id: e.slug,
          recordId: e.expenseId,
          approvalType: "expense" as const,
          reference: e.slug,
          title: e.description,
          category: e.category.name,
          outletId: e.outlet.outletId,
          outletName: e.outlet.name,
          requestedBy: e.createdBy.name,
          amountPaisa: e.amountPaisa.toString(),
          status: e.status,
          withinManagerLimit: withinLimit,
          requiresOwnerEscalation: !withinLimit,
          selfCreated,
          canApprove:
            e.status === "draft" && withinLimit && !(delegated && selfCreated),
          createdAt: e.createdAt.toISOString(),
        };
      }),
      ...purchaseOrders.map((po) => {
        const withinLimit =
          !delegated ||
          po.totalPaisa <= MANAGER_APPROVAL_LIMITS_PAISA.purchase_order;
        const selfCreated = po.createdById === auth.userId;
        return {
          id: po.poId,
          recordId: po.poId,
          approvalType: "purchase_order" as const,
          reference: po.poNumber,
          title: `PO ${po.poNumber} · ${po.supplier.name}`,
          category: "Purchasing",
          outletId: po.outlet.outletId,
          outletName: po.outlet.name,
          requestedBy: "Outlet Inventory",
          amountPaisa: po.totalPaisa.toString(),
          status: po.status,
          withinManagerLimit: withinLimit,
          requiresOwnerEscalation: !withinLimit,
          selfCreated,
          canApprove:
            po.status === "draft" && withinLimit && !(delegated && selfCreated),
          createdAt: po.createdAt.toISOString(),
        };
      }),
    ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return {
      limitsPaisa: {
        expense: delegated ? MANAGER_APPROVAL_LIMITS_PAISA.expense.toString() : null,
        purchaseOrder: delegated
          ? MANAGER_APPROVAL_LIMITS_PAISA.purchase_order.toString()
          : null,
      },
      items,
      cashDiscrepancies: varianceShifts.map((s) => ({
        shiftId: s.shiftId,
        slug: s.slug,
        outletId: s.outlet.outletId,
        outletName: s.outlet.name,
        cashierName: s.user.name,
        expectedCashPaisa: (s.expectedCashPaisa ?? 0n).toString(),
        countedCashPaisa: (s.countedCashPaisa ?? 0n).toString(),
        variancePaisa: (s.variancePaisa ?? 0n).toString(),
        closedAt: s.closedAt?.toISOString() ?? null,
      })),
    };
  });
}

export async function decideManagerApproval(
  auth: AuthContext,
  input: {
    type: "expense" | "purchase_order";
    id: string;
    decision: "approve" | "reject";
    reason?: string;
  },
) {
  const delegated = isDelegatedManagerRole(auth);

  if (input.type === "expense") {
    const expense = await withTenantTx(auth, async (tx) => {
      const row = await tx.expense.findFirst({
        where: { tenantId: auth.tenantId, slug: input.id },
      });
      if (!row) {
        throw new AppError("Expense not found", 404, "EXPENSE_NOT_FOUND");
      }
      resolveScopedOutletId(auth, row.outletId);
      return row;
    });

    if (input.decision === "approve" && delegated) {
      if (expense.createdById === auth.userId) {
        throw new AppError(
          "Managers cannot self-approve expenses they created; escalate to the café owner.",
          403,
          "SELF_APPROVAL_FORBIDDEN",
        );
      }
      if (expense.amountPaisa > MANAGER_APPROVAL_LIMITS_PAISA.expense) {
        throw new AppError(
          "Expense exceeds manager approval limit (NPR 5,000); escalate to the café owner.",
          403,
          "APPROVAL_LIMIT_EXCEEDED",
        );
      }
    }

    const updated = await expenseService.transitionExpenseStatus(
      auth,
      input.id,
      input.decision,
      input.reason,
    );

    await auditService.recordAuditEvent({
      tenantId: auth.tenantId,
      outletId: expense.outletId,
      userId: auth.userId,
      role: auth.role,
      action: `manager.approval.expense.${input.decision}`,
      entity: "expense",
      entityId: expense.expenseId,
      entitySlug: expense.slug,
      reason: input.reason ?? `Manager ${input.decision} via Approval Centre`,
      severity: "notice",
    });

    return updated;
  }

  if (input.decision === "reject") {
    throw new AppError(
      "Purchase order rejection must be handled via PO cancellation.",
      400,
      "UNSUPPORTED_DECISION",
    );
  }

  const po = await withTenantTx(auth, async (tx) => {
    const row = await tx.purchaseOrder.findFirst({
      where: { tenantId: auth.tenantId, poId: input.id },
    });
    if (!row) {
      throw new AppError("Purchase order not found", 404, "PO_NOT_FOUND");
    }
    resolveScopedOutletId(auth, row.outletId);
    return row;
  });

  if (delegated) {
    if (po.createdById === auth.userId) {
      throw new AppError(
        "Managers cannot self-approve purchase orders they created; escalate to the café owner.",
        403,
        "SELF_APPROVAL_FORBIDDEN",
      );
    }
    if (po.totalPaisa > MANAGER_APPROVAL_LIMITS_PAISA.purchase_order) {
      throw new AppError(
        "Purchase order exceeds manager approval limit (NPR 25,000); escalate to the café owner.",
        403,
        "APPROVAL_LIMIT_EXCEEDED",
      );
    }
  }

  const approved = await inventoryService.approvePurchaseOrder(auth, input.id);
  await auditService.recordAuditEvent({
    tenantId: auth.tenantId,
    outletId: po.outletId,
    userId: auth.userId,
    role: auth.role,
    action: "manager.approval.purchase_order.approve",
    entity: "purchase_order",
    entityId: po.poId,
    entitySlug: po.poNumber,
    reason: input.reason ?? "Manager approved via Approval Centre",
    severity: "notice",
  });
  return approved;
}

export async function exportManagerOperationsPdf(
  auth: AuthContext,
  requestedOutletId?: string,
): Promise<Buffer> {
  const [dashboard, operations] = await Promise.all([
    getManagerDashboard(auth, requestedOutletId),
    getManagerOperations(auth, requestedOutletId),
  ]);

  const doc = createPdfDocument({
    paperSize: DocumentPaperSize.A4,
    title: "Brezza Manager Daily Operations Summary",
  });
  const bufferPromise = collectPdfBuffer(doc);

  drawDocumentHeader(doc, {
    brandName: "Brezza Café POS",
    subtitle: `Business Date: ${dashboard.businessDate} · Scope: ${dashboard.outletScope} · Closing Ready: ${operations.closingReady ? "Yes" : "No"}`,
    documentTitle: "Daily Operations & Closing Summary",
  });

  const formatNpr = (paisaStr: string) =>
    `NPR ${(Number(paisaStr) / 100).toLocaleString("en-NP", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  drawPdfTable(
    doc,
    [
      { header: "Operational Metric", width: 300, value: (r) => r[0] ?? "" },
      { header: "Value", width: 195, align: "right", value: (r) => r[1] ?? "" },
    ],
    [
      ["Today Net Sales", formatNpr(dashboard.sales.netSalesPaisa)],
      ["Completed Orders", String(dashboard.sales.completedOrderCount)],
      ["Active Orders", String(dashboard.operations.activeOrders)],
      ["Average Bill", formatNpr(dashboard.sales.averageBillPaisa)],
      ["Cash Collected", formatNpr(dashboard.sales.cashCollectedPaisa)],
      ["Open Shifts", String(dashboard.operations.openShifts)],
      ["Pending Approvals", String(dashboard.approvals.pendingCount)],
      ["Low-Stock Alerts", String(dashboard.inventory.lowStockItems)],
      ["Failed Print Jobs", String(dashboard.operations.failedPrintJobs)],
      ["Open Sync Conflicts", String(dashboard.operations.openSyncConflicts)],
    ],
  );

  doc.moveDown(1.2);
  doc
    .fontSize(11)
    .fillColor(PDF_COLORS.textPrimary)
    .text("Closing Readiness Checklist", { underline: false });
  doc.moveDown(0.4);

  drawPdfTable(
    doc,
    [
      { header: "Check", width: 275, value: (r) => r.label },
      { header: "Pending Count", width: 110, align: "right", value: (r) => String(r.count) },
      { header: "Status", width: 110, value: (r) => (r.ready ? "Clear" : "Action Needed") },
    ],
    operations.checks,
  );

  doc.end();
  return bufferPromise;
}

export async function exportManagerOperationsXlsx(
  auth: AuthContext,
  requestedOutletId?: string,
): Promise<Buffer> {
  const [dashboard, operations] = await Promise.all([
    getManagerDashboard(auth, requestedOutletId),
    getManagerOperations(auth, requestedOutletId),
  ]);

  const wb = createWorkbook("Brezza Manager Operations");
  addMetadataSheet(wb, {
    "Report Name": "Daily Operations & Closing Summary",
    "Exported By": auth.userId,
    "Business Date": dashboard.businessDate,
    "Outlet Scope": dashboard.outletScope,
  });

  addStyledSheet(wb, {
    name: "KPI Summary",
    title: "Daily Operations KPI Summary",
    columns: [
      { header: "Metric", key: "metric", width: 32, value: (r) => r.metric },
      { header: "Value", key: "value", width: 24, value: (r) => r.value },
    ],
    rows: [
      { metric: "Business Date", value: dashboard.businessDate },
      { metric: "Net Sales (NPR)", value: (Number(dashboard.sales.netSalesPaisa) / 100).toFixed(2) },
      { metric: "Completed Orders", value: String(dashboard.sales.completedOrderCount) },
      { metric: "Active Orders", value: String(dashboard.operations.activeOrders) },
      { metric: "Average Bill (NPR)", value: (Number(dashboard.sales.averageBillPaisa) / 100).toFixed(2) },
      { metric: "Cash Collected (NPR)", value: (Number(dashboard.sales.cashCollectedPaisa) / 100).toFixed(2) },
      { metric: "Open Shifts", value: String(dashboard.operations.openShifts) },
      { metric: "Pending Approvals", value: String(dashboard.approvals.pendingCount) },
      { metric: "Low-Stock Alerts", value: String(dashboard.inventory.lowStockItems) },
    ],
  });

  addStyledSheet(wb, {
    name: "Closing Checklist",
    title: "Closing Readiness Checklist",
    columns: [
      { header: "Check", key: "label", width: 36, value: (r) => r.label },
      { header: "Pending Count", key: "count", width: 16, value: (r) => r.count },
      { header: "Status", key: "status", width: 18, value: (r) => r.status },
    ],
    rows: operations.checks.map((c) => ({
      label: c.label,
      count: c.count,
      status: c.ready ? "Clear" : "Action Needed",
    })),
  });

  const buf = await wb.xlsx.writeBuffer();
  return Buffer.from(buf);
}
