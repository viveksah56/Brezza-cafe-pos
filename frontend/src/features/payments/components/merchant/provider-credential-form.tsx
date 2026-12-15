import { KeyRound, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { IconContainer } from "@/components/shared/icons";
import { Button } from "@/components/ui/button";
import type { GatewayProvider } from "../../api/payments.api";

export interface ProviderCredentialSubmitPayload {
  outletId: string | null;
  provider: GatewayProvider;
  environment: "sandbox" | "live";
  alias: string;
  publicMetadata?: Record<string, string>;
  secrets?: Record<string, string>;
  identifierToMask?: string;
}

interface ProviderCredentialFormProps {
  provider: GatewayProvider;
  environment: "sandbox" | "live";
  onProviderChange: (next: GatewayProvider) => void;
  onEnvironmentChange: (next: "sandbox" | "live") => void;
  outlets: ReadonlyArray<{ outletId?: string; slug: string; name: string }>;
  isPending: boolean;
  onSubmit: (payload: ProviderCredentialSubmitPayload) => void;
}

const PROVIDER_DISPLAY: Record<string, string> = {
  fonepay: "Fonepay QR",
  esewa: "eSewa",
  khalti: "Khalti",
  nepalpay: "NEPALPAY QR",
  manual_card: "Manual Card Terminal",
};

export function ProviderCredentialForm({
  provider,
  environment,
  onProviderChange,
  onEnvironmentChange,
  outlets,
  isPending,
  onSubmit,
}: ProviderCredentialFormProps) {
  const [scope, setScope] = useState<string>("tenant_default");
  const [alias, setAlias] = useState(
    `${PROVIDER_DISPLAY[provider] ?? provider} ${environment === "live" ? "Live" : "Sandbox"}`,
  );

  // Provider-specific public metadata
  const [merchantCode, setMerchantCode] = useState("");
  const [apiUsername, setApiUsername] = useState("");
  const [productCode, setProductCode] = useState("");
  const [acquiringBank, setAcquiringBank] = useState("");
  const [terminalId, setTerminalId] = useState("");
  const [settlementAccountRef, setSettlementAccountRef] = useState("");

  // Write-only secrets (never pre-filled or returned from backend)
  const [apiPassword, setApiPassword] = useState("");
  const [secretKey, setSecretKey] = useState("");

  const handleProviderSelect = (next: GatewayProvider) => {
    onProviderChange(next);
    setAlias(
      `${PROVIDER_DISPLAY[next] ?? next} ${environment === "live" ? "Live" : "Sandbox"}`,
    );
    setApiPassword("");
    setSecretKey("");
  };

  const handleEnvSelect = (next: "sandbox" | "live") => {
    onEnvironmentChange(next);
    setAlias(
      `${PROVIDER_DISPLAY[provider] ?? provider} ${next === "live" ? "Live" : "Sandbox"}`,
    );
  };

  const handleSave = () => {
    const publicMetadata: Record<string, string> = {};
    const secrets: Record<string, string> = {};
    let identifierToMask: string | undefined;

    if (provider === "fonepay") {
      if (merchantCode.trim()) {
        publicMetadata.merchantCode = merchantCode.trim();
        identifierToMask = merchantCode.trim();
      }
      if (apiUsername.trim()) publicMetadata.apiUsername = apiUsername.trim();
      if (apiPassword.trim()) secrets.apiPassword = apiPassword.trim();
      if (secretKey.trim()) secrets.signingSecret = secretKey.trim();
    } else if (provider === "esewa") {
      if (productCode.trim()) {
        publicMetadata.productCode = productCode.trim();
        identifierToMask = productCode.trim();
      }
      if (secretKey.trim()) secrets.secretKey = secretKey.trim();
    } else if (provider === "khalti") {
      if (secretKey.trim()) {
        secrets.secretKey = secretKey.trim();
        identifierToMask = secretKey.trim();
      }
    } else if (provider === "nepalpay") {
      if (acquiringBank.trim()) publicMetadata.acquiringBank = acquiringBank.trim();
      if (merchantCode.trim()) {
        publicMetadata.merchantId = merchantCode.trim();
        identifierToMask = merchantCode.trim();
      }
      if (terminalId.trim()) publicMetadata.terminalId = terminalId.trim();
      if (secretKey.trim()) secrets.contractSecret = secretKey.trim();
    } else if (provider === "manual_card") {
      if (acquiringBank.trim()) publicMetadata.acquiringBank = acquiringBank.trim();
      if (merchantCode.trim()) {
        publicMetadata.merchantId = merchantCode.trim();
        identifierToMask = merchantCode.trim();
      }
      if (terminalId.trim()) publicMetadata.terminalId = terminalId.trim();
      if (settlementAccountRef.trim()) {
        publicMetadata.settlementAccountRef = settlementAccountRef.trim();
      }
    }

    onSubmit({
      outletId: scope === "tenant_default" ? null : scope,
      provider,
      environment,
      alias: alias.trim(),
      ...(Object.keys(publicMetadata).length > 0 ? { publicMetadata } : {}),
      ...(Object.keys(secrets).length > 0 ? { secrets } : {}),
      ...(identifierToMask ? { identifierToMask } : {}),
    });

    setApiPassword("");
    setSecretKey("");
  };

  const serverCallbackPreview = `${window.location.origin}/api/v1/payment-notifications/${provider}/<correlation-token>`;

  const outletOptions = [
    { value: "tenant_default", label: "Tenant Default (All Outlets)" },
    ...outlets
      .filter((o) => Boolean(o.outletId))
      .map((o) => ({
        value: o.outletId!,
        label: `Outlet Override · ${o.name}`,
      })),
  ];

  return (
    <section
      aria-label="Configure or rotate gateway"
      className="space-y-4 rounded-xl border border-border bg-card p-5 lg:col-span-5"
    >
      <div className="flex items-center gap-2.5 border-b border-border pb-3">
        <IconContainer tone="settings" size="sm">
          <KeyRound className="size-4 shrink-0" aria-hidden="true" />
        </IconContainer>
        <div>
          <h2 className="text-title-lg text-foreground">
            Configure &amp; Rotate Credentials
          </h2>
          <p className="text-xs text-muted-foreground">
            Provider-specific schema · AES-256-GCM write-only encrypted storage.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <SelectField
          label="Provider"
          value={provider}
          onValueChange={(v) => handleProviderSelect(v as GatewayProvider)}
          options={[
            { value: "khalti", label: "Khalti ePayment" },
            { value: "esewa", label: "eSewa ePay" },
            { value: "manual_card", label: "Manual Card Terminal" },
            { value: "fonepay", label: "Fonepay QR" },
            { value: "nepalpay", label: "NEPALPAY QR" },
          ]}
        />

        <SelectField
          label="Environment"
          value={environment}
          onValueChange={(v) => handleEnvSelect(v as "sandbox" | "live")}
          options={[
            { value: "sandbox", label: "Sandbox" },
            { value: "live", label: "Live Production" },
          ]}
        />
      </div>

      <SelectField
        label="Configuration Scope"
        value={scope}
        onValueChange={setScope}
        options={outletOptions}
      />

      {environment === "live" ? (
        <div className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning-background px-3 py-2.5 text-xs text-warning">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Live activation requires completed sandbox qualification, provider approval, and explicit production authorization.
          </span>
        </div>
      ) : null}

      <TextField
        label="Merchant Alias"
        value={alias}
        onChange={(e) => setAlias(e.target.value)}
      />

      {/* Provider-Specific Schema Fields */}
      {provider === "fonepay" ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Fonepay Merchant Code"
              value={merchantCode}
              onChange={(e) => setMerchantCode(e.target.value)}
              placeholder="NBQM..."
            />
            <TextField
              label="API Username"
              value={apiUsername}
              onChange={(e) => setApiUsername(e.target.value)}
              placeholder="merchant.api"
            />
          </div>
          <TextField
            label="API Password (Write-only)"
            type="password"
            value={apiPassword}
            onChange={(e) => setApiPassword(e.target.value)}
            placeholder="Encrypted with AES-256-GCM"
          />
          <TextField
            label="HMAC Signing Secret (Write-only)"
            type="password"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            placeholder="Never returned after save"
          />
        </div>
      ) : null}

      {provider === "esewa" ? (
        <div className="space-y-3">
          <TextField
            label="eSewa Product Code"
            value={productCode}
            onChange={(e) => setProductCode(e.target.value)}
            placeholder="EPAYTEST"
          />
          <TextField
            label="eSewa HMAC Signing Secret (Write-only)"
            type="password"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            placeholder="Enter new signing secret to encrypt & rotate"
          />
        </div>
      ) : null}

      {provider === "khalti" ? (
        <TextField
          label="Khalti Server Secret Key (Write-only)"
          type="password"
          value={secretKey}
          onChange={(e) => setSecretKey(e.target.value)}
          placeholder="live_secret_key_... or test_secret_key_..."
        />
      ) : null}

      {provider === "nepalpay" ? (
        <div className="space-y-3">
          <TextField
            label="Acquiring Institution (Bank / PSP)"
            value={acquiringBank}
            onChange={(e) => setAcquiringBank(e.target.value)}
            placeholder="e.g. Nabil Bank / Global IME"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Merchant Identifier"
              value={merchantCode}
              onChange={(e) => setMerchantCode(e.target.value)}
              placeholder="NCHL-MERCH-..."
            />
            <TextField
              label="Terminal ID (Optional)"
              value={terminalId}
              onChange={(e) => setTerminalId(e.target.value)}
              placeholder="TERM-01"
            />
          </div>
          <TextField
            label="Contract-Specific Credential (Write-only)"
            type="password"
            value={secretKey}
            onChange={(e) => setSecretKey(e.target.value)}
            placeholder="Pending NCHL/acquirer specification"
          />
        </div>
      ) : null}

      {provider === "manual_card" ? (
        <div className="space-y-3">
          <TextField
            label="Acquiring Bank"
            value={acquiringBank}
            onChange={(e) => setAcquiringBank(e.target.value)}
            placeholder="e.g. Himalayan Bank / Nabil Bank"
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <TextField
              label="Merchant ID (MID)"
              value={merchantCode}
              onChange={(e) => setMerchantCode(e.target.value)}
              placeholder="MID-100234"
            />
            <TextField
              label="Terminal ID (TID)"
              value={terminalId}
              onChange={(e) => setTerminalId(e.target.value)}
              placeholder="TID-8841"
            />
          </div>
          <TextField
            label="Settlement Account Reference (Masked)"
            value={settlementAccountRef}
            onChange={(e) => setSettlementAccountRef(e.target.value)}
            placeholder="NABIL-****-4410"
            helperText="Never enter bank passwords, OTPs, card PINs, CVV, or full card numbers."
          />
        </div>
      ) : null}

      {/* Trusted Server-Generated Callback URL (Read-only) */}
      {provider !== "manual_card" ? (
        <div className="rounded-lg border border-border bg-muted/35 p-3">
          <p className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <Lock className="size-3 shrink-0" aria-hidden="true" />
            Server-Generated Callback Endpoint (Read-only)
          </p>
          <p className="mt-1 break-all font-mono text-[11px] text-foreground">
            {serverCallbackPreview}
          </p>
        </div>
      ) : null}

      <Button
        type="button"
        className="h-9 w-full rounded-lg font-semibold"
        disabled={isPending || !alias.trim()}
        onClick={handleSave}
      >
        <ShieldCheck className="mr-2 size-4 shrink-0" aria-hidden="true" />
        {isPending ? "Encrypting & Saving..." : "Save Encrypted Config"}
      </Button>
    </section>
  );
}
