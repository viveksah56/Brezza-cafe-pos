import { AppError } from "@/error/app-error.js";
import { withScopedTenantTx } from "@/lib/tenant-tx.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { assertQuotaInTx, ensureDefaultPlanCatalog } from "@/modules/subscription/index.js";
import { generateSlug } from "@/utils/slug.js";
import type { CreateOutletInput, UpdateOutletInput } from "../schema/outlet.schema.js";

export async function listOutlets(
  tenantId: string,
  assignedOutletId?: string | null,
) {
  return withScopedTenantTx(tenantId, tenantId, (tx) =>
    tx.outlet.findMany({
      where: {
        tenantId,
        ...(assignedOutletId ? { outletId: assignedOutletId } : {}),
      },
      orderBy: { createdAt: "asc" },
      select: {
        outletId: true,
        slug: true,
        name: true,
        address: true,
        vatRateBp: true,
        serviceChargeBp: true,
        timezone: true,
        createdAt: true,
      },
    }),
  );
}

export async function createOutlet(
  tenantId: string,
  actorUserId: string,
  input: CreateOutletInput,
) {
  await ensureDefaultPlanCatalog();
  return withScopedTenantTx(tenantId, actorUserId, async (tx) => {
    await assertQuotaInTx(tx, tenantId, "outlets");

    const outlet = await tx.outlet.create({
      data: {
        slug: generateSlug("out", input.name),
        tenantId,
        name: input.name,
        address: input.address ?? null,
        vatRateBp: input.vatRateBp,
        serviceChargeBp: input.serviceChargeBp,
        timezone: input.timezone,
      },
      select: {
        outletId: true,
        slug: true,
        name: true,
        address: true,
        vatRateBp: true,
        serviceChargeBp: true,
        timezone: true,
        createdAt: true,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId,
        userId: actorUserId,
        action: "outlet.create",
        entity: "outlet",
        entitySlug: outlet.slug,
        after: outlet,
        severity: "notice",
      },
      tx,
    );

    return outlet;
  });
}

export async function updateOutletBySlug(
  tenantId: string,
  actorUserId: string,
  slug: string,
  input: UpdateOutletInput,
) {
  return withScopedTenantTx(tenantId, actorUserId, async (tx) => {
    const existing = await tx.outlet.findFirst({
      where: { tenantId, slug },
    });

    if (!existing) {
      throw new AppError("Branch not found", 404, "OUTLET_NOT_FOUND");
    }

    const updated = await tx.outlet.update({
      where: { outletId: existing.outletId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.vatRateBp !== undefined ? { vatRateBp: input.vatRateBp } : {}),
        ...(input.serviceChargeBp !== undefined
          ? { serviceChargeBp: input.serviceChargeBp }
          : {}),
        ...(input.timezone !== undefined ? { timezone: input.timezone } : {}),
        version: { increment: 1 },
      },
      select: {
        outletId: true,
        slug: true,
        name: true,
        address: true,
        vatRateBp: true,
        serviceChargeBp: true,
        timezone: true,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId,
        outletId: existing.outletId,
        userId: actorUserId,
        action: "outlet.update",
        entity: "outlet",
        entityId: existing.outletId,
        entitySlug: updated.slug,
        before: {
          name: existing.name,
          vatRateBp: existing.vatRateBp,
          serviceChargeBp: existing.serviceChargeBp,
        },
        after: updated,
        severity: "notice",
      },
      tx,
    );

    return updated;
  });
}

export async function getMultiOutletSummary(tenantId: string) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const onlineCutoff = new Date(Date.now() - 15 * 60 * 1000);

    const [outlets, devices, orders, alerts, transfers, shifts] = await Promise.all([
      tx.outlet.findMany({
        where: { tenantId },
        orderBy: { createdAt: "asc" },
        select: {
          outletId: true,
          slug: true,
          name: true,
          address: true,
          vatRateBp: true,
          serviceChargeBp: true,
          timezone: true,
        },
      }),
      tx.device.findMany({
        where: { tenantId, revokedAt: null },
        select: { outletId: true, lastSeenAt: true },
      }),
      tx.cafeOrder.findMany({
        where: { tenantId, createdAt: { gte: startOfToday } },
        select: {
          outletId: true,
          status: true,
          totalPaisa: true,
        },
      }),
      tx.inventoryAlert.findMany({
        where: { tenantId, status: "open" },
        select: { outletId: true },
      }),
      tx.stockTransfer.findMany({
        where: { tenantId, status: { in: ["draft", "approved", "dispatched"] } },
        select: { fromOutletId: true, toOutletId: true, status: true },
      }),
      tx.shift.findMany({
        where: { tenantId, closedAt: { gte: startOfToday } },
        orderBy: { closedAt: "desc" },
        select: { outletId: true, variancePaisa: true },
      }),
    ]);

    let totalNetSalesPaisa = 0n;
    let totalOrders = 0;
    let totalOnlineDevices = 0;
    let totalDevices = 0;

    const outletMetrics = outlets.map((o) => {
      const oDevices = devices.filter((d) => d.outletId === o.outletId);
      const oOnline = oDevices.filter(
        (d) => d.lastSeenAt && d.lastSeenAt >= onlineCutoff,
      ).length;
      const oOrders = orders.filter((ord) => ord.outletId === o.outletId);
      const oCompletedOrActive = oOrders.filter(
        (ord) => ord.status !== "voided",
      );
      const oVoids = oOrders.filter((ord) => ord.status === "voided").length;
      const netSales = oCompletedOrActive.reduce(
        (sum, ord) => sum + ord.totalPaisa,
        0n,
      );
      const avgBill =
        oCompletedOrActive.length > 0
          ? netSales / BigInt(oCompletedOrActive.length)
          : 0n;
      const oAlerts = alerts.filter((a) => a.outletId === o.outletId).length;
      const oVariance = shifts
        .filter((s) => s.outletId === o.outletId)
        .reduce((sum, s) => sum + (s.variancePaisa ?? 0n), 0n);

      totalNetSalesPaisa += netSales;
      totalOrders += oCompletedOrActive.length;
      totalOnlineDevices += oOnline;
      totalDevices += oDevices.length;

      return {
        outletId: o.outletId,
        slug: o.slug,
        name: o.name,
        address: o.address,
        vatRateBp: o.vatRateBp,
        serviceChargeBp: o.serviceChargeBp,
        timezone: o.timezone,
        onlineDevices: oOnline,
        totalDevices: oDevices.length,
        todayOrders: oCompletedOrActive.length,
        todayNetSalesPaisa: netSales.toString(),
        avgBillPaisa: avgBill.toString(),
        voidRatePct:
          oOrders.length > 0
            ? Number(((oVoids / oOrders.length) * 100).toFixed(1))
            : 0,
        cashVariancePaisa: oVariance.toString(),
        lowStockAlerts: oAlerts,
      };
    });

    const inTransitTransfers = transfers.filter(
      (t) => t.status === "dispatched",
    ).length;

    return {
      totals: {
        outletCount: outlets.length,
        totalNetSalesPaisa: totalNetSalesPaisa.toString(),
        totalOrders,
        onlineDevices: totalOnlineDevices,
        totalDevices,
        inTransitTransfers,
        pendingTransfers: transfers.length,
        lowStockAlerts: alerts.length,
      },
      outlets: outletMetrics,
    };
  });
}
