import { parsePaisaString } from "@/modules/pricing/domain/money.js";

const ALLOWED_WSS_HOSTS = new Set([
  "dev-ws.fonepay.com",
  "ws.fonepay.com",
  "dev-clientapi.fonepay.com",
  "clientapi.fonepay.com",
]);

export function validateFonepayWebSocketUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "wss:") return null;
    if (!ALLOWED_WSS_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface FonepayStatusResponse {
  prn?: string;
  merchantCode?: string;
  paymentStatus?: string;
  traceId?: string | number;
  amount?: string | number;
  currency?: string;
  message?: string;
}

export interface MappedFonepayVerification {
  status: "succeeded" | "pending" | "failed" | "unknown";
  providerTxnId?: string;
  verifiedAmountPaisa?: bigint;
  reason?: string;
}

/**
 * Authoritatively validates a Fonepay status enquiry response (BREZZA-PAY-PHASE-03 §7).
 * - Rejects merchant/PRN mismatches.
 * - Requires explicit amount evidence matching expectedAmountPaisa before returning `succeeded`;
 *   if amount evidence is missing on a claimed "success", returns `unknown` for reconciliation.
 */
export function mapFonepayStatusResponse(
  response: FonepayStatusResponse,
  expected: {
    prn: string;
    merchantCode: string;
    expectedAmountPaisa: bigint;
  },
): MappedFonepayVerification {
  if (response.prn && response.prn !== expected.prn) {
    return { status: "failed", reason: "PRN mismatch in provider status response" };
  }
  if (response.merchantCode && response.merchantCode !== expected.merchantCode) {
    return { status: "failed", reason: "Merchant code mismatch in provider status response" };
  }

  const rawState = (response.paymentStatus ?? "").trim().toLowerCase();
  if (rawState === "pending" || rawState === "initiated") {
    return { status: "pending", reason: response.message ?? "Awaiting customer payment" };
  }
  if (rawState === "failed" || rawState === "cancelled" || rawState === "expired") {
    return { status: "failed", reason: response.message ?? `Provider reported ${rawState}` };
  }

  if (rawState === "success" || rawState === "completed") {
    if (response.currency && response.currency.toUpperCase() !== "NPR") {
      return { status: "unknown", reason: `Unexpected currency ${response.currency}; requires reconciliation` };
    }
    if (response.amount === undefined || response.amount === null || String(response.amount).trim() === "") {
      return {
        status: "unknown",
        ...(response.traceId !== undefined ? { providerTxnId: String(response.traceId) } : {}),
        reason: "Provider status omitted paid amount evidence; routed to reconciliation",
      };
    }

    const amountStr = String(response.amount).trim();
    const parts = amountStr.split(".");
    const rupees = BigInt(parts[0] || "0");
    const frac = (parts[1] ?? "00").padEnd(2, "0").slice(0, 2);
    const observedPaisa = parsePaisaString((rupees * 100n + BigInt(frac)).toString());

    if (observedPaisa !== expected.expectedAmountPaisa) {
      return {
        status: "unknown",
        ...(response.traceId !== undefined ? { providerTxnId: String(response.traceId) } : {}),
        verifiedAmountPaisa: observedPaisa,
        reason: "Observed Fonepay amount differs from expected amount; routed to reconciliation",
      };
    }

    return {
      status: "succeeded",
      ...(response.traceId !== undefined ? { providerTxnId: String(response.traceId) } : {}),
      verifiedAmountPaisa: observedPaisa,
    };
  }

  return { status: "unknown", reason: response.message ?? "Unrecognized Fonepay status" };
}
