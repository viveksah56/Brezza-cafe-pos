import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";

export async function transferTableOrder(
  auth: AuthContext,
  sourceTableId: string,
  targetTableId: string,
) {
  if (sourceTableId === targetTableId) {
    throw new AppError("Source and target tables must be different", 422, "VALIDATION_ERROR");
  }

  return withTenantTx(auth, async (tx) => {
    const [source, target] = await Promise.all([
      tx.cafeTable.findFirst({ where: { tenantId: auth.tenantId, tableId: sourceTableId } }),
      tx.cafeTable.findFirst({ where: { tenantId: auth.tenantId, tableId: targetTableId } }),
    ]);
    if (!source || !target) {
      throw new AppError("Table not found", 404, "TABLE_NOT_FOUND");
    }
    if (source.outletId !== target.outletId) {
      throw new AppError("Cannot transfer table across outlets", 403, "AUTH_FORBIDDEN");
    }
    resolveScopedOutletId(auth, source.outletId);

    const activeOnTarget = await tx.cafeOrder.count({
      where: {
        tenantId: auth.tenantId,
        tableId: target.tableId,
        lifecycleStatus: "confirmed",
      },
    });
    if (activeOnTarget > 0) {
      throw new AppError("Target table is already occupied", 409, "TABLE_OCCUPIED");
    }

    const moved = await tx.cafeOrder.updateMany({
      where: {
        tenantId: auth.tenantId,
        tableId: source.tableId,
        lifecycleStatus: { in: ["draft", "held", "confirmed"] },
      },
      data: { tableId: target.tableId },
    });

    await tx.cafeTable.update({
      where: { tableId: source.tableId },
      data: { status: "available" },
    });
    await tx.cafeTable.update({
      where: { tableId: target.tableId },
      data: { status: "occupied" },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: source.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "table.transferred",
        entity: "CafeTable",
        entityId: target.tableId,
        after: {
          fromTableId: source.tableId,
          toTableId: target.tableId,
          ordersMoved: moved.count,
        },
        severity: "notice",
      },
      tx,
    );

    return {
      fromTableId: source.tableId,
      toTableId: target.tableId,
      ordersMoved: moved.count,
    };
  });
}

export async function mergeTables(
  auth: AuthContext,
  primaryTableId: string,
  secondaryTableId: string,
) {
  if (primaryTableId === secondaryTableId) {
    throw new AppError("Cannot merge a table with itself", 422, "VALIDATION_ERROR");
  }

  return withTenantTx(auth, async (tx) => {
    const [primary, secondary] = await Promise.all([
      tx.cafeTable.findFirst({ where: { tenantId: auth.tenantId, tableId: primaryTableId } }),
      tx.cafeTable.findFirst({ where: { tenantId: auth.tenantId, tableId: secondaryTableId } }),
    ]);
    if (!primary || !secondary) {
      throw new AppError("Table not found", 404, "TABLE_NOT_FOUND");
    }
    if (primary.outletId !== secondary.outletId) {
      throw new AppError("Cannot merge tables across outlets", 403, "AUTH_FORBIDDEN");
    }
    resolveScopedOutletId(auth, primary.outletId);

    const moved = await tx.cafeOrder.updateMany({
      where: {
        tenantId: auth.tenantId,
        tableId: secondary.tableId,
        lifecycleStatus: { in: ["draft", "held", "confirmed"] },
        paymentStatus: "unpaid",
      },
      data: { tableId: primary.tableId },
    });

    await tx.cafeTable.update({
      where: { tableId: secondary.tableId },
      data: { status: "available" },
    });
    await tx.cafeTable.update({
      where: { tableId: primary.tableId },
      data: { status: "occupied" },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: primary.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "table.merged",
        entity: "CafeTable",
        entityId: primary.tableId,
        after: {
          primaryTableId: primary.tableId,
          secondaryTableId: secondary.tableId,
          ordersMoved: moved.count,
        },
        severity: "notice",
      },
      tx,
    );

    return {
      primaryTableId: primary.tableId,
      secondaryTableId: secondary.tableId,
      ordersMoved: moved.count,
    };
  });
}
