import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertValidLifecycleTransition,
  evaluateEffectiveAccess,
  evaluateOfflineSubmission,
} from "../../src/modules/platform-admin/lifecycle/effective-access.service.js";
import {
  AccessOperation,
  LifecycleState,
  LifecycleTargetType,
  mapReasonToPublicNotice,
  SuspensionReason,
} from "../../src/modules/platform-admin/lifecycle/lifecycle.enums.js";
import {
  deriveOutletLifecycleState,
  deriveTenantLifecycleState,
  hasActiveSecurityOrLegalBlock,
} from "../../src/modules/platform-admin/lifecycle/lifecycle.service.js";

describe("BREZZA-BUSINESS-LOGIC-FINAL-001: Lifecycle State Machine & Effective Access", () => {
  it("enforces explicit valid state transitions and blocks resurrecting ARCHIVED entities", () => {
    assert.doesNotThrow(() =>
      assertValidLifecycleTransition(
        LifecycleTargetType.TENANT,
        LifecycleState.ACTIVE,
        LifecycleState.SUSPENDED,
      ),
    );
    assert.doesNotThrow(() =>
      assertValidLifecycleTransition(
        LifecycleTargetType.TENANT,
        LifecycleState.BLOCKED,
        LifecycleState.ACTIVE,
      ),
    );
    assert.throws(
      () =>
        assertValidLifecycleTransition(
          LifecycleTargetType.TENANT,
          LifecycleState.ARCHIVED,
          LifecycleState.ACTIVE,
        ),
      /Invalid TENANT lifecycle transition/,
    );
    assert.throws(
      () =>
        assertValidLifecycleTransition(
          LifecycleTargetType.OUTLET,
          LifecycleState.SUSPENDED,
          LifecycleState.SUSPENDED,
        ),
      /already in SUSPENDED/,
    );
  });

  it("enforces parent-restriction-always-wins over active child outlets and users", () => {
    const decision = evaluateEffectiveAccess({
      operation: AccessOperation.WRITE_POS,
      tenantState: LifecycleState.BLOCKED,
      tenantReason: SuspensionReason.SECURITY_INCIDENT,
      subscriptionStatus: "active",
      outletState: LifecycleState.ACTIVE,
      userState: LifecycleState.ACTIVE,
      membershipState: LifecycleState.ACTIVE,
    });
    assert.equal(decision.allowed, false);
    assert.equal(decision.blockingGate, "TENANT_LIFECYCLE");
    assert.equal(decision.errorCode, "TENANT_SECURITY_BLOCKED");
    assert.equal(decision.publicReasonCode, "SECURITY_REVIEW_REQUIRED");
  });

  it("differentiates commercial suspension from security/legal blocks while allowing scoped system payment recovery", () => {
    // Commercial nonpayment suspension allows READ, BILLING_RENEW, DATA_EXPORT, SUPPORT_ACCESS
    const renewCommercial = evaluateEffectiveAccess({
      operation: AccessOperation.BILLING_RENEW,
      tenantState: LifecycleState.SUSPENDED,
      tenantReason: SuspensionReason.NONPAYMENT,
      subscriptionStatus: "past_due",
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(renewCommercial.allowed, true);

    const posCommercial = evaluateEffectiveAccess({
      operation: AccessOperation.WRITE_POS,
      tenantState: LifecycleState.SUSPENDED,
      tenantReason: SuspensionReason.NONPAYMENT,
      subscriptionStatus: "past_due",
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(posCommercial.allowed, false);
    assert.equal(posCommercial.errorCode, "TENANT_SUSPENDED");

    // Security block denies normal user PAYMENT_RECOVERY and BILLING_RENEW
    const userRecoveryBlocked = evaluateEffectiveAccess({
      operation: AccessOperation.PAYMENT_RECOVERY,
      tenantState: LifecycleState.BLOCKED,
      tenantReason: SuspensionReason.SUSPECTED_FRAUD,
      subscriptionStatus: "active",
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(userRecoveryBlocked.allowed, false);

    // Narrowly scoped system recovery service CAN process delayed payment callbacks
    const systemRecovery = evaluateEffectiveAccess({
      operation: AccessOperation.PAYMENT_RECOVERY,
      isSystemRecoveryService: true,
      tenantState: LifecycleState.BLOCKED,
      tenantReason: SuspensionReason.SUSPECTED_FRAUD,
      subscriptionStatus: "active",
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(systemRecovery.allowed, true);
  });

  it("isolates individual branch suspension without blocking sibling branches", () => {
    const settings = {
      lifecycle: {
        outlets: {
          "out-thamel": {
            state: LifecycleState.SUSPENDED,
            reason: SuspensionReason.BRANCH_CLOSURE,
          },
        },
      },
    };
    const branchA = deriveOutletLifecycleState("out-thamel", settings);
    const branchB = deriveOutletLifecycleState("out-pokhara", settings);
    assert.equal(branchA.state, LifecycleState.SUSPENDED);
    assert.equal(branchB.state, LifecycleState.ACTIVE);

    const decisionA = evaluateEffectiveAccess({
      operation: AccessOperation.WRITE_POS,
      tenantState: LifecycleState.ACTIVE,
      subscriptionStatus: "active",
      outletState: branchA.state,
      outletReason: branchA.policy?.reason ?? null,
      userState: LifecycleState.ACTIVE,
    });
    const decisionB = evaluateEffectiveAccess({
      operation: AccessOperation.WRITE_POS,
      tenantState: LifecycleState.ACTIVE,
      subscriptionStatus: "active",
      outletState: branchB.state,
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(decisionA.allowed, false);
    assert.equal(decisionA.blockingGate, "OUTLET_LIFECYCLE");
    assert.equal(decisionB.allowed, true);
  });

  it("detects active security/legal holds so billing payment never auto-lifts security blocks", () => {
    assert.equal(
      hasActiveSecurityOrLegalBlock({
        lifecycle: {
          tenant: {
            state: LifecycleState.BLOCKED,
            reason: SuspensionReason.LEGAL_RESTRICTION,
          },
        },
      }),
      true,
    );
    assert.equal(
      hasActiveSecurityOrLegalBlock({
        lifecycle: {
          tenant: {
            state: LifecycleState.SUSPENDED,
            reason: SuspensionReason.NONPAYMENT,
          },
        },
      }),
      false,
    );
  });

  it("automatically enforces due scheduled suspensions", () => {
    const pastIso = new Date(Date.now() - 60_000).toISOString();
    const derived = deriveTenantLifecycleState("active", {
      lifecycle: {
        scheduledSuspension: {
          targetState: "SUSPENDED",
          reason: SuspensionReason.NONPAYMENT,
          internalNote: "Grace period ended",
          scheduledFor: pastIso,
          scheduledByUserId: "admin-1",
          scheduledAt: pastIso,
          approvalRef: null,
          windDownAllowed: true,
        },
      },
    });
    assert.equal(derived.state, LifecycleState.SUSPENDED);
    assert.equal(derived.policy?.windDownAllowed, true);
  });

  it("quarantines post-suspension, expired-lease, or revoked-device offline submissions without data loss", () => {
    const now = Date.now();
    const valid = evaluateOfflineSubmission({
      idempotencyKey: "off-1",
      occurredAt: new Date(now - 60_000),
      leaseExpiresAt: new Date(now + 60_000),
      effectiveSuspensionAt: new Date(now - 10_000),
      tenantState: LifecycleState.SUSPENDED,
      deviceRevoked: false,
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(valid.action, "ACCEPT");

    const postSuspension = evaluateOfflineSubmission({
      idempotencyKey: "off-2",
      occurredAt: new Date(now),
      leaseExpiresAt: new Date(now + 60_000),
      effectiveSuspensionAt: new Date(now - 10_000),
      tenantState: LifecycleState.SUSPENDED,
      deviceRevoked: false,
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(postSuspension.action, "QUARANTINE");

    const revokedDevice = evaluateOfflineSubmission({
      idempotencyKey: "off-3",
      occurredAt: new Date(now - 60_000),
      leaseExpiresAt: new Date(now + 60_000),
      effectiveSuspensionAt: null,
      tenantState: LifecycleState.ACTIVE,
      deviceRevoked: true,
      userState: LifecycleState.ACTIVE,
    });
    assert.equal(revokedDevice.action, "QUARANTINE");
  });

  it("never leaks confidential internal investigation notes in public restriction notices", () => {
    const notice = mapReasonToPublicNotice(
      LifecycleState.BLOCKED,
      LifecycleTargetType.TENANT,
      SuspensionReason.SUSPECTED_FRAUD,
    );
    assert.equal(notice.publicReasonCode, "SECURITY_REVIEW_REQUIRED");
    assert.equal(notice.publicMessage.toLowerCase().includes("fraud"), false);
  });
});
