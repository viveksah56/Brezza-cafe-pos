import { AppError } from "@/error/app-error.js";
import type { GatewayAdapter } from "../../domain/payment.types.js";

export const nepalpayAdapter: GatewayAdapter = {
  provider: "nepalpay",
  capabilities: {
    supportsDynamicQr: true,
    supportsHostedCheckout: false,
    supportsLookup: true,
    supportsWebhook: true,
    supportsRefund: false,
    requiresExternalCredentials: true,
  },

  async initiate() {
    throw new AppError(
      "NEPALPAY dynamic QR requires official NCHL/acquirer merchant enrollment and sandbox access (BLOCKED_EXTERNAL)",
      503,
      "BLOCKED_EXTERNAL",
    );
  },

  async lookup() {
    throw new AppError(
      "NEPALPAY verification requires official NCHL/acquirer enrollment (BLOCKED_EXTERNAL)",
      503,
      "BLOCKED_EXTERNAL",
    );
  },
};
