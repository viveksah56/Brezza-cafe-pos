import { AppError } from "@/error/app-error.js";
import type {
  GatewayAdapter,
  InitiateInput,
  InitiationResult,
  LookupInput,
  MerchantContext,
  VerificationResult,
} from "../../domain/payment.types.js";

const REQUEST_TIMEOUT_MS = 10_000;

function getKhaltiBaseUrl(env: "sandbox" | "live"): string {
  return env === "live"
    ? "https://khalti.com/api/v2/epayment"
    : "https://dev.khalti.com/api/v2/epayment";
}

function toSafePaisaNumber(paisa: bigint): number {
  if (paisa <= 0n || paisa > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new AppError("Amount out of safe provider bounds", 422, "INVALID_MONEY_FORMAT");
  }
  return Number(paisa);
}

const ALLOWED_KHALTI_CHECKOUT_HOSTS = new Set([
  "test-pay.khalti.com",
  "pay.khalti.com",
  "dev.khalti.com",
  "khalti.com",
]);

export function validateKhaltiPaymentUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    if (!ALLOWED_KHALTI_CHECKOUT_HOSTS.has(parsed.hostname.toLowerCase())) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function createKhaltiAdapter(fetchImpl: typeof fetch = fetch): GatewayAdapter {
  return {
    provider: "khalti",
  capabilities: {
    supportsDynamicQr: false,
    supportsHostedCheckout: true,
    supportsLookup: true,
    supportsWebhook: false,
    supportsRefund: true,
    requiresExternalCredentials: true,
  },

  async initiate(input: InitiateInput, ctx: MerchantContext): Promise<InitiationResult> {
    const secretKey = ctx.secrets.secretKey;
    if (!secretKey) {
      throw new AppError("Khalti secret key not configured", 422, "PROVIDER_NOT_CONFIGURED");
    }

    const baseUrl = getKhaltiBaseUrl(ctx.environment);
    const amountInt = toSafePaisaNumber(input.amountPaisa);

    let res: globalThis.Response;
    try {
      res = await fetchImpl(`${baseUrl}/initiate/`, {
        method: "POST",
        headers: {
          Authorization: `Key ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          return_url: input.returnUrl ?? "http://localhost:5173/pos/terminal",
          website_url: ctx.publicMetadata.websiteUrl ?? "http://localhost:5173",
          amount: amountInt,
          purchase_order_id: input.merchantRef,
          purchase_order_name: `Order ${input.orderNumber}`,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      return {
        status: "unknown",
        failureCode: "NETWORK_TIMEOUT",
        failureReason: "Khalti initiate timed out or failed; verification required",
      };
    }

    const data = (await res.json().catch(() => null)) as {
      pidx?: string;
      payment_url?: string;
      detail?: string;
    } | null;

    const safePaymentUrl = validateKhaltiPaymentUrl(data?.payment_url);
    if (!res.ok || !data?.pidx || !safePaymentUrl) {
      return {
        status: res.status >= 500 ? "unknown" : "failed",
        failureCode: !safePaymentUrl && data?.payment_url ? "UNTRUSTED_CHECKOUT_URL" : `KHALTI_HTTP_${res.status}`,
        failureReason: !safePaymentUrl && data?.payment_url
          ? "Khalti returned an untrusted payment_url host"
          : (data?.detail ?? "Khalti initiation failed"),
      };
    }

    return {
      status: "pending",
      externalRef: data.pidx,
      checkoutUrl: safePaymentUrl,
      evidenceType: "khalti_lookup",
      safeMetadata: { pidx: data.pidx },
    };
  },

  async lookup(input: LookupInput, ctx: MerchantContext): Promise<VerificationResult> {
    const secretKey = ctx.secrets.secretKey;
    if (!secretKey) {
      throw new AppError("Khalti secret key not configured", 422, "PROVIDER_NOT_CONFIGURED");
    }
    if (!input.externalRef) {
      return {
        status: "failed",
        failureCode: "MISSING_PIDX",
        failureReason: "Missing Khalti pidx for lookup",
      };
    }

    const baseUrl = getKhaltiBaseUrl(ctx.environment);
    let res: globalThis.Response;
    try {
      res = await fetchImpl(`${baseUrl}/lookup/`, {
        method: "POST",
        headers: {
          Authorization: `Key ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pidx: input.externalRef }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      return {
        status: "unknown",
        failureCode: "NETWORK_TIMEOUT",
        failureReason: "Khalti lookup timed out",
      };
    }

    const data = (await res.json().catch(() => null)) as {
      pidx?: string;
      total_amount?: number;
      status?: string;
      transaction_id?: string | null;
    } | null;

    // Khalti KPG-2 can return non-2xx (e.g. 400) with a valid JSON payment status body (Expired / User canceled)
    const mappedStatus = (data?.status ?? "").trim();
    if (!data || (!res.ok && !mappedStatus)) {
      return {
        status: res.status >= 500 ? "unknown" : "failed",
        failureCode: `KHALTI_LOOKUP_${res.status}`,
        failureReason: "Khalti lookup request failed",
      };
    }

    if (mappedStatus === "Completed") {
      if (
        typeof data.total_amount !== "number" ||
        !Number.isSafeInteger(data.total_amount)
      ) {
        return {
          status: "unknown",
          failureCode: "INVALID_PROVIDER_AMOUNT",
          failureReason: "Malformed Khalti total_amount",
        };
      }
      const observedPaisa = BigInt(data.total_amount);
      if (observedPaisa !== input.expectedAmountPaisa) {
        return {
          status: "unknown",
          failureCode: "AMOUNT_MISMATCH",
          failureReason: "Khalti verified amount differs from expected amount; routed to reconciliation",
          safeMetadata: { pidx: data.pidx, observedPaisa: observedPaisa.toString() },
        };
      }
      return {
        status: "succeeded",
        providerTxnId: data.transaction_id ?? data.pidx ?? input.externalRef,
        verifiedAmountPaisa: observedPaisa,
        evidenceType: "khalti_lookup",
        safeMetadata: { pidx: data.pidx, khaltiStatus: mappedStatus },
      };
    }

    if (mappedStatus === "Pending" || mappedStatus === "Initiated") {
      return { status: "pending", safeMetadata: { khaltiStatus: mappedStatus } };
    }
    if (mappedStatus === "Expired") {
      return { status: "expired", safeMetadata: { khaltiStatus: mappedStatus } };
    }
    if (mappedStatus === "User canceled" || mappedStatus === "Failed") {
      return {
        status: "failed",
        failureCode: "KHALTI_FAILED",
        failureReason: `Khalti status: ${mappedStatus}`,
      };
    }
    if (mappedStatus === "Refunded" || mappedStatus === "Partially refunded") {
      return {
        status: "unknown",
        failureCode: "KHALTI_REFUND_RECONCILIATION",
        failureReason: `Khalti status ${mappedStatus} requires refund reconciliation`,
        safeMetadata: { khaltiStatus: mappedStatus },
      };
    }
    return { status: "unknown", safeMetadata: { khaltiStatus: mappedStatus } };
  },
  };
}

export const khaltiAdapter = createKhaltiAdapter();
