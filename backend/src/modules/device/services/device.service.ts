import { randomBytes } from "node:crypto";
import { AppError } from "@/error/app-error.js";
import { withScopedTenantTx } from "@/lib/tenant-tx.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { hashToken } from "@/utils/password.js";
import { generateSlug } from "@/utils/slug.js";
import type { RegisterDeviceInput } from "../schema/device.schema.js";

export async function registerDevice(
  tenantId: string,
  actorUserId: string,
  input: RegisterDeviceInput,
) {
  return withScopedTenantTx(tenantId, actorUserId, async (tx) => {
    const outlet = await tx.outlet.findFirst({
      where: { tenantId, slug: input.outletSlug },
    });

    if (!outlet) {
      throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    }

    const rawDeviceKey = `devk_${randomBytes(24).toString("base64url")}`;
    const device = await tx.device.create({
      data: {
        slug: generateSlug("dev", input.name),
        tenantId,
        outletId: outlet.outletId,
        name: input.name,
        platform: input.platform,
        deviceKeyHash: hashToken(rawDeviceKey),
        appVersion: input.appVersion ?? null,
        lastSeenAt: new Date(),
      },
      select: {
        slug: true,
        name: true,
        platform: true,
        appVersion: true,
        lastSeenAt: true,
        createdAt: true,
        outlet: { select: { slug: true, name: true } },
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId,
        outletId: outlet.outletId,
        userId: actorUserId,
        action: "device.register",
        entity: "device",
        entitySlug: device.slug,
        after: { name: device.name, platform: device.platform, outletSlug: outlet.slug },
        severity: "notice",
      },
      tx,
    );

    return {
      device,
      deviceKey: rawDeviceKey,
    };
  });
}

export async function listDevices(tenantId: string) {
  return withScopedTenantTx(tenantId, tenantId, (tx) =>
    tx.device.findMany({
      where: { tenantId },
      orderBy: [{ createdAt: "desc" }, { deviceId: "asc" }],
      take: 100,
      select: {
        slug: true,
        name: true,
        platform: true,
        appVersion: true,
        lastSeenAt: true,
        revokedAt: true,
        createdAt: true,
        outlet: { select: { slug: true, name: true } },
      },
    }),
  );
}

export async function revokeDevice(
  tenantId: string,
  actorUserId: string,
  slug: string,
) {
  return withScopedTenantTx(tenantId, actorUserId, async (tx) => {
    const existing = await tx.device.findFirst({
      where: { tenantId, slug },
    });

    if (!existing) {
      throw new AppError("Device not found", 404, "DEVICE_NOT_FOUND");
    }

    if (existing.revokedAt) {
      return { slug: existing.slug, revokedAt: existing.revokedAt };
    }

    const updated = await tx.device.update({
      where: { deviceId: existing.deviceId },
      data: { revokedAt: new Date() },
      select: { slug: true, revokedAt: true },
    });

    await tx.refreshToken.updateMany({
      where: { tenantId, deviceId: existing.deviceId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    await auditService.recordAuditEvent(
      {
        tenantId,
        ...(existing.outletId ? { outletId: existing.outletId } : {}),
        userId: actorUserId,
        action: "device.revoke",
        entity: "device",
        entityId: existing.deviceId,
        entitySlug: existing.slug,
        severity: "notice",
      },
      tx,
    );

    return updated;
  });
}

export async function savePushToken(
  tenantId: string,
  slug: string,
  pushToken: string,
) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const existing = await tx.device.findFirst({
      where: { tenantId, slug, revokedAt: null },
    });

    if (!existing) {
      throw new AppError("Device not found or revoked", 404, "DEVICE_NOT_FOUND");
    }

    return tx.device.update({
      where: { deviceId: existing.deviceId },
      data: { pushToken, lastSeenAt: new Date() },
      select: { slug: true, lastSeenAt: true },
    });
  });
}
