import { AppError } from "@/error/app-error.js";
import {
  allocateLargestRemainder,
  applyBasisPoints,
  extractInclusiveVat,
  PG_BIGINT_MAX,
} from "./money.js";
import type {
  PricingEngineInput,
  PricingEngineOutput,
  PricingLineOutput,
} from "./pricing.types.js";
import { computeRoundingAdjustment } from "./rounding.js";

export const PRICING_POLICY_VERSION = "PHASE2_V1";

export function calculateOrderPricing(
  input: PricingEngineInput,
): PricingEngineOutput {
  if (input.currency !== "NPR") {
    throw new AppError("Only NPR currency is supported", 422, "VALIDATION_ERROR");
  }
  if (input.taxMode !== "exclusive" && input.taxMode !== "inclusive") {
    throw new AppError(
      `Unsupported tax mode: ${String(input.taxMode)}`,
      422,
      "UNSUPPORTED_TAX_MODE",
    );
  }
  if (!Number.isInteger(input.vatBp) || input.vatBp < 0 || input.vatBp > 10_000) {
    throw new AppError("Invalid VAT basis points", 422, "VALIDATION_ERROR");
  }
  if (
    !Number.isInteger(input.serviceChargeBp) ||
    input.serviceChargeBp < 0 ||
    input.serviceChargeBp > 10_000
  ) {
    throw new AppError("Invalid service charge basis points", 422, "VALIDATION_ERROR");
  }
  if (input.lines.length === 0) {
    throw new AppError("Order must contain at least one item", 422, "VALIDATION_ERROR");
  }

  // 1. Compute line gross subtotals and validate bounds
  const prepared = input.lines.map((line) => {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 1_000) {
      throw new AppError("Invalid item quantity", 422, "VALIDATION_ERROR");
    }
    if (line.unitPricePaisa < 0n || line.unitPricePaisa > PG_BIGINT_MAX) {
      throw new AppError("Invalid unit price", 422, "INVALID_MONEY_FORMAT");
    }
    let modifiersUnitPaisa = 0n;
    for (const mod of line.modifiers) {
      if (!Number.isInteger(mod.quantity) || mod.quantity < 1 || mod.quantity > 50) {
        throw new AppError("Invalid modifier quantity", 422, "INVALID_MODIFIER");
      }
      if (mod.priceDeltaPaisa < 0n) {
        throw new AppError("Modifier price delta cannot be negative", 422, "INVALID_MODIFIER");
      }
      modifiersUnitPaisa += mod.priceDeltaPaisa * BigInt(mod.quantity);
    }
    const effectiveUnit = line.unitPricePaisa + modifiersUnitPaisa;
    if (effectiveUnit < 0n || effectiveUnit > PG_BIGINT_MAX) {
      throw new AppError("Line unit price out of bounds", 422, "INVALID_MONEY_FORMAT");
    }
    const lineSubtotalPaisa = effectiveUnit * BigInt(line.quantity);
    if (lineSubtotalPaisa > PG_BIGINT_MAX) {
      throw new AppError("Line subtotal exceeds BIGINT bounds", 422, "INVALID_MONEY_FORMAT");
    }
    const explicitLineDiscount = line.lineDiscountPaisa ?? 0n;
    if (explicitLineDiscount < 0n || explicitLineDiscount > lineSubtotalPaisa) {
      throw new AppError("Invalid line discount", 422, "VALIDATION_ERROR");
    }
    return {
      line,
      modifiersUnitPaisa,
      lineSubtotalPaisa,
      explicitLineDiscount,
      remainingEligible: lineSubtotalPaisa - explicitLineDiscount,
    };
  });

  let subtotalPaisa = 0n;
  let totalExplicitLineDiscount = 0n;
  let totalRemainingEligible = 0n;
  for (const p of prepared) {
    subtotalPaisa += p.lineSubtotalPaisa;
    totalExplicitLineDiscount += p.explicitLineDiscount;
    totalRemainingEligible += p.remainingEligible;
  }

  // 2. Determine order-level discount and allocate deterministically
  let orderLevelDiscount = 0n;
  if (input.discountPaisa !== undefined) {
    if (input.discountPaisa < 0n || input.discountPaisa > totalRemainingEligible) {
      throw new AppError("Discount exceeds eligible subtotal", 422, "VALIDATION_ERROR");
    }
    orderLevelDiscount = input.discountPaisa;
  } else if (input.discountPercent !== undefined && input.discountPercent > 0) {
    if (
      !Number.isInteger(input.discountPercent) ||
      input.discountPercent < 0 ||
      input.discountPercent > 100
    ) {
      throw new AppError("Invalid discount percent", 422, "VALIDATION_ERROR");
    }
    orderLevelDiscount = applyBasisPoints(
      totalRemainingEligible,
      input.discountPercent * 100,
    );
  }

  const orderDiscountAllocations = allocateLargestRemainder(
    orderLevelDiscount,
    prepared.map((p) => p.remainingEligible),
  );

  const lineNetAmounts = prepared.map((p, i) => {
    const lineDiscount = p.explicitLineDiscount + orderDiscountAllocations[i]!;
    return {
      lineDiscount,
      netAmount: p.lineSubtotalPaisa - lineDiscount,
    };
  });

  const discountPaisa = totalExplicitLineDiscount + orderLevelDiscount;
  const netSubtotalPaisa = subtotalPaisa - discountPaisa;

  // 3. Service charge on discounted subtotal
  const serviceChargePaisa = applyBasisPoints(
    netSubtotalPaisa,
    input.serviceChargeBp,
  );
  const serviceChargeAllocations = allocateLargestRemainder(
    serviceChargePaisa,
    lineNetAmounts.map((l) => l.netAmount),
  );

  // 4. VAT calculation (exclusive vs inclusive)
  let taxableBasePaisa = 0n;
  let vatPaisa = 0n;
  const lineVatAllocations = prepared.map(() => 0n);

  if (input.taxMode === "exclusive") {
    const taxableWeights = prepared.map((p, i) => {
      if (p.line.taxCategory !== "taxable") return 0n;
      return (
        lineNetAmounts[i]!.netAmount +
        (input.serviceChargeTaxable ? serviceChargeAllocations[i]! : 0n)
      );
    });
    for (const w of taxableWeights) {
      taxableBasePaisa += w;
    }
    vatPaisa = applyBasisPoints(taxableBasePaisa, input.vatBp);
    const allocated = allocateLargestRemainder(vatPaisa, taxableWeights);
    for (let i = 0; i < allocated.length; i += 1) {
      lineVatAllocations[i] = allocated[i]!;
    }

    const preRoundTotal =
      netSubtotalPaisa + serviceChargePaisa + vatPaisa;
    const { rounded, roundingPaisa } = computeRoundingAdjustment(
      preRoundTotal,
      input.roundingUnitPaisa,
    );

    const lines: PricingLineOutput[] = prepared.map((p, i) => {
      const lineDiscountPaisa = lineNetAmounts[i]!.lineDiscount;
      const lineServiceChargePaisa = serviceChargeAllocations[i]!;
      const lineVatPaisa = lineVatAllocations[i]!;
      const lineTotalPaisa =
        lineNetAmounts[i]!.netAmount + lineServiceChargePaisa + lineVatPaisa;
      return {
        menuItemId: p.line.menuItemId,
        variantId: p.line.variantId,
        itemNameSnapshot: p.line.itemNameSnapshot,
        variantNameSnapshot: p.line.variantNameSnapshot,
        taxCategory: p.line.taxCategory,
        quantity: p.line.quantity,
        unitPricePaisa: p.line.unitPricePaisa,
        modifiersUnitPaisa: p.modifiersUnitPaisa,
        lineSubtotalPaisa: p.lineSubtotalPaisa,
        lineDiscountPaisa,
        lineServiceChargePaisa,
        lineVatPaisa,
        lineTotalPaisa,
        catalogVersion: p.line.catalogVersion,
        modifiers: p.line.modifiers,
      };
    });

    return {
      currency: "NPR",
      policyVersion: input.policyVersion,
      taxMode: input.taxMode,
      vatBp: input.vatBp,
      serviceChargeBp: input.serviceChargeBp,
      serviceChargeTaxable: input.serviceChargeTaxable,
      roundingUnitPaisa: input.roundingUnitPaisa,
      subtotalPaisa,
      discountPaisa,
      serviceChargePaisa,
      taxableBasePaisa,
      vatPaisa,
      roundingPaisa,
      totalPaisa: rounded,
      lines,
    };
  }

  // Inclusive tax mode: prices already include VAT; extract VAT without double-taxing
  const taxableInclusiveWeights = prepared.map((p, i) => {
    if (p.line.taxCategory !== "taxable") return 0n;
    return (
      lineNetAmounts[i]!.netAmount +
      (input.serviceChargeTaxable ? serviceChargeAllocations[i]! : 0n)
    );
  });
  let totalTaxableInclusive = 0n;
  for (const w of taxableInclusiveWeights) {
    totalTaxableInclusive += w;
  }
  vatPaisa = extractInclusiveVat(totalTaxableInclusive, input.vatBp);
  taxableBasePaisa = totalTaxableInclusive - vatPaisa;
  const allocated = allocateLargestRemainder(vatPaisa, taxableInclusiveWeights);
  for (let i = 0; i < allocated.length; i += 1) {
    lineVatAllocations[i] = allocated[i]!;
  }

  const preRoundTotal = netSubtotalPaisa + serviceChargePaisa;
  const { rounded, roundingPaisa } = computeRoundingAdjustment(
    preRoundTotal,
    input.roundingUnitPaisa,
  );

  const lines: PricingLineOutput[] = prepared.map((p, i) => {
    const lineDiscountPaisa = lineNetAmounts[i]!.lineDiscount;
    const lineServiceChargePaisa = serviceChargeAllocations[i]!;
    const lineVatPaisa = lineVatAllocations[i]!;
    const lineTotalPaisa = lineNetAmounts[i]!.netAmount + lineServiceChargePaisa;
    return {
      menuItemId: p.line.menuItemId,
      variantId: p.line.variantId,
      itemNameSnapshot: p.line.itemNameSnapshot,
      variantNameSnapshot: p.line.variantNameSnapshot,
      taxCategory: p.line.taxCategory,
      quantity: p.line.quantity,
      unitPricePaisa: p.line.unitPricePaisa,
      modifiersUnitPaisa: p.modifiersUnitPaisa,
      lineSubtotalPaisa: p.lineSubtotalPaisa,
      lineDiscountPaisa,
      lineServiceChargePaisa,
      lineVatPaisa,
      lineTotalPaisa,
      catalogVersion: p.line.catalogVersion,
      modifiers: p.line.modifiers,
    };
  });

  return {
    currency: "NPR",
    policyVersion: input.policyVersion,
    taxMode: input.taxMode,
    vatBp: input.vatBp,
    serviceChargeBp: input.serviceChargeBp,
    serviceChargeTaxable: input.serviceChargeTaxable,
    roundingUnitPaisa: input.roundingUnitPaisa,
    subtotalPaisa,
    discountPaisa,
    serviceChargePaisa,
    taxableBasePaisa,
    vatPaisa,
    roundingPaisa,
    totalPaisa: rounded,
    lines,
  };
}
