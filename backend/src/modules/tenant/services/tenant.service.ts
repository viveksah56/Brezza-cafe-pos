import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
  resolveAllowedSort,
  type SortOrder,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import { assertQuotaInTx, ensureDefaultPlanCatalog } from "@/modules/subscription/index.js";
import { withScopedTenantTx } from "@/lib/tenant-tx.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import {
  isCloudinaryConfigured,
  uploadTenantImageToCloudinary,
} from "@/shared/services/cloudinary.service.js";
import { hashSecret } from "@/utils/password.js";
import { generateSlug } from "@/utils/slug.js";
import type { Prisma, UserRole } from "../../../../generated/prisma/client.js";
import type {
  AssignStaffOutletInput,
  CreateStaffInput,
  ResetStaffPinInput,
  TenantBrandingInput,
  UpdateStaffStatusInput,
  UpdateTenantInput,
  UploadTenantMediaInput,
} from "../schema/tenant.schema.js";

/** Immutable platform copyright — tenants may customize their logo & café details, never override platform copyright. */
export const PLATFORM_COPYRIGHT =
  "© 2026 Bibek Sah · Brezza Café POS. All rights reserved.";

function extractBranding(settings: unknown): TenantBrandingInput {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) {
    return {};
  }
  const raw = (settings as Record<string, unknown>).branding;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }
  const b = raw as Record<string, unknown>;
  return {
    logoUrl: typeof b.logoUrl === "string" ? b.logoUrl : null,
    logoPublicId: typeof b.logoPublicId === "string" ? b.logoPublicId : null,
    tagline: typeof b.tagline === "string" ? b.tagline : null,
    address: typeof b.address === "string" ? b.address : null,
    phone: typeof b.phone === "string" ? b.phone : null,
    email: typeof b.email === "string" ? b.email : null,
    website: typeof b.website === "string" ? b.website : null,
    receiptHeader: typeof b.receiptHeader === "string" ? b.receiptHeader : null,
    receiptFooter: typeof b.receiptFooter === "string" ? b.receiptFooter : null,
  };
}

export async function getTenant(tenantId: string) {
  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const tenant = await tx.tenant.findUnique({
      where: { tenantId },
      select: {
        slug: true,
        name: true,
        panVatNo: true,
        planId: true,
        status: true,
        trialEndsAt: true,
        subscriptionEndsAt: true,
        settings: true,
        createdAt: true,
      },
    });

    if (!tenant) {
      throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");
    }

    return {
      slug: tenant.slug,
      name: tenant.name,
      panVatNo: tenant.panVatNo,
      planId: tenant.planId,
      status: tenant.status,
      trialEndsAt: tenant.trialEndsAt,
      subscriptionEndsAt: tenant.subscriptionEndsAt,
      createdAt: tenant.createdAt,
      branding: extractBranding(tenant.settings),
      cloudinaryConfigured: isCloudinaryConfigured(),
      platformCopyright: PLATFORM_COPYRIGHT,
    };
  });
}

export async function updateTenant(
  tenantId: string,
  userId: string,
  input: UpdateTenantInput,
) {
  return withScopedTenantTx(tenantId, userId, async (tx) => {
    const existing = await tx.tenant.findUnique({
      where: { tenantId },
    });

    if (!existing) {
      throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");
    }

    const existingSettings =
      existing.settings && typeof existing.settings === "object" && !Array.isArray(existing.settings)
        ? (existing.settings as Record<string, unknown>)
        : {};
    const currentBranding = extractBranding(existingSettings);
    const nextBranding = input.branding
      ? { ...currentBranding, ...input.branding }
      : currentBranding;
    const nextSettings: Prisma.InputJsonValue = {
      ...existingSettings,
      branding: nextBranding,
    } as Prisma.InputJsonValue;

    const updated = await tx.tenant.update({
      where: { tenantId },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.panVatNo !== undefined ? { panVatNo: input.panVatNo } : {}),
        ...(input.branding !== undefined ? { settings: nextSettings } : {}),
      },
      select: {
        slug: true,
        name: true,
        panVatNo: true,
        planId: true,
        status: true,
        trialEndsAt: true,
        subscriptionEndsAt: true,
        settings: true,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId,
        userId,
        action: "tenant.update",
        entity: "tenant",
        entityId: tenantId,
        entitySlug: updated.slug,
        before: {
          name: existing.name,
          panVatNo: existing.panVatNo,
          branding: currentBranding,
        },
        after: {
          name: updated.name,
          panVatNo: updated.panVatNo,
          branding: nextBranding,
        },
        severity: "notice",
      },
      tx,
    );

    return {
      slug: updated.slug,
      name: updated.name,
      panVatNo: updated.panVatNo,
      planId: updated.planId,
      status: updated.status,
      trialEndsAt: updated.trialEndsAt,
      subscriptionEndsAt: updated.subscriptionEndsAt,
      branding: extractBranding(updated.settings),
      cloudinaryConfigured: isCloudinaryConfigured(),
      platformCopyright: PLATFORM_COPYRIGHT,
    };
  });
}

export async function uploadTenantMedia(
  tenantId: string,
  userId: string,
  input: UploadTenantMediaInput,
) {
  const tenant = await withScopedTenantTx(tenantId, userId, async (tx) => {
    const found = await tx.tenant.findUnique({
      where: { tenantId },
      select: { slug: true },
    });
    if (!found) {
      throw new AppError("Café not found", 404, "TENANT_NOT_FOUND");
    }
    return found;
  });

  const uploaded = await uploadTenantImageToCloudinary({
    tenantSlug: tenant.slug,
    category: input.category,
    imageDataUri: input.imageDataUri,
  });

  await withScopedTenantTx(tenantId, userId, async (tx) => {
    await auditService.recordAuditEvent(
      {
        tenantId,
        userId,
        action: "tenant.media_uploaded",
        entity: "tenant",
        entityId: tenantId,
        entitySlug: tenant.slug,
        after: {
          category: input.category,
          publicId: uploaded.publicId,
          format: uploaded.format,
          bytes: uploaded.bytes,
        },
        severity: "info",
      },
      tx,
    );
  });

  return uploaded;
}

const STAFF_SORT_FIELDS = {
  name: "name",
  role: "role",
  createdAt: "createdAt",
  isActive: "isActive",
} as const;

export async function listTenantStaff(
  tenantId: string,
  includeInactive = false,
  query: {
    page?: number;
    pageSize?: number | undefined;
    search?: string | undefined;
    role?: string | undefined;
    sortBy?: string | undefined;
    sortOrder?: SortOrder | undefined;
  } = {},
) {
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: query.page, pageSize: query.pageSize },
    { pageSize: 20 },
  );
  const { field, order } = resolveAllowedSort(
    query.sortBy,
    query.sortOrder,
    STAFF_SORT_FIELDS,
    "name",
    "asc",
  );
  const search = normalizeSearchText(query.search);

  return withScopedTenantTx(tenantId, tenantId, async (tx) => {
    const where = {
      tenantId,
      deletedAt: null,
      ...(includeInactive ? {} : { isActive: true }),
      ...(query.role && query.role !== "all" ? { role: query.role as UserRole } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };

    const [users, totalItems] = await Promise.all([
      tx.user.findMany({
        where,
        orderBy: [{ [field]: order }, { userId: "asc" }],
        skip,
        take,
        select: {
          slug: true,
          name: true,
          email: true,
          phone: true,
          role: true,
          isActive: true,
          status: true,
          pinHash: true,
          pinLockedUntil: true,
          createdAt: true,
        },
      }),
      tx.user.count({ where }),
    ]);

    return {
      items: users.map((u) => ({
        slug: u.slug,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        isActive: u.isActive,
        status: u.status,
        hasPin: Boolean(u.pinHash),
        pinLockedUntil: u.pinLockedUntil,
        createdAt: u.createdAt,
      })),
      pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
    };
  });
}

export async function createTenantStaff(params: {
  tenantId: string;
  actorUserId: string;
  actorRole: UserRole;
  input: CreateStaffInput;
}) {
  const email = params.input.email?.toLowerCase();
  const pinHash = params.input.pin ? await hashSecret(params.input.pin) : null;

  await ensureDefaultPlanCatalog();
  return withScopedTenantTx(params.tenantId, params.actorUserId, async (tx) => {
    await assertQuotaInTx(tx, params.tenantId, "staff");

    if (email) {
      const existingRows = await tx.$queryRaw<Array<{ user_id: string }>>`
        SELECT user_id FROM public.fn_auth_lookup_user_by_email(${email})
      `;
      if (existingRows.length > 0) {
        throw new AppError(
          "A user with this email already exists",
          409,
          "EMAIL_CONFLICT",
        );
      }
    }

    const staff = await tx.user.create({
      data: {
        slug: generateSlug("usr", params.input.name),
        tenantId: params.tenantId,
        name: params.input.name,
        email: email ?? null,
        phone: params.input.phone ?? null,
        role: params.input.role,
        pinHash,
        isActive: true,
        isVerified: true,
        status: "active",
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: params.tenantId,
        userId: params.actorUserId,
        role: params.actorRole,
        action: "staff.created",
        entity: "user",
        entityId: staff.userId,
        entitySlug: staff.slug,
        after: {
          name: staff.name,
          role: staff.role,
          hasPin: Boolean(pinHash),
        },
        severity: "notice",
      },
      tx,
    );

    return {
      slug: staff.slug,
      name: staff.name,
      email: staff.email,
      phone: staff.phone,
      role: staff.role,
      isActive: staff.isActive,
      status: staff.status,
      hasPin: Boolean(staff.pinHash),
      pinLockedUntil: staff.pinLockedUntil,
      createdAt: staff.createdAt,
    };
  });
}

export async function resetStaffPin(params: {
  tenantId: string;
  staffSlug: string;
  actorUserId: string;
  actorRole: UserRole;
  input: ResetStaffPinInput;
}) {
  const pinHash = await hashSecret(params.input.pin);

  return withScopedTenantTx(params.tenantId, params.actorUserId, async (tx) => {
    const target = await tx.user.findFirst({
      where: {
        tenantId: params.tenantId,
        slug: params.staffSlug,
        deletedAt: null,
      },
    });

    if (!target) {
      throw new AppError("Staff member not found", 404, "STAFF_NOT_FOUND");
    }

    await tx.user.update({
      where: { userId: target.userId },
      data: {
        pinHash,
        failedPinAttempts: 0,
        pinLockedUntil: null,
      },
    });

    // Never log the PIN value itself — audit only who performed the reset and why.
    await auditService.recordAuditEvent(
      {
        tenantId: params.tenantId,
        userId: params.actorUserId,
        role: params.actorRole,
        action: "staff.pin_reset",
        entity: "user",
        entityId: target.userId,
        entitySlug: target.slug,
        after: {
          targetName: target.name,
          targetRole: target.role,
          pinUpdated: true,
        },
        reason: params.input.reason,
        severity: "notice",
      },
      tx,
    );

    return {
      slug: target.slug,
      name: target.name,
      hasPin: true,
    };
  });
}

export async function updateStaffStatus(params: {
  tenantId: string;
  staffSlug: string;
  actorUserId: string;
  actorRole: UserRole;
  input: UpdateStaffStatusInput;
}) {
  return withScopedTenantTx(params.tenantId, params.actorUserId, async (tx) => {
    const target = await tx.user.findFirst({
      where: {
        tenantId: params.tenantId,
        slug: params.staffSlug,
        deletedAt: null,
      },
    });

    if (!target) {
      throw new AppError("Staff member not found", 404, "STAFF_NOT_FOUND");
    }

    if (target.userId === params.actorUserId && !params.input.isActive) {
      throw new AppError(
        "You cannot deactivate your own owner account",
        400,
        "SELF_DEACTIVATE_FORBIDDEN",
      );
    }

    // BREZZA-EDGE-CASE-FINAL-001 §2/§3: Never allow deactivating the last active owner
    if (!params.input.isActive && target.role === "owner") {
      const remainingOwners = await tx.user.count({
        where: {
          tenantId: params.tenantId,
          deletedAt: null,
          isActive: true,
          status: "active",
          role: "owner",
          userId: { not: target.userId },
        },
      });
      if (remainingOwners === 0) {
        throw new AppError(
          "Cannot deactivate the last active business owner. Transfer ownership or add another owner first.",
          409,
          "LAST_OWNER_PROTECTION",
        );
      }
    }

    const nextStatus = params.input.isActive ? "active" : "inactive";

    const updated = await tx.user.update({
      where: { userId: target.userId },
      data: {
        isActive: params.input.isActive,
        status: nextStatus,
      },
    });

    if (!params.input.isActive) {
      await tx.refreshToken.updateMany({
        where: {
          tenantId: params.tenantId,
          userId: target.userId,
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      });
    }

    await auditService.recordAuditEvent(
      {
        tenantId: params.tenantId,
        userId: params.actorUserId,
        role: params.actorRole,
        action: params.input.isActive ? "staff.activated" : "staff.deactivated",
        entity: "user",
        entityId: target.userId,
        entitySlug: target.slug,
        before: { isActive: target.isActive, status: target.status },
        after: { isActive: updated.isActive, status: updated.status },
        reason:
          params.input.reason ??
          (params.input.isActive
            ? "Staff account reactivated by owner"
            : "Staff account deactivated by owner"),
        severity: params.input.isActive ? "notice" : "warning",
      },
      tx,
    );

    return {
      slug: updated.slug,
      name: updated.name,
      isActive: updated.isActive,
      status: updated.status,
    };
  });
}

export async function assignStaffOutlet(params: {
  tenantId: string;
  staffSlug: string;
  actorUserId: string;
  actorRole: UserRole;
  input: AssignStaffOutletInput;
}) {
  return withScopedTenantTx(params.tenantId, params.actorUserId, async (tx) => {
    const target = await tx.user.findFirst({
      where: {
        tenantId: params.tenantId,
        slug: params.staffSlug,
        deletedAt: null,
      },
      select: {
        userId: true,
        slug: true,
        name: true,
        outletId: true,
      },
    });

    if (!target) {
      throw new AppError("Staff member not found", 404, "STAFF_NOT_FOUND");
    }

    let outletId: string | null = null;
    let outletSummary: { slug: string; name: string } | null = null;

    if (params.input.outletSlug) {
      const outlet = await tx.outlet.findFirst({
        where: {
          tenantId: params.tenantId,
          slug: params.input.outletSlug,
        },
        select: { outletId: true, slug: true, name: true },
      });
      if (!outlet) {
        throw new AppError("Outlet not found in this café", 404, "OUTLET_NOT_FOUND");
      }
      outletId = outlet.outletId;
      outletSummary = { slug: outlet.slug, name: outlet.name };
    }

    const updated = await tx.user.update({
      where: { userId: target.userId },
      data: { outletId },
      select: { slug: true, name: true },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: params.tenantId,
        ...(outletId ? { outletId } : {}),
        userId: params.actorUserId,
        role: params.actorRole,
        action: outletId ? "staff.outlet_assigned" : "staff.outlet_unassigned",
        entity: "user",
        entityId: target.userId,
        entitySlug: target.slug,
        before: { outletId: target.outletId },
        after: { outletId, outletSlug: outletSummary?.slug ?? null },
        severity: "notice",
      },
      tx,
    );

    return {
      slug: updated.slug,
      name: updated.name,
      outlet: outletSummary,
    };
  });
}
