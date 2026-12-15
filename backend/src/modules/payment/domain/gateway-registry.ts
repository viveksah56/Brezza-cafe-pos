import { AppError } from "@/error/app-error.js";
import type { GatewayAdapter, GatewayProviderType } from "./payment.types.js";
import { cashAdapter } from "../providers/cash/cash.adapter.js";
import { manualCardAdapter } from "../providers/card/manual-card.adapter.js";
import { khaltiAdapter } from "../providers/khalti/khalti.adapter.js";
import { esewaAdapter } from "../providers/esewa/esewa.adapter.js";
import { fonepayAdapter } from "../providers/fonepay/fonepay.adapter.js";
import { nepalpayAdapter } from "../providers/nepalpay/nepalpay.adapter.js";

const ADAPTERS: Record<GatewayProviderType, GatewayAdapter> = {
  cash: cashAdapter,
  manual_card: manualCardAdapter,
  khalti: khaltiAdapter,
  esewa: esewaAdapter,
  fonepay: fonepayAdapter,
  nepalpay: nepalpayAdapter,
};

export function getGatewayAdapter(provider: GatewayProviderType): GatewayAdapter {
  const adapter = ADAPTERS[provider];
  if (!adapter) {
    throw new AppError(`Unsupported payment provider: ${provider}`, 422, "PROVIDER_NOT_CONFIGURED");
  }
  return adapter;
}

export const ALLOWLISTED_PROVIDER_URLS: Record<
  Exclude<GatewayProviderType, "cash" | "manual_card">,
  { sandbox: readonly string[]; live: readonly string[] }
> = {
  khalti: {
    sandbox: ["https://dev.khalti.com/api/v2/epayment/"],
    live: ["https://khalti.com/api/v2/epayment/"],
  },
  esewa: {
    sandbox: [
      "https://rc-epay.esewa.com.np/api/epay/",
      "https://rc.esewa.com.np/api/epay/",
    ],
    live: ["https://epay.esewa.com.np/api/epay/"],
  },
  fonepay: {
    sandbox: ["https://dev-clientapi.fonepay.com/"],
    live: ["https://clientapi.fonepay.com/"],
  },
  nepalpay: {
    sandbox: ["https://sandbox.nchl.com.np/"],
    live: ["https://nepalpay.nchl.com.np/"],
  },
};
