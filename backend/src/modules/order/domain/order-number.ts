import type { Prisma } from "../../../../generated/prisma/client.js";

export function getKathmanduBusinessDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Atomically increments the operational order counter for (tenantId, outletId, businessDate)
 * using PostgreSQL UPSERT ... RETURNING inside the caller's RLS-scoped transaction.
 * Numbers are operational only (not fiscal) and are never recycled on cancellation.
 */
export async function allocateNextOrderNumber(
  tx: Prisma.TransactionClient,
  tenantId: string,
  outletId: string,
  businessDate: string = getKathmanduBusinessDate(),
): Promise<{ sequenceValue: number; orderNumber: string }> {
  const rows = await tx.$queryRaw<Array<{ last_value: number }>>`
    INSERT INTO public.order_sequences (
      sequence_id,
      tenant_id,
      outlet_id,
      business_date,
      last_value,
      updated_at
    )
    VALUES (
      gen_random_uuid(),
      ${tenantId}::uuid,
      ${outletId}::uuid,
      ${businessDate},
      1,
      NOW()
    )
    ON CONFLICT (tenant_id, outlet_id, business_date)
    DO UPDATE SET
      last_value = public.order_sequences.last_value + 1,
      updated_at = NOW()
    RETURNING last_value
  `;

  const sequenceValue = Number(rows[0]?.last_value ?? 1);
  const compactDate = businessDate.replace(/-/g, "");
  const orderNumber = `ORD-${compactDate}-${String(sequenceValue).padStart(4, "0")}`;
  return { sequenceValue, orderNumber };
}
