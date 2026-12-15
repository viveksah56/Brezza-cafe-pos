export function roundToUnitHalfUp(amount: bigint, unitPaisa: number): bigint {
  if (!Number.isInteger(unitPaisa) || unitPaisa < 1) {
    throw new RangeError("roundingUnitPaisa must be a positive integer");
  }
  if (unitPaisa === 1) return amount;
  const unit = BigInt(unitPaisa);
  if (amount >= 0n) {
    return ((amount + unit / 2n) / unit) * unit;
  }
  return -((-amount + unit / 2n) / unit) * unit;
}

export function computeRoundingAdjustment(
  amount: bigint,
  unitPaisa: number,
): { rounded: bigint; roundingPaisa: bigint } {
  const rounded = roundToUnitHalfUp(amount, unitPaisa);
  return {
    rounded,
    roundingPaisa: rounded - amount,
  };
}
