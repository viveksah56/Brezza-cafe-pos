export type TaxMode = "exclusive" | "inclusive";
export type TaxCategory = "taxable" | "exempt";

export interface PricingModifierInput {
  modifierId: string;
  titleSnapshot: string;
  priceDeltaPaisa: bigint;
  quantity: number;
}

export interface PricingLineInput {
  menuItemId: string;
  variantId: string | null;
  itemNameSnapshot: string;
  variantNameSnapshot: string | null;
  taxCategory: TaxCategory;
  quantity: number;
  unitPricePaisa: bigint;
  lineDiscountPaisa?: bigint;
  catalogVersion: bigint;
  modifiers: readonly PricingModifierInput[];
}

export interface PricingEngineInput {
  currency: "NPR";
  policyVersion: string;
  taxMode: TaxMode;
  vatBp: number;
  serviceChargeBp: number;
  serviceChargeTaxable: boolean;
  roundingUnitPaisa: number;
  discountPercent?: number;
  discountPaisa?: bigint;
  lines: readonly PricingLineInput[];
}

export interface PricingLineOutput {
  menuItemId: string;
  variantId: string | null;
  itemNameSnapshot: string;
  variantNameSnapshot: string | null;
  taxCategory: TaxCategory;
  quantity: number;
  unitPricePaisa: bigint;
  modifiersUnitPaisa: bigint;
  lineSubtotalPaisa: bigint;
  lineDiscountPaisa: bigint;
  lineServiceChargePaisa: bigint;
  lineVatPaisa: bigint;
  lineTotalPaisa: bigint;
  catalogVersion: bigint;
  modifiers: readonly PricingModifierInput[];
}

export interface PricingEngineOutput {
  currency: "NPR";
  policyVersion: string;
  taxMode: TaxMode;
  vatBp: number;
  serviceChargeBp: number;
  serviceChargeTaxable: boolean;
  roundingUnitPaisa: number;
  subtotalPaisa: bigint;
  discountPaisa: bigint;
  serviceChargePaisa: bigint;
  taxableBasePaisa: bigint;
  vatPaisa: bigint;
  roundingPaisa: bigint;
  totalPaisa: bigint;
  lines: readonly PricingLineOutput[];
}
