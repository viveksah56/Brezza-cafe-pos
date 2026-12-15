import { AppError } from "@/error/app-error.js";
import type { GatewayAdapter, MerchantContext } from "../../domain/payment.types.js";
import { mapFonepayStatusResponse, validateFonepayWebSocketUrl } from "./fonepay.mapper.js";
import {
  generateFonepayPrn,
  paisaToFonepayAmount,
  signFonepayQrRequest,
  signFonepayStatusRequest,
} from "./fonepay.signature.js";

const FONEPAY_ENDPOINTS = {
  sandbox: {
    qrDownload:
      "https://dev-clientapi.fonepay.com/api/merchant/merchantDetailsForThirdParty/thirdPartyDynamicQrDownload",
    statusEnquiry:
      "https://dev-clientapi.fonepay.com/api/merchant/merchantDetailsForThirdParty/thirdPartyDynamicQrGetStatus",
  },
  live: {
    qrDownload:
      "https://clientapi.fonepay.com/api/merchant/merchantDetailsForThirdParty/thirdPartyDynamicQrDownload",
    statusEnquiry:
      "https://clientapi.fonepay.com/api/merchant/merchantDetailsForThirdParty/thirdPartyDynamicQrGetStatus",
  },
} as const;

export interface FonepayCredentials {
  merchantCode: string;
  username: string;
  password: string;
  secretKey: string;
}

function extractCredentials(ctx: MerchantContext): FonepayCredentials {
  const merchantCode = ctx.publicMetadata.merchantCode ?? ctx.secrets.merchantCode;
  const username = ctx.secrets.username;
  const password = ctx.secrets.password;
  const secretKey = ctx.secrets.secretKey;

  if (!merchantCode || !username || !password || !secretKey) {
    throw new AppError(
      "Fonepay dynamic QR requires official merchant/acquirer enrollment and credentials (BLOCKED_EXTERNAL)",
      503,
      "BLOCKED_EXTERNAL",
    );
  }
  return { merchantCode, username, password, secretKey };
}

export function createFonepayAdapter(fetchImpl: typeof fetch = fetch): GatewayAdapter {
  return {
    provider: "fonepay",
    capabilities: {
      supportsDynamicQr: true,
      supportsHostedCheckout: false,
      supportsLookup: true,
      supportsWebhook: true,
      supportsRefund: false,
      requiresExternalCredentials: true,
    },

    async initiate(input, ctx) {
      const creds = extractCredentials(ctx);
      const envKey = ctx.environment === "live" ? "live" : "sandbox";
      const url = FONEPAY_ENDPOINTS[envKey].qrDownload;
      const amount = paisaToFonepayAmount(input.amountPaisa);
      const prn = generateFonepayPrn(input.intentId);
      const remarks1 = input.orderNumber.slice(0, 40);
      const remarks2 = "BrezzaPOS";

      const dataValidation = signFonepayQrRequest({
        amount,
        prn,
        merchantCode: creds.merchantCode,
        remarks1,
        remarks2,
        secretKey: creds.secretKey,
      });

      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount,
          remarks1,
          remarks2,
          prn,
          merchantCode: creds.merchantCode,
          dataValidation,
          username: creds.username,
          password: creds.password,
        }),
      });

      if (!res.ok) {
        throw new AppError(
          `Fonepay QR initiation returned HTTP ${res.status}`,
          502,
          "PROVIDER_5XX",
        );
      }

      const body = (await res.json()) as {
        qrMessage?: string;
        thirdpartyQrWebSocketUrl?: string;
        success?: boolean;
        message?: string;
      };

      if (!body.qrMessage) {
        throw new AppError(
          body.message ?? "Fonepay response did not include a QR payload",
          502,
          "PROVIDER_INVALID_RESPONSE",
        );
      }

      const safeWsUrl = validateFonepayWebSocketUrl(body.thirdpartyQrWebSocketUrl);

      return {
        status: "pending",
        externalRef: prn,
        qrPayload: body.qrMessage,
        evidenceType: "fonepay_verified",
        safeMetadata: {
          prn,
          ...(safeWsUrl ? { websocketUrl: safeWsUrl } : {}),
        },
      };
    },

    async lookup(input, ctx) {
      const creds = extractCredentials(ctx);
      const envKey = ctx.environment === "live" ? "live" : "sandbox";
      const url = FONEPAY_ENDPOINTS[envKey].statusEnquiry;
      const prn = input.externalRef ?? generateFonepayPrn(input.intentId);

      const dataValidation = signFonepayStatusRequest({
        prn,
        merchantCode: creds.merchantCode,
        secretKey: creds.secretKey,
      });

      const res = await fetchImpl(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prn,
          merchantCode: creds.merchantCode,
          dataValidation,
          username: creds.username,
          password: creds.password,
        }),
      });

      if (!res.ok) {
        return {
          status: "unknown",
          evidenceType: "fonepay_verified",
          failureReason: `Fonepay status enquiry returned HTTP ${res.status}`,
        };
      }

      const body = (await res.json()) as Record<string, unknown>;
      const mapped = mapFonepayStatusResponse(body, {
        prn,
        merchantCode: creds.merchantCode,
        expectedAmountPaisa: input.expectedAmountPaisa,
      });

      return {
        status: mapped.status,
        ...(mapped.providerTxnId ? { providerTxnId: mapped.providerTxnId } : {}),
        ...(mapped.verifiedAmountPaisa !== undefined
          ? { verifiedAmountPaisa: mapped.verifiedAmountPaisa }
          : {}),
        evidenceType: "fonepay_verified",
        ...(mapped.reason ? { failureReason: mapped.reason } : {}),
      };
    },
  };
}

export const fonepayAdapter = createFonepayAdapter();
