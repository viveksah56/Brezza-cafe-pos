export function computeOrderMoney(
  subtotalPaisa: bigint,
  discountBp: number,
  vatBp = 1300,
  serviceChargeBp = 0,
) {
  const discountPaisa = (subtotalPaisa * BigInt(discountBp)) / 10000n;
  const afterDiscount = subtotalPaisa - discountPaisa;
  const serviceChargePaisa = (afterDiscount * BigInt(serviceChargeBp)) / 10000n;
  const taxableBasePaisa = afterDiscount + serviceChargePaisa;
  const vatPaisa = (taxableBasePaisa * BigInt(vatBp)) / 10000n;
  const totalPaisa = taxableBasePaisa + vatPaisa;
  return {
    subtotalPaisa,
    discountPaisa,
    serviceChargePaisa,
    taxableBasePaisa,
    vatPaisa,
    totalPaisa,
    subtotalNpr: Number(subtotalPaisa / 100n),
    discountNpr: Number(discountPaisa / 100n),
    vatNpr: Number(vatPaisa / 100n),
    totalNpr: Number(totalPaisa / 100n),
  };
}
