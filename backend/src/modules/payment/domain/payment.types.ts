export type GatewayProviderType =
  | "cash"
  | "manual_card"
  | "fonepay"
  | "khalti"
  | "esewa"
  | "nepalpay";

export type GatewayEnvironmentType = "sandbox" | "live";

export type PaymentEvidenceTypeValue =
  | "cash_drawer"
  | "manual_recorded"
  | "khalti_lookup"
  | "esewa_epay_verified"
  | "fonepay_verified"
  | "nepalpay_verified";

export interface GatewayCapabilities {
  supportsDynamicQr: boolean;
  supportsHostedCheckout: boolean;
  supportsLookup: boolean;
  supportsWebhook: boolean;
  supportsRefund: boolean;
  requiresExternalCredentials: boolean;
}

export interface MerchantContext {
  tenantId: string;
  outletId: string;
  configId: string | null;
  configVersion: number;
  provider: GatewayProviderType;
  environment: GatewayEnvironmentType;
  publicMetadata: Record<string, string>;
  secrets: Record<string, string>;
}

export interface InitiateInput {
  intentId: string;
  correlationToken: string;
  merchantRef: string;
  amountPaisa: bigint;
  currency: "NPR";
  returnUrl?: string;
  callbackUrl?: string;
  orderNumber: string;
}

export interface InitiationResult {
  status: "pending" | "succeeded" | "failed" | "unknown";
  externalRef?: string;
  providerTxnId?: string;
  checkoutUrl?: string;
  qrPayload?: string;
  formFields?: Record<string, string>;
  evidenceType?: PaymentEvidenceTypeValue;
  safeMetadata?: Record<string, unknown>;
  failureCode?: string;
  failureReason?: string;
}

export interface LookupInput {
  intentId: string;
  merchantRef: string;
  externalRef: string | null;
  expectedAmountPaisa: bigint;
  currency: "NPR";
  extraPayload?: Record<string, string>;
}

export interface VerificationResult {
  status: "succeeded" | "pending" | "failed" | "expired" | "unknown";
  providerTxnId?: string;
  verifiedAmountPaisa?: bigint;
  evidenceType?: PaymentEvidenceTypeValue;
  safeMetadata?: Record<string, unknown>;
  failureCode?: string;
  failureReason?: string;
}

export interface RefundInput {
  refundId: string;
  originalProviderTxnId: string | null;
  originalExternalRef: string | null;
  amountPaisa: bigint;
  reason: string;
}

export interface RefundResult {
  status: "succeeded" | "failed" | "unknown";
  providerRefundId?: string;
  failureReason?: string;
}

export interface GatewayAdapter {
  readonly provider: GatewayProviderType;
  readonly capabilities: GatewayCapabilities;
  initiate(input: InitiateInput, ctx: MerchantContext): Promise<InitiationResult>;
  lookup(input: LookupInput, ctx: MerchantContext): Promise<VerificationResult>;
  refund?(input: RefundInput, ctx: MerchantContext): Promise<RefundResult>;
}
