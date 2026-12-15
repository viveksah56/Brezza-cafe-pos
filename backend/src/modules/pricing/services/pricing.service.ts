import crypto from "node:crypto";
import { AppError } from "@/error/app-error.js";
import { CASHIER_MAX_DISCOUNT_PERCENT } from "@/lib/rbac.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import * as menuService from "@/modules/menu/services/menu.service.js";
import { verifySecret } from "@/utils/password.js";
import type { Prisma } from "../../../../generated/prisma/client.js";
import { formatPaisaString, parsePaisaString } from "../domain/money.js";
import {
  calculateOrderPricing,
  PRICING_POLICY_VERSION,
} from "../domain/pricing-engine.js";
import type { PricingEngineOutput, PricingLineInput } from "../domain/pricing.types.js";

const QUOTE_TTL_MS = 10 * 60 * 1000; // 10 minutes

export interface QuoteItemRequest {
  itemId: string;
  variantId?: string | null;
  quantity: number;
  expectedCatalogVersion?: string;
  modifiers?: Array<{ modifierId: string; quantity?: number }>;
}

export interface QuoteRequestInput {
  outletId?: string;
  items: QuoteItemRequest[];
  discountPercent?: number;
  discountPaisa?: string;
  managerPin?: string;
}

export function serializePricingOutput(output: PricingEngineOutput) {
  return {
    currency: output.currency,
    policyVersion: output.policyVersion,
    taxMode: output.taxMode,
    vatBp: output.vatBp,
    serviceChargeBp: output.serviceChargeBp,
    serviceChargeTaxable: output.serviceChargeTaxable,
    roundingUnitPaisa: output.roundingUnitPaisa,
    subtotalPaisa: formatPaisaString(output.subtotalPaisa),
    discountPaisa: formatPaisaString(output.discountPaisa),
    serviceChargePaisa: formatPaisaString(output.serviceChargePaisa),
    taxableBasePaisa: formatPaisaString(output.taxableBasePaisa),
    vatPaisa: formatPaisaString(output.vatPaisa),
    roundingPaisa: output.roundingPaisa.toString(),
    totalPaisa: formatPaisaString(output.totalPaisa),
    lines: output.lines.map((l) => ({
      menuItemId: l.menuItemId,
      variantId: l.variantId,
      itemNameSnapshot: l.itemNameSnapshot,
      variantNameSnapshot: l.variantNameSnapshot,
      taxCategory: l.taxCategory,
      quantity: l.quantity,
      unitPricePaisa: formatPaisaString(l.unitPricePaisa),
      modifiersUnitPaisa: formatPaisaString(l.modifiersUnitPaisa),
      lineSubtotalPaisa: formatPaisaString(l.lineSubtotalPaisa),
      lineDiscountPaisa: formatPaisaString(l.lineDiscountPaisa),
      lineServiceChargePaisa: formatPaisaString(l.lineServiceChargePaisa),
      lineVatPaisa: formatPaisaString(l.lineVatPaisa),
      lineTotalPaisa: formatPaisaString(l.lineTotalPaisa),
      catalogVersion: l.catalogVersion.toString(),
      modifiers: l.modifiers.map((m) => ({
        modifierId: m.modifierId,
        titleSnapshot: m.titleSnapshot,
        priceDeltaPaisa: formatPaisaString(m.priceDeltaPaisa),
        quantity: m.quantity,
      })),
    })),
  };
}

export async function verifyManagerPinForDiscount(
  tx: Prisma.TransactionClient,
  tenantId: string,
  outletId: string,
  pin: string | undefined,
): Promise<string> {
  if (!pin) {
    throw new AppError(
      "Manager PIN approval is required for this discount",
      403,
      "MANAGER_PIN_REQUIRED",
    );
  }
  const approvers = await tx.user.findMany({
    where: {
      tenantId,
      deletedAt: null,
      isActive: true,
      status: "active",
      pinHash: { not: null },
      OR: [
        { role: { in: ["owner", "admin"] } },
        {
          role: { in: ["branch_manager", "manager"] },
          OR: [{ outletId }, { outletId: null }],
        },
      ],
    },
    select: { userId: true, pinHash: true },
  });
  for (const approver of approvers) {
    if (!approver.pinHash) continue;
    try {
      if (await verifySecret(approver.pinHash, pin)) {
        return approver.userId;
      }
    } catch {
      // Skip malformed legacy pinHash
    }
  }
  throw new AppError("Invalid Manager PIN for override", 403, "INVALID_MANAGER_PIN");
}

export async function resolveAndCalculatePricingInTx(
  tx: Prisma.TransactionClient,
  auth: AuthContext,
  outletId: string,
  input: QuoteRequestInput,
  options?: { verifyApproval?: boolean },
): Promise<{
  pricing: PricingEngineOutput;
  catalogVersionHash: string;
  requestHash: string;
  approvedById: string | null;
}> {
  const outlet = await tx.outlet.findFirst({
    where: { tenantId: auth.tenantId, outletId },
    include: { pricingConfig: true },
  });
  if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");

  const resolvedLines: PricingLineInput[] = [];
  for (const itemReq of input.items) {
    const resolved = await menuService.validateAndResolveCatalogLine(tx, {
      tenantId: auth.tenantId,
      outletId: outlet.outletId,
      itemId: itemReq.itemId,
      variantId: itemReq.variantId ?? null,
      quantity: itemReq.quantity,
      ...(itemReq.expectedCatalogVersion !== undefined
        ? { expectedCatalogVersion: itemReq.expectedCatalogVersion }
        : {}),
      ...(itemReq.modifiers !== undefined ? { modifiers: itemReq.modifiers } : {}),
    });
    resolvedLines.push(resolved);
  }

  const discountPercent = input.discountPercent ?? 0;
  const discountPaisa =
    input.discountPaisa !== undefined ? parsePaisaString(input.discountPaisa) : undefined;

  let approvedById: string | null = null;
  if (discountPercent > 0 || (discountPaisa !== undefined && discountPaisa > 0n)) {
    if (auth.role === "waiter") {
      throw new AppError(
        "Waiters are not permitted to apply discounts",
        403,
        "FORBIDDEN_ROLE",
      );
    }
    if (
      auth.role === "cashier" &&
      (discountPercent > CASHIER_MAX_DISCOUNT_PERCENT || discountPaisa !== undefined)
    ) {
      if (options?.verifyApproval !== false) {
        approvedById = await verifyManagerPinForDiscount(
          tx,
          auth.tenantId,
          outlet.outletId,
          input.managerPin,
        );
      }
    }
  }

  const cfg = outlet.pricingConfig;
  const taxMode = cfg?.taxMode ?? "exclusive";
  const vatBp = cfg?.vatBp ?? outlet.vatRateBp ?? 1300;
  const serviceChargeBp = cfg?.serviceChargeBp ?? outlet.serviceChargeBp ?? 0;
  const serviceChargeTaxable = cfg?.serviceChargeTaxable ?? true;
  const roundingUnitPaisa = cfg?.roundingUnitPaisa ?? 1;
  const configVersion = cfg?.effectiveVersion ?? outlet.version ?? 1n;

  const pricing = calculateOrderPricing({
    currency: "NPR",
    policyVersion: PRICING_POLICY_VERSION,
    taxMode,
    vatBp,
    serviceChargeBp,
    serviceChargeTaxable,
    roundingUnitPaisa,
    discountPercent,
    ...(discountPaisa !== undefined ? { discountPaisa } : {}),
    lines: resolvedLines,
  });

  const catalogVersionHash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        configVersion: configVersion.toString(),
        taxMode,
        vatBp,
        serviceChargeBp,
        lines: resolvedLines.map((l) => ({
          menuItemId: l.menuItemId,
          variantId: l.variantId,
          unitPricePaisa: l.unitPricePaisa.toString(),
          catalogVersion: l.catalogVersion.toString(),
          modifiers: l.modifiers.map((m) => ({
            modifierId: m.modifierId,
            priceDeltaPaisa: m.priceDeltaPaisa.toString(),
          })),
        })),
      }),
    )
    .digest("hex");

  const requestHash = crypto
    .createHash("sha256")
    .update(
      JSON.stringify({
        outletId: outlet.outletId,
        discountPercent,
        discountPaisa: discountPaisa?.toString() ?? null,
        items: input.items.map((i) => ({
          itemId: i.itemId,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
          modifiers: (i.modifiers ?? [])
            .map((m) => ({ modifierId: m.modifierId, quantity: m.quantity ?? 1 }))
            .sort((a, b) => a.modifierId.localeCompare(b.modifierId)),
        })),
      }),
    )
    .digest("hex");

  return { pricing, catalogVersionHash, requestHash, approvedById };
}

export async function createPriceQuote(
  auth: AuthContext,
  input: QuoteRequestInput,
) {
  const scopedOutletId = resolveScopedOutletId(auth, input.outletId ?? null);
  return withTenantTx(auth, async (tx) => {
    const outlet = scopedOutletId
      ? await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId, outletId: scopedOutletId },
        })
      : await tx.outlet.findFirst({
          where: { tenantId: auth.tenantId },
          orderBy: { createdAt: "asc" },
        });
    if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");

    const { pricing, catalogVersionHash, requestHash } =
      await resolveAndCalculatePricingInTx(tx, auth, outlet.outletId, input, {
        verifyApproval: false,
      });

    const serialized = serializePricingOutput(pricing);
    const expiresAt = new Date(Date.now() + QUOTE_TTL_MS);

    const quote = await tx.priceQuote.create({
      data: {
        tenantId: auth.tenantId,
        outletId: outlet.outletId,
        actorId: auth.userId,
        deviceId: auth.deviceId ?? null,
        requestHash,
        catalogVersionHash,
        pricingSnapshot: serialized,
        totalPaisa: pricing.totalPaisa,
        expiresAt,
      },
    });

    return {
      quoteId: quote.quoteId,
      outletId: quote.outletId,
      expiresAt: quote.expiresAt.toISOString(),
      catalogVersionHash: quote.catalogVersionHash,
      pricing: serialized,
    };
  });
}
