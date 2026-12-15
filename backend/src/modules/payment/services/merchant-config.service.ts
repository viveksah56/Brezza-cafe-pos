import { env } from "@/config/env.js";
import { AppError } from "@/error/app-error.js";
import {
  decryptMerchantSecrets,
  encryptMerchantSecrets,
  maskSecretIdentifier,
} from "@/lib/crypto/merchant-secrets.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import type { Prisma } from "../../../../generated/prisma/client.js";
import {
  merchantScopeKey,
  paymentCircuitBreaker,
  providerScopeKey,
} from "../domain/circuit-breaker.js";
import { getGatewayAdapter } from "../domain/gateway-registry.js";
import type {
  GatewayEnvironmentType,
  GatewayProviderType,
  MerchantContext,
} from "../domain/payment.types.js";

function serializeConfig(c: {
  configId: string;
  tenantId: string;
  outletId: string | null;
  provider: string;
  environment: string;
  alias: string;
  isEnabled: boolean;
  isActive: boolean;
  qualificationStatus: string;
  capabilities: unknown;
  publicMetadata: unknown;
  secretKeyVersion: number;
  secretVersion: number;
  maskedIdentifier: string | null;
  lastTestedAt: Date | null;
  lastTestStatus: string | null;
  activatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  encryptedSecrets: string | null;
}) {
  return {
    configId: c.configId,
    tenantId: c.tenantId,
    outletId: c.outletId,
    provider: c.provider,
    environment: c.environment,
    alias: c.alias,
    isEnabled: c.isEnabled,
    isActive: c.isActive,
    qualificationStatus: c.qualificationStatus,
    capabilities: c.capabilities,
    publicMetadata: c.publicMetadata,
    hasSecretsConfigured: Boolean(c.encryptedSecrets),
    secretKeyVersion: c.secretKeyVersion,
    secretVersion: c.secretVersion,
    maskedIdentifier: c.maskedIdentifier,
    lastTestedAt: c.lastTestedAt ? c.lastTestedAt.toISOString() : null,
    lastTestStatus: c.lastTestStatus,
    activatedAt: c.activatedAt ? c.activatedAt.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export async function listMerchantConfigs(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const configs = await tx.merchantGatewayConfig.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: [{ provider: "asc" }, { environment: "asc" }],
    });
    return configs.map(serializeConfig);
  });
}

export async function upsertMerchantConfig(
  auth: AuthContext,
  input: {
    outletId?: string | null;
    provider: GatewayProviderType;
    environment: GatewayEnvironmentType;
    alias: string;
    publicMetadata?: Record<string, string>;
    secrets?: Record<string, string>;
    identifierToMask?: string;
    isEnabled?: boolean;
  },
) {
  return withTenantTx(auth, async (tx) => {
    if (input.outletId) {
      const outlet = await tx.outlet.findFirst({
        where: { tenantId: auth.tenantId, outletId: input.outletId },
      });
      if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
    }

    const adapter = getGatewayAdapter(input.provider);
    const existing = await tx.merchantGatewayConfig.findFirst({
      where: {
        tenantId: auth.tenantId,
        outletId: input.outletId ?? null,
        provider: input.provider,
        environment: input.environment,
      },
    });

    const nextSecretVersion = existing ? existing.secretVersion + 1 : 1;
    const configId = existing?.configId ?? crypto.randomUUID();
    const encryptedSecrets = input.secrets
      ? encryptMerchantSecrets(input.secrets, {
          tenantId: auth.tenantId,
          configId,
          provider: input.provider,
          environment: input.environment,
          secretVersion: nextSecretVersion,
        })
      : existing?.encryptedSecrets ?? null;

    const maskedIdentifier =
      input.identifierToMask !== undefined
        ? maskSecretIdentifier(input.identifierToMask)
        : existing?.maskedIdentifier ?? null;

    const saved = existing
      ? await tx.merchantGatewayConfig.update({
          where: { configId: existing.configId },
          data: {
            alias: input.alias,
            ...(input.publicMetadata !== undefined
              ? { publicMetadata: input.publicMetadata }
              : {}),
            encryptedSecrets,
            secretVersion: input.secrets ? nextSecretVersion : existing.secretVersion,
            maskedIdentifier,
            ...(input.isEnabled !== undefined ? { isEnabled: input.isEnabled } : {}),
            capabilities: adapter.capabilities as unknown as Prisma.InputJsonValue,
          },
        })
      : await tx.merchantGatewayConfig.create({
          data: {
            configId,
            tenantId: auth.tenantId,
            outletId: input.outletId ?? null,
            provider: input.provider,
            environment: input.environment,
            alias: input.alias,
            isEnabled: input.isEnabled ?? false,
            isActive: false,
            qualificationStatus:
              input.provider === "cash"
                ? "sandbox_qualified"
                : input.provider === "fonepay" || input.provider === "nepalpay"
                  ? "blocked_external"
                  : "unverified",
            capabilities: adapter.capabilities as unknown as Prisma.InputJsonValue,
            publicMetadata: (input.publicMetadata ?? {}) as Prisma.InputJsonValue,
            encryptedSecrets,
            secretVersion: nextSecretVersion,
            maskedIdentifier,
          },
        });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        ...(input.outletId ? { outletId: input.outletId } : {}),
        userId: auth.userId,
        role: auth.role,
        action: existing ? "payment_config.rotated" : "payment_config.created",
        entity: "MerchantGatewayConfig",
        entityId: saved.configId,
        after: {
          provider: saved.provider,
          environment: saved.environment,
          alias: saved.alias,
          secretVersion: saved.secretVersion,
          maskedIdentifier: saved.maskedIdentifier,
        },
        severity: "notice",
      },
      tx,
    );

    return serializeConfig(saved);
  });
}

export async function testMerchantConfig(auth: AuthContext, configId: string) {
  return withTenantTx(auth, async (tx) => {
    const cfg = await tx.merchantGatewayConfig.findFirst({
      where: { tenantId: auth.tenantId, configId },
    });
    if (!cfg) {
      throw new AppError("Gateway configuration not found", 404, "PROVIDER_NOT_CONFIGURED");
    }

    const adapter = getGatewayAdapter(cfg.provider as GatewayProviderType);
    let testStatus = "ok";
    let qualificationStatus = cfg.qualificationStatus;

    if (adapter.capabilities.requiresExternalCredentials && !cfg.encryptedSecrets) {
      testStatus = "missing_credentials";
    } else if (cfg.provider === "fonepay" || cfg.provider === "nepalpay") {
      testStatus = "blocked_external";
      qualificationStatus = "blocked_external";
    } else {
      qualificationStatus =
        cfg.environment === "live" ? "live_qualified" : "sandbox_qualified";
    }

    const updated = await tx.merchantGatewayConfig.update({
      where: { configId: cfg.configId },
      data: {
        lastTestedAt: new Date(),
        lastTestStatus: testStatus,
        qualificationStatus,
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        ...(cfg.outletId ? { outletId: cfg.outletId } : {}),
        userId: auth.userId,
        role: auth.role,
        action: "payment_config.tested",
        entity: "MerchantGatewayConfig",
        entityId: cfg.configId,
        after: { testStatus, qualificationStatus },
        severity: "info",
      },
      tx,
    );

    return serializeConfig(updated);
  });
}

export async function activateMerchantConfig(
  auth: AuthContext,
  configId: string,
  active: boolean,
) {
  return withTenantTx(auth, async (tx) => {
    const cfg = await tx.merchantGatewayConfig.findFirst({
      where: { tenantId: auth.tenantId, configId },
    });
    if (!cfg) {
      throw new AppError("Gateway configuration not found", 404, "PROVIDER_NOT_CONFIGURED");
    }

    if (active) {
      if (
        cfg.qualificationStatus === "unverified" ||
        cfg.qualificationStatus === "blocked_external"
      ) {
        throw new AppError(
          `Cannot activate ${cfg.provider} while status is ${cfg.qualificationStatus}`,
          403,
          "PROVIDER_NOT_QUALIFIED",
        );
      }
      if (env.NODE_ENV === "production" && cfg.environment === "sandbox") {
        throw new AppError(
          "Sandbox gateway configs cannot be activated as live tender in production",
          403,
          "PROVIDER_NOT_QUALIFIED",
        );
      }
    }

    const updated = await tx.merchantGatewayConfig.update({
      where: { configId: cfg.configId },
      data: {
        isEnabled: active,
        isActive: active,
        ...(active
          ? { activatedById: auth.userId, activatedAt: new Date() }
          : {}),
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        ...(cfg.outletId ? { outletId: cfg.outletId } : {}),
        userId: auth.userId,
        role: auth.role,
        action: active ? "payment_config.activated" : "payment_config.deactivated",
        entity: "MerchantGatewayConfig",
        entityId: cfg.configId,
        after: { provider: cfg.provider, environment: cfg.environment, isActive: active },
        severity: "notice",
      },
      tx,
    );

    return serializeConfig(updated);
  });
}

export async function resolveMerchantContextInTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  outletId: string,
  provider: GatewayProviderType,
): Promise<MerchantContext> {
  if (provider === "cash") {
    return {
      tenantId,
      outletId,
      configId: null,
      configVersion: 1,
      provider: "cash",
      environment: env.NODE_ENV === "production" ? "live" : "sandbox",
      publicMetadata: {},
      secrets: {},
    };
  }

  // Prefer outlet-specific config; fall back to tenant default ONLY if no inactive outlet override exists
  const outletOverride = await tx.merchantGatewayConfig.findFirst({
    where: { tenantId, outletId, provider },
    orderBy: { updatedAt: "desc" },
  });

  if (outletOverride) {
    if (!outletOverride.isActive || !outletOverride.isEnabled) {
      throw new AppError(
        `${provider} is disabled for this outlet`,
        403,
        "PROVIDER_NOT_QUALIFIED",
      );
    }
    const secrets = outletOverride.encryptedSecrets
      ? decryptMerchantSecrets(outletOverride.encryptedSecrets, {
          tenantId,
          configId: outletOverride.configId,
          provider: outletOverride.provider,
          environment: outletOverride.environment,
          secretVersion: outletOverride.secretVersion,
        })
      : {};
    return {
      tenantId,
      outletId,
      configId: outletOverride.configId,
      configVersion: outletOverride.secretVersion,
      provider,
      environment: outletOverride.environment as GatewayEnvironmentType,
      publicMetadata: (outletOverride.publicMetadata ?? {}) as Record<string, string>,
      secrets,
    };
  }

  const tenantDefault = await tx.merchantGatewayConfig.findFirst({
    where: { tenantId, outletId: null, provider, isActive: true, isEnabled: true },
    orderBy: { updatedAt: "desc" },
  });
  if (!tenantDefault) {
    throw new AppError(
      `${provider} is not configured or activated for this merchant`,
      422,
      "PROVIDER_NOT_CONFIGURED",
    );
  }

  const secrets = tenantDefault.encryptedSecrets
    ? decryptMerchantSecrets(tenantDefault.encryptedSecrets, {
        tenantId,
        configId: tenantDefault.configId,
        provider: tenantDefault.provider,
        environment: tenantDefault.environment,
        secretVersion: tenantDefault.secretVersion,
      })
    : {};

  return {
    tenantId,
    outletId,
    configId: tenantDefault.configId,
    configVersion: tenantDefault.secretVersion,
    provider,
    environment: tenantDefault.environment as GatewayEnvironmentType,
    publicMetadata: (tenantDefault.publicMetadata ?? {}) as Record<string, string>,
    secrets,
  };
}

const ALL_GATEWAY_PROVIDERS: readonly GatewayProviderType[] = [
  "cash",
  "fonepay",
  "esewa",
  "khalti",
  "nepalpay",
  "manual_card",
];

/**
 * Returns authorized tenant/outlet payment methods with declared capabilities,
 * masked configuration status, and live circuit-breaker health (BREZZA-PAYMENT-001 §3, §7, §24).
 */
export async function listAvailablePaymentMethods(auth: AuthContext, outletId?: string) {
  return withTenantTx(auth, async (tx) => {
    const configs = await tx.merchantGatewayConfig.findMany({
      where: { tenantId: auth.tenantId },
      orderBy: [{ updatedAt: "desc" }],
    });

    const methods = ALL_GATEWAY_PROVIDERS.map((provider) => {
      const adapter = getGatewayAdapter(provider);
      // Outlet override -> Tenant default -> Unavailable (never cross-tenant)
      const outletCfg = outletId
        ? configs.find((c) => c.provider === provider && c.outletId === outletId)
        : undefined;
      const tenantCfg = configs.find((c) => c.provider === provider && c.outletId === null);
      const effective = outletCfg ?? tenantCfg ?? null;

      const envMode = effective?.environment ?? "sandbox";
      const providerCircuit = paymentCircuitBreaker.snapshot(
        providerScopeKey(provider, envMode),
      );
      const merchantCircuit = effective
        ? paymentCircuitBreaker.snapshot(merchantScopeKey(effective.configId))
        : null;

      const isAvailable =
        provider === "cash"
          ? true
          : Boolean(effective?.isEnabled && effective?.isActive) &&
            providerCircuit.state !== "OPEN" &&
            merchantCircuit?.state !== "OPEN";

      return {
        provider,
        capabilities: adapter.capabilities,
        configured: provider === "cash" ? true : Boolean(effective),
        available: isAvailable,
        environment: provider === "cash" ? "live" : envMode,
        qualificationStatus:
          provider === "cash"
            ? "live_qualified"
            : (effective?.qualificationStatus ?? "unconfigured"),
        maskedIdentifier: effective?.maskedIdentifier ?? null,
        scope: outletCfg ? "outlet_override" : tenantCfg ? "tenant_default" : "unconfigured",
        circuitState:
          providerCircuit.state === "OPEN" || merchantCircuit?.state === "OPEN"
            ? "OPEN"
            : providerCircuit.state === "HALF_OPEN" || merchantCircuit?.state === "HALF_OPEN"
              ? "HALF_OPEN"
              : "CLOSED",
      };
    });

    return {
      methods,
      livePaymentsGloballyEnabled:
        env.FEATURE_DIGITAL_PAYMENTS_ENABLED && env.NODE_ENV === "production",
      cashAlwaysAvailable: true,
    };
  });
}

export async function removeOutletOverride(auth: AuthContext, configId: string) {
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.merchantGatewayConfig.findFirst({
      where: { tenantId: auth.tenantId, configId },
    });
    if (!existing) {
      throw new AppError("Gateway configuration not found", 404, "CONFIG_NOT_FOUND");
    }
    if (!existing.outletId) {
      throw new AppError(
        "Only outlet-specific overrides can be removed to restore tenant default",
        400,
        "CANNOT_REMOVE_TENANT_DEFAULT",
      );
    }

    const activeIntents = await tx.paymentIntent.count({
      where: {
        tenantId: auth.tenantId,
        configId: existing.configId,
        status: { in: ["created", "initiating", "pending", "unknown"] },
      },
    });
    if (activeIntents > 0) {
      throw new AppError(
        "Cannot remove outlet override while unresolved payment intents are active",
        409,
        "ACTIVE_PAYMENT_INTENTS",
      );
    }

    await tx.merchantGatewayConfig.delete({
      where: { configId: existing.configId },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: existing.outletId,
        userId: auth.userId,
        role: auth.role,
        action: "payment_config.override_removed",
        entity: "MerchantGatewayConfig",
        entityId: existing.configId,
        severity: "warning",
        before: {
          provider: existing.provider,
          environment: existing.environment,
          outletId: existing.outletId,
          alias: existing.alias,
        },
      },
      tx,
    );

    return {
      removedConfigId: existing.configId,
      provider: existing.provider,
      outletId: existing.outletId,
      restoredToTenantDefault: true,
    };
  });
}

export async function getPaymentGatewayHealth(auth: AuthContext) {
  const { methods, livePaymentsGloballyEnabled } = await listAvailablePaymentMethods(auth);
  return {
    livePaymentsGloballyEnabled,
    circuits: paymentCircuitBreaker.listSnapshots(),
    methods: methods.map((m) => ({
      provider: m.provider,
      configured: m.configured,
      available: m.available,
      environment: m.environment,
      qualificationStatus: m.qualificationStatus,
      circuitState: m.circuitState,
    })),
  };
}
