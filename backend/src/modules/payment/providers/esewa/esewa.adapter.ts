import crypto from "node:crypto";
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

export function paisaToRupeeStringExact(paisa: bigint): string {
  const rupees = paisa / 100n;
  const rem = paisa % 100n;
  if (rem === 0n) return rupees.toString(10);
  return `${rupees.toString(10)}.${rem.toString(10).padStart(2, "0")}`;
}

export function signEsewaPayload(
  message: string,
  secretKey: string,
): string {
  return crypto
    .createHmac("sha256", secretKey)
    .update(message, "utf8")
    .digest("base64");
}

export function verifyEsewaSignatureConstantTime(
  message: string,
  providedSignature: string,
  secretKey: string,
): boolean {
  const expected = signEsewaPayload(message, secretKey);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(providedSignature, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function getEsewaFormUrl(env: "sandbox" | "live"): string {
  return env === "live"
    ? "https://epay.esewa.com.np/api/epay/main/v2/form"
    : "https://rc-epay.esewa.com.np/api/epay/main/v2/form";
}

function getEsewaStatusUrl(env: "sandbox" | "live"): string {
  return env === "live"
    ? "https://epay.esewa.com.np/api/epay/transaction/status/"
    : "https://rc.esewa.com.np/api/epay/transaction/status/";
}

export function createEsewaAdapter(fetchImpl: typeof fetch = fetch): GatewayAdapter {
  return {
    provider: "esewa",
  capabilities: {
    supportsDynamicQr: false,
    supportsHostedCheckout: true,
    supportsLookup: true,
    supportsWebhook: false,
    supportsRefund: false,
    requiresExternalCredentials: true,
  },

  async initiate(input: InitiateInput, ctx: MerchantContext): Promise<InitiationResult> {
    const secretKey = ctx.secrets.secretKey;
    const productCode = ctx.publicMetadata.productCode;
    if (!secretKey || !productCode) {
      throw new AppError(
        "eSewa productCode and secretKey must be configured",
        422,
        "PROVIDER_NOT_CONFIGURED",
      );
    }

    const totalAmount = paisaToRupeeStringExact(input.amountPaisa);
    const txUuid = input.merchantRef;
    const signedFieldNames = "total_amount,transaction_uuid,product_code";
    const message = `total_amount=${totalAmount},transaction_uuid=${txUuid},product_code=${productCode}`;
    const signature = signEsewaPayload(message, secretKey);

    return {
      status: "pending",
      externalRef: txUuid,
      checkoutUrl: getEsewaFormUrl(ctx.environment),
      evidenceType: "esewa_epay_verified",
      formFields: {
        amount: totalAmount,
        tax_amount: "0",
        total_amount: totalAmount,
        transaction_uuid: txUuid,
        product_code: productCode,
        product_service_charge: "0",
        product_delivery_charge: "0",
        success_url: input.returnUrl ?? "http://localhost:5173/pos/terminal",
        failure_url: input.returnUrl ?? "http://localhost:5173/pos/terminal",
        signed_field_names: signedFieldNames,
        signature,
      },
      safeMetadata: { transactionUuid: txUuid, productCode },
    };
  },

  async lookup(input: LookupInput, ctx: MerchantContext): Promise<VerificationResult> {
    const productCode = ctx.publicMetadata.productCode;
    if (!productCode || !ctx.secrets.secretKey) {
      throw new AppError("eSewa credentials not configured", 422, "PROVIDER_NOT_CONFIGURED");
    }

    const txUuid = input.externalRef ?? input.merchantRef;
    const totalAmount = paisaToRupeeStringExact(input.expectedAmountPaisa);

    // If caller forwarded base64 callback data, verify signature first
    if (input.extraPayload?.data) {
      try {
        const decoded = JSON.parse(
          Buffer.from(input.extraPayload.data, "base64").toString("utf8"),
        ) as Record<string, string>;
        const signedFields = (decoded.signed_field_names ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const msg = signedFields.map((f) => `${f}=${decoded[f] ?? ""}`).join(",");
        if (
          !decoded.signature ||
          !verifyEsewaSignatureConstantTime(msg, decoded.signature, ctx.secrets.secretKey)
        ) {
          return {
            status: "failed",
            failureCode: "INVALID_SIGNATURE",
            failureReason: "eSewa callback signature verification failed",
          };
        }
      } catch {
        return {
          status: "failed",
          failureCode: "INVALID_CALLBACK_PAYLOAD",
          failureReason: "Malformed eSewa callback payload",
        };
      }
    }

    // Independent status verification call
    const url = new URL(getEsewaStatusUrl(ctx.environment));
    url.searchParams.set("product_code", productCode);
    url.searchParams.set("total_amount", totalAmount);
    url.searchParams.set("transaction_uuid", txUuid);

    let res: globalThis.Response;
    try {
      res = await fetchImpl(url.toString(), {
        method: "GET",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      return {
        status: "unknown",
        failureCode: "NETWORK_TIMEOUT",
        failureReason: "eSewa status lookup timed out",
      };
    }

    const body = (await res.json().catch(() => null)) as {
      status?: string;
      ref_id?: string | null;
      total_amount?: number | string;
    } | null;

    if (!res.ok || !body) {
      return {
        status: res.status >= 500 ? "unknown" : "failed",
        failureCode: `ESEWA_HTTP_${res.status}`,
        failureReason: "eSewa status lookup failed",
      };
    }

    const st = (body.status ?? "").toUpperCase();
    if (st === "COMPLETE") {
      if (body.total_amount !== undefined && body.total_amount !== null) {
        const normalized = String(body.total_amount).replace(/,/g, "").trim();
        const parts = normalized.split(".");
        const rupees = BigInt(parts[0] || "0");
        const frac = (parts[1] ?? "00").padEnd(2, "0").slice(0, 2);
        const observedPaisa = rupees * 100n + BigInt(frac);
        if (observedPaisa !== input.expectedAmountPaisa) {
          return {
            status: "unknown",
            failureCode: "AMOUNT_MISMATCH",
            failureReason: "eSewa verified amount differs from expected amount; routed to reconciliation",
            safeMetadata: { esewaStatus: st, observedPaisa: observedPaisa.toString() },
          };
        }
      }
      return {
        status: "succeeded",
        providerTxnId: body.ref_id ?? txUuid,
        verifiedAmountPaisa: input.expectedAmountPaisa,
        evidenceType: "esewa_epay_verified",
        safeMetadata: { esewaStatus: st, refId: body.ref_id ?? null },
      };
    }
    if (st === "PENDING") {
      return { status: "pending", safeMetadata: { esewaStatus: st } };
    }
    if (st === "AMBIGUOUS" || st === "FULL_REFUND" || st === "PARTIAL_REFUND") {
      return {
        status: "unknown",
        failureCode: `ESEWA_${st}`,
        failureReason: `eSewa status ${st} requires verification or refund reconciliation`,
        safeMetadata: { esewaStatus: st },
      };
    }
    if (st === "NOT_FOUND" || st === "CANCELED") {
      return {
        status: "failed",
        failureCode: `ESEWA_${st}`,
        failureReason: `eSewa status: ${st}`,
      };
    }
    return { status: "unknown", safeMetadata: { esewaStatus: st } };
  },
  };
}

export const esewaAdapter = createEsewaAdapter();
