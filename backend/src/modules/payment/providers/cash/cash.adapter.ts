import type { GatewayAdapter } from "../../domain/payment.types.js";

export const cashAdapter: GatewayAdapter = {
  provider: "cash",
  capabilities: {
    supportsDynamicQr: false,
    supportsHostedCheckout: false,
    supportsLookup: false,
    supportsWebhook: false,
    supportsRefund: true,
    requiresExternalCredentials: false,
  },

  async initiate(input) {
    return {
      status: "succeeded",
      externalRef: input.merchantRef,
      providerTxnId: `CASH-${input.intentId.slice(0, 8)}`,
      evidenceType: "cash_drawer",
      safeMetadata: { method: "cash_drawer" },
    };
  },

  async lookup(input) {
    return {
      status: "succeeded",
      providerTxnId: `CASH-${input.intentId.slice(0, 8)}`,
      verifiedAmountPaisa: input.expectedAmountPaisa,
      evidenceType: "cash_drawer",
    };
  },

  async refund(input) {
    return {
      status: "succeeded",
      providerRefundId: `CASH-REF-${input.refundId.slice(0, 8)}`,
    };
  },
};
