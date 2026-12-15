import { prisma } from "@/lib/dbConnect.js";
import {
  calculateNextRetryDelayMs,
  shouldRetryVerification,
  VERIFICATION_RETRY_POLICY,
} from "../resilience/retry-policy.js";

export interface RecoveryPassResult {
  scanned: number;
  escalated: number;
  retainedUnknown: number;
}

/**
 * Durable Payment Recovery Worker (BREZZA-PAY-PHASE-02 §7).
 * Scans unresolved `pending` / `unknown` intents past expiry or stale threshold.
 * CRITICAL INVARIANT: Never converts an unresolved `unknown` intent into `failed`
 * merely because its retry budget expired — escalates for manual provider reconciliation.
 */
export async function runPaymentRecoverySweep(options?: {
  batchSize?: number;
  now?: Date;
}): Promise<RecoveryPassResult> {
  const batchSize = options?.batchSize ?? 25;
  const now = options?.now ?? new Date();
  let scanned = 0;
  let escalated = 0;
  let retainedUnknown = 0;

  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.is_platform_admin', 'true', true)`;

    const dueIntents = await tx.$queryRaw<
      Array<{
        intent_id: string;
        tenant_id: string;
        outlet_id: string;
        provider: string;
        environment: string;
        status: string;
        requested_paisa: bigint;
        external_ref: string | null;
      }>
    >`
      SELECT intent_id, tenant_id, outlet_id, provider, environment, status, requested_paisa, external_ref
      FROM public.payment_intents
      WHERE status IN ('pending', 'unknown')
        AND expires_at <= ${now}
      ORDER BY updated_at ASC
      LIMIT ${batchSize}
      FOR UPDATE SKIP LOCKED
    `;

    for (const row of dueIntents) {
      scanned += 1;
      const attemptCount = await tx.paymentAttempt.count({
        where: { tenantId: row.tenant_id, intentId: row.intent_id },
      });

      if (!shouldRetryVerification(attemptCount, VERIFICATION_RETRY_POLICY)) {
        // Retry budget exhausted: keep status `unknown` (NEVER mark failed!) and escalate
        await tx.paymentIntent.update({
          where: { intentId: row.intent_id },
          data: {
            status: "unknown",
            failureCode: "RECOVERY_ESCALATED",
            failureReason: "Verification retry budget exhausted; escalated for manual provider reconciliation",
          },
        });
        escalated += 1;
      } else {
        // Retain reservation in `unknown` and push next probe window using bounded backoff
        const nextDelayMs = calculateNextRetryDelayMs(attemptCount + 1);
        await tx.paymentIntent.update({
          where: { intentId: row.intent_id },
          data: {
            status: "unknown",
            expiresAt: new Date(now.getTime() + nextDelayMs),
          },
        });
        retainedUnknown += 1;
      }
    }
  });

  if (scanned > 0) {
    console.info(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "info",
        service: "chiyapos-api",
        event: "payment.recovery_sweep",
        scanned,
        escalated,
        retainedUnknown,
      }),
    );
  }

  return { scanned, escalated, retainedUnknown };
}
