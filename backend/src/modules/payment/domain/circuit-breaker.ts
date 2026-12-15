import type { GatewayProviderType } from "./payment.types.js";

export type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

export interface CircuitSnapshot {
  scopeKey: string;
  state: CircuitState;
  consecutiveFailures: number;
  openedAt: string | null;
  nextProbeAt: string | null;
  lastErrorCode: string | null;
}

interface InternalCircuit {
  state: CircuitState;
  consecutiveFailures: number;
  openedAtMs: number | null;
  lastErrorCode: string | null;
}

const DEFAULT_FAILURE_THRESHOLD = 5;
const DEFAULT_COOLDOWN_MS = 30_000;

/**
 * Per-provider and per-merchant-config circuit breaker (BREZZA-PAYMENT-001 §14).
 * Separates provider-wide outages from individual merchant credential failures.
 * Never initiates real charges as health probes.
 */
export class PaymentCircuitBreaker {
  private readonly circuits = new Map<string, InternalCircuit>();
  private readonly failureThreshold: number;
  private readonly cooldownMs: number;

  constructor(options?: { failureThreshold?: number; cooldownMs?: number }) {
    this.failureThreshold = options?.failureThreshold ?? DEFAULT_FAILURE_THRESHOLD;
    this.cooldownMs = options?.cooldownMs ?? DEFAULT_COOLDOWN_MS;
  }

  private getOrCreate(scopeKey: string): InternalCircuit {
    let entry = this.circuits.get(scopeKey);
    if (!entry) {
      entry = {
        state: "CLOSED",
        consecutiveFailures: 0,
        openedAtMs: null,
        lastErrorCode: null,
      };
      this.circuits.set(scopeKey, entry);
    }
    return entry;
  }

  public getState(scopeKey: string, nowMs = Date.now()): CircuitState {
    const entry = this.getOrCreate(scopeKey);
    if (
      entry.state === "OPEN" &&
      entry.openedAtMs !== null &&
      nowMs - entry.openedAtMs >= this.cooldownMs
    ) {
      entry.state = "HALF_OPEN";
    }
    return entry.state;
  }

  public canAttempt(scopeKey: string, nowMs = Date.now()): boolean {
    const state = this.getState(scopeKey, nowMs);
    return state === "CLOSED" || state === "HALF_OPEN";
  }

  public recordSuccess(scopeKey: string): void {
    const entry = this.getOrCreate(scopeKey);
    entry.state = "CLOSED";
    entry.consecutiveFailures = 0;
    entry.openedAtMs = null;
    entry.lastErrorCode = null;
  }

  public recordFailure(scopeKey: string, errorCode: string, nowMs = Date.now()): CircuitState {
    const entry = this.getOrCreate(scopeKey);
    entry.consecutiveFailures += 1;
    entry.lastErrorCode = errorCode;

    if (entry.state === "HALF_OPEN" || entry.consecutiveFailures >= this.failureThreshold) {
      entry.state = "OPEN";
      entry.openedAtMs = nowMs;
    }
    return entry.state;
  }

  public snapshot(scopeKey: string, nowMs = Date.now()): CircuitSnapshot {
    const state = this.getState(scopeKey, nowMs);
    const entry = this.getOrCreate(scopeKey);
    return {
      scopeKey,
      state,
      consecutiveFailures: entry.consecutiveFailures,
      openedAt: entry.openedAtMs ? new Date(entry.openedAtMs).toISOString() : null,
      nextProbeAt:
        state === "OPEN" && entry.openedAtMs
          ? new Date(entry.openedAtMs + this.cooldownMs).toISOString()
          : null,
      lastErrorCode: entry.lastErrorCode,
    };
  }

  public listSnapshots(nowMs = Date.now()): CircuitSnapshot[] {
    return Array.from(this.circuits.keys()).map((k) => this.snapshot(k, nowMs));
  }

  public reset(scopeKey?: string): void {
    if (scopeKey) {
      this.circuits.delete(scopeKey);
    } else {
      this.circuits.clear();
    }
  }
}

export function providerScopeKey(provider: GatewayProviderType, environment: string): string {
  return `provider:${provider}:${environment}`;
}

export function merchantScopeKey(configId: string): string {
  return `merchant:${configId}`;
}

export const paymentCircuitBreaker = new PaymentCircuitBreaker();
