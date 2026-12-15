import type { GatewayAdapter } from "../../domain/payment.types.js";

export const manualCardAdapter: GatewayAdapter = {
  provider: "manual_card",
  capabilities: {
    supportsDynamicQr: false,
    supportsHostedCheckout: false,
    supportsLookup: false,
    supportsWebhook: false,
    supportsRefund: false,
    requiresExternalCredentials: false,
  },

  async initiate(input) {
    return {
      status: "succeeded",
      externalRef: input.merchantRef,
      evidenceType: "manual_recorded",
      safeMetadata: { method: "manual_card_terminal" },
    };
  },

  async lookup(input) {
    return {
      status: "succeeded",
      verifiedAmountPaisa: input.expectedAmountPaisa,
      evidenceType: "manual_recorded",
    };
  },
};
