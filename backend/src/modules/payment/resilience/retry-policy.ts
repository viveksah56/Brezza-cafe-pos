export interface RetryPolicyConfig {
  baseDelayMs: number;
  maxDelayMs: number;
  maxAttempts: number;
  jitterRatio: number;
}

export const VERIFICATION_RETRY_POLICY: RetryPolicyConfig = {
  baseDelayMs: 5_000,
  maxDelayMs: 60_000,
  maxAttempts: 8,
  jitterRatio: 0.25,
};

/**
 * Computes bounded exponential backoff with deterministic or random jitter
 * for READ-ONLY payment verification retries (BREZZA-PAY-PHASE-02 §6).
 * Never use for blind retries of unknown money-moving initiations or refunds.
 */
export function calculateNextRetryDelayMs(
  attemptNumber: number,
  policy: RetryPolicyConfig = VERIFICATION_RETRY_POLICY,
  randomFn: () => number = Math.random,
): number {
  const safeAttempt = Math.max(1, Math.floor(attemptNumber));
  const exp = Math.min(policy.maxDelayMs, policy.baseDelayMs * 2 ** (safeAttempt - 1));
  const jitterSpan = exp * policy.jitterRatio;
  const jitterOffset = (randomFn() * 2 - 1) * jitterSpan;
  return Math.max(250, Math.round(exp + jitterOffset));
}

export function shouldRetryVerification(
  attemptNumber: number,
  policy: RetryPolicyConfig = VERIFICATION_RETRY_POLICY,
): boolean {
  return attemptNumber < policy.maxAttempts;
}
