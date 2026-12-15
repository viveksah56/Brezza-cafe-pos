import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
  resolveAllowedSort,
  type SortOrder,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { generateSlug } from "@/utils/slug.js";
import {
  ConsentPurpose,
  CreditEntryType,
  CustomerStatus,
} from "../enums/customer.enum.js";

export function normalizeNepalPhone(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/[^\d+]/g, "");
  if (!digits) return null;
  if (digits.startsWith("+977")) return digits;
  if (digits.startsWith("977") && digits.length >= 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length >= 9) return `+977${digits.slice(1)}`;
  if (digits.length === 10 || digits.length === 9) return `+977${digits}`;
  return digits;
}

const CUSTOMER_SORT_FIELDS = {
  name: "name",
  createdAt: "createdAt",
  status: "status",
} as const;

export async function listCustomers(
  auth: AuthContext,
  input:
    | string
    | {
        search?: string | undefined;
        page?: number | undefined;
        pageSize?: number | undefined;
        sortBy?: string | undefined;
        sortOrder?: SortOrder | undefined;
      } = {},
) {
  const opts = typeof input === "string" ? { search: input } : input;
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: opts.page, pageSize: opts.pageSize },
    { pageSize: 20 },
  );
  const { field, order } = resolveAllowedSort(
    opts.sortBy,
    opts.sortOrder,
    CUSTOMER_SORT_FIELDS,
    "createdAt",
    "desc",
  );
  const q = normalizeSearchText(opts.search);

  return withTenantTx(auth, async (tx) => {
    const where = {
      tenantId: auth.tenantId,
      status: { not: CustomerStatus.pseudonymized },
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" as const } },
              { nameNe: { contains: q, mode: "insensitive" as const } },
              { phone: { contains: q } },
              { email: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [rows, totalItems] = await Promise.all([
      tx.customer.findMany({
        where,
        orderBy: [{ [field]: order }, { customerId: "asc" }],
        skip,
        take,
        include: {
          creditAccount: true,
          loyaltyAcct: true,
        },
      }),
      tx.customer.count({ where }),
    ]);

    return {
      items: rows.map((c) => ({
        customerId: c.customerId,
        slug: c.slug,
        name: c.name,
        nameNe: c.nameNe,
        phone: c.phone,
        email: c.email,
        status: c.status,
        outstandingPaisa: (c.creditAccount?.outstandingPaisa ?? 0n).toString(),
        creditLimitPaisa: (c.creditAccount?.creditLimitPaisa ?? 0n).toString(),
        isCreditFrozen: c.creditAccount?.isFrozen ?? false,
        availablePoints: (c.loyaltyAcct?.availablePoints ?? 0n).toString(),
        createdAt: c.createdAt.toISOString(),
      })),
      pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
    };
  });
}

export async function createCustomer(
  auth: AuthContext,
  input: {
    name: string;
    nameNe?: string | null | undefined;
    phone?: string | null | undefined;
    email?: string | null | undefined;
    notes?: string | null | undefined;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const normalizedPhone = normalizeNepalPhone(input.phone);
    const slug = generateSlug(input.name);

    const customer = await tx.customer.create({
      data: {
        tenantId: auth.tenantId,
        slug,
        name: input.name,
        nameNe: input.nameNe ?? null,
        phone: normalizedPhone,
        email: input.email ?? null,
        notes: input.notes ?? null,
        creditAccount: {
          create: {
            tenantId: auth.tenantId,
            creditLimitPaisa: 0n,
            outstandingPaisa: 0n,
          },
        },
        loyaltyAcct: {
          create: {
            tenantId: auth.tenantId,
            availablePoints: 0n,
          },
        },
        consents: {
          create: {
            tenantId: auth.tenantId,
            purpose: ConsentPurpose.transactional,
            granted: true,
            actorUserId: auth.userId,
          },
        },
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "customer.create",
        entity: "customer",
        entityId: customer.customerId,
        after: { slug: customer.slug, name: customer.name },
        severity: "info",
      },
      tx,
    );

    return {
      customerId: customer.customerId,
      slug: customer.slug,
      name: customer.name,
      nameNe: customer.nameNe,
      phone: customer.phone,
      email: customer.email,
      status: customer.status,
      createdAt: customer.createdAt.toISOString(),
    };
  });
}

export async function getCustomerDetail(auth: AuthContext, customerId: string) {
  return withTenantTx(auth, async (tx) => {
    const customer = await tx.customer.findFirst({
      where: { tenantId: auth.tenantId, customerId },
      include: {
        consents: { orderBy: { createdAt: "desc" } },
        feedbacks: { orderBy: { createdAt: "desc" }, take: 20 },
        creditAccount: {
          include: {
            entries: { orderBy: { createdAt: "desc" }, take: 30 },
          },
        },
        loyaltyAcct: {
          include: {
            entries: { orderBy: { createdAt: "desc" }, take: 30 },
          },
        },
      },
    });
    if (!customer) {
      throw new AppError("Customer not found", 404, "CUSTOMER_NOT_FOUND");
    }

    return {
      customerId: customer.customerId,
      slug: customer.slug,
      name: customer.name,
      nameNe: customer.nameNe,
      phone: customer.phone,
      email: customer.email,
      notes: customer.notes,
      status: customer.status,
      consents: customer.consents.map((cs) => ({
        consentId: cs.consentId,
        purpose: cs.purpose,
        granted: cs.granted,
        noticeVersion: cs.noticeVersion,
        createdAt: cs.createdAt.toISOString(),
      })),
      feedbacks: customer.feedbacks.map((fb) => ({
        feedbackId: fb.feedbackId,
        rating: fb.rating,
        comment: fb.comment,
        createdAt: fb.createdAt.toISOString(),
      })),
      credit: {
        creditLimitPaisa: (customer.creditAccount?.creditLimitPaisa ?? 0n).toString(),
        outstandingPaisa: (customer.creditAccount?.outstandingPaisa ?? 0n).toString(),
        isFrozen: customer.creditAccount?.isFrozen ?? false,
        entries: (customer.creditAccount?.entries ?? []).map((e) => ({
          entryId: e.entryId,
          entryType: e.entryType,
          amountPaisa: e.amountPaisa.toString(),
          remainingPaisa: e.remainingPaisa.toString(),
          sourceRef: e.sourceRef,
          reason: e.reason,
          createdAt: e.createdAt.toISOString(),
        })),
      },
      loyalty: {
        availablePoints: (customer.loyaltyAcct?.availablePoints ?? 0n).toString(),
        reservedPoints: (customer.loyaltyAcct?.reservedPoints ?? 0n).toString(),
        lifetimeEarned: (customer.loyaltyAcct?.lifetimeEarned ?? 0n).toString(),
        entries: (customer.loyaltyAcct?.entries ?? []).map((e) => ({
          entryId: e.entryId,
          entryType: e.entryType,
          points: e.points.toString(),
          sourceRef: e.sourceRef,
          reason: e.reason,
          createdAt: e.createdAt.toISOString(),
        })),
      },
    };
  });
}

export async function updateCustomerConsent(
  auth: AuthContext,
  customerId: string,
  input: {
    purpose: ConsentPurpose;
    granted: boolean;
    noticeVersion: string;
    source: string;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const customer = await tx.customer.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!customer) throw new AppError("Customer not found", 404, "CUSTOMER_NOT_FOUND");

    const consent = await tx.customerConsent.create({
      data: {
        tenantId: auth.tenantId,
        customerId,
        purpose: input.purpose,
        granted: input.granted,
        noticeVersion: input.noticeVersion,
        source: input.source,
        actorUserId: auth.userId,
        revokedAt: input.granted ? null : new Date(),
      },
    });

    return {
      consentId: consent.consentId,
      purpose: consent.purpose,
      granted: consent.granted,
      createdAt: consent.createdAt.toISOString(),
    };
  });
}

export async function addCustomerFeedback(
  auth: AuthContext,
  customerId: string,
  input: {
    rating: number;
    comment?: string | null | undefined;
    outletId?: string | undefined;
    orderId?: string | undefined;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const customer = await tx.customer.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!customer) throw new AppError("Customer not found", 404, "CUSTOMER_NOT_FOUND");

    const fb = await tx.customerFeedback.create({
      data: {
        tenantId: auth.tenantId,
        customerId,
        outletId: input.outletId ?? auth.assignedOutletId ?? null,
        orderId: input.orderId ?? null,
        rating: input.rating,
        comment: input.comment ?? null,
      },
    });
    return {
      feedbackId: fb.feedbackId,
      rating: fb.rating,
      comment: fb.comment,
      createdAt: fb.createdAt.toISOString(),
    };
  });
}

export async function updateCreditPolicy(
  auth: AuthContext,
  customerId: string,
  input: {
    creditLimitPaisa: string;
    isFrozen?: boolean | undefined;
    reason: string;
  },
) {
  return withTenantTx(auth, async (tx) => {
    const acct = await tx.customerCreditAccount.upsert({
      where: { customerId },
      create: {
        tenantId: auth.tenantId,
        customerId,
        creditLimitPaisa: BigInt(input.creditLimitPaisa),
        isFrozen: input.isFrozen ?? false,
      },
      update: {
        creditLimitPaisa: BigInt(input.creditLimitPaisa),
        ...(input.isFrozen !== undefined ? { isFrozen: input.isFrozen } : {}),
        version: { increment: 1 },
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "credit.policy_updated",
        entity: "customer_credit_account",
        entityId: acct.creditAccountId,
        after: {
          creditLimitPaisa: acct.creditLimitPaisa.toString(),
          isFrozen: acct.isFrozen,
        },
        reason: input.reason,
        severity: "notice",
      },
      tx,
    );

    return {
      creditAccountId: acct.creditAccountId,
      creditLimitPaisa: acct.creditLimitPaisa.toString(),
      outstandingPaisa: acct.outstandingPaisa.toString(),
      isFrozen: acct.isFrozen,
    };
  });
}

export async function issueCreditCharge(
  auth: AuthContext,
  customerId: string,
  input: {
    outletId?: string | undefined;
    amountPaisa: string;
    operationKey: string;
    sourceRef?: string | undefined;
    reason?: string | undefined;
  },
) {
  const amount = BigInt(input.amountPaisa);
  if (amount <= 0n) {
    throw new AppError("Charge amount must be positive", 400, "INVALID_AMOUNT");
  }

  return withTenantTx(auth, async (tx) => {
    const existingOp = await tx.customerCreditLedgerEntry.findUnique({
      where: {
        tenantId_operationKey: {
          tenantId: auth.tenantId,
          operationKey: input.operationKey,
        },
      },
    });
    if (existingOp) {
      const acct = await tx.customerCreditAccount.findUnique({
        where: { creditAccountId: existingOp.creditAccountId },
      });
      return {
        entryId: existingOp.entryId,
        duplicate: true,
        outstandingPaisa: (acct?.outstandingPaisa ?? 0n).toString(),
      };
    }

    const acct = await tx.customerCreditAccount.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!acct) {
      throw new AppError("Credit account not found", 404, "CREDIT_ACCOUNT_NOT_FOUND");
    }
    if (acct.isFrozen) {
      throw new AppError("Customer Udharo account is frozen", 403, "CREDIT_ACCOUNT_FROZEN");
    }
    if (acct.outstandingPaisa + amount > acct.creditLimitPaisa) {
      throw new AppError(
        "Credit limit exceeded for customer Udharo account",
        409,
        "CREDIT_LIMIT_EXCEEDED",
      );
    }

    // Atomic conditional update guarded by creditLimitPaisa
    const updatedCount = await tx.$executeRaw`
      UPDATE public.customer_credit_accounts
      SET outstanding_paisa = outstanding_paisa + ${amount},
          version = version + 1,
          updated_at = NOW()
      WHERE credit_account_id = ${acct.creditAccountId}::uuid
        AND tenant_id = ${auth.tenantId}::uuid
        AND is_frozen = false
        AND outstanding_paisa + ${amount} <= credit_limit_paisa
    `;
    if (updatedCount === 0) {
      throw new AppError("Credit limit exceeded under concurrency", 409, "CREDIT_LIMIT_EXCEEDED");
    }

    const entry = await tx.customerCreditLedgerEntry.create({
      data: {
        tenantId: auth.tenantId,
        creditAccountId: acct.creditAccountId,
        outletId: input.outletId ?? auth.assignedOutletId ?? null,
        entryType: CreditEntryType.charge,
        amountPaisa: amount,
        remainingPaisa: amount,
        sourceRef: input.sourceRef ?? null,
        operationKey: input.operationKey,
        reason: input.reason ?? "Udharo credit sale",
        actorUserId: auth.userId,
      },
    });

    const refreshed = await tx.customerCreditAccount.findUniqueOrThrow({
      where: { creditAccountId: acct.creditAccountId },
    });

    return {
      entryId: entry.entryId,
      duplicate: false,
      outstandingPaisa: refreshed.outstandingPaisa.toString(),
    };
  });
}

export async function recordCreditRepayment(
  auth: AuthContext,
  customerId: string,
  input: {
    outletId?: string | undefined;
    amountPaisa: string;
    operationKey: string;
    paymentMethod: string;
    reason?: string | undefined;
  },
) {
  const amount = BigInt(input.amountPaisa);
  if (amount <= 0n) {
    throw new AppError("Repayment amount must be positive", 400, "INVALID_AMOUNT");
  }

  return withTenantTx(auth, async (tx) => {
    const existingOp = await tx.customerCreditLedgerEntry.findUnique({
      where: {
        tenantId_operationKey: {
          tenantId: auth.tenantId,
          operationKey: input.operationKey,
        },
      },
    });
    if (existingOp) {
      const acct = await tx.customerCreditAccount.findUnique({
        where: { creditAccountId: existingOp.creditAccountId },
      });
      return {
        entryId: existingOp.entryId,
        duplicate: true,
        outstandingPaisa: (acct?.outstandingPaisa ?? 0n).toString(),
      };
    }

    const acct = await tx.customerCreditAccount.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!acct) {
      throw new AppError("Credit account not found", 404, "CREDIT_ACCOUNT_NOT_FOUND");
    }
    if (amount > acct.outstandingPaisa) {
      throw new AppError(
        "Repayment exceeds current outstanding Udharo balance",
        409,
        "OVERPAYMENT_NOT_ALLOWED",
      );
    }

    const repaymentEntry = await tx.customerCreditLedgerEntry.create({
      data: {
        tenantId: auth.tenantId,
        creditAccountId: acct.creditAccountId,
        outletId: input.outletId ?? auth.assignedOutletId ?? null,
        entryType: CreditEntryType.repayment,
        amountPaisa: amount,
        remainingPaisa: 0n,
        sourceRef: input.paymentMethod,
        operationKey: input.operationKey,
        reason: input.reason ?? `Udharo repayment (${input.paymentMethod})`,
        actorUserId: auth.userId,
      },
    });

    // Allocate FIFO against open charges
    const openCharges = await tx.customerCreditLedgerEntry.findMany({
      where: {
        tenantId: auth.tenantId,
        creditAccountId: acct.creditAccountId,
        entryType: CreditEntryType.charge,
        remainingPaisa: { gt: 0n },
      },
      orderBy: { createdAt: "asc" },
    });

    let left = amount;
    for (const ch of openCharges) {
      if (left <= 0n) break;
      const alloc = left < ch.remainingPaisa ? left : ch.remainingPaisa;
      await tx.creditRepaymentAllocation.create({
        data: {
          tenantId: auth.tenantId,
          repaymentId: repaymentEntry.entryId,
          chargeId: ch.entryId,
          amountPaisa: alloc,
        },
      });
      await tx.customerCreditLedgerEntry.update({
        where: { entryId: ch.entryId },
        data: { remainingPaisa: ch.remainingPaisa - alloc },
      });
      left -= alloc;
    }

    const updatedAcct = await tx.customerCreditAccount.update({
      where: { creditAccountId: acct.creditAccountId },
      data: {
        outstandingPaisa: acct.outstandingPaisa - amount,
        version: { increment: 1 },
      },
    });

    const resolvedOutletId = input.outletId ?? auth.assignedOutletId;
    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        ...(resolvedOutletId ? { outletId: resolvedOutletId } : {}),
        userId: auth.userId,
        role: auth.role,
        action: "credit.repayment_recorded",
        entity: "customer_credit_ledger_entry",
        entityId: repaymentEntry.entryId,
        after: {
          amountPaisa: amount.toString(),
          outstandingPaisa: updatedAcct.outstandingPaisa.toString(),
          paymentMethod: input.paymentMethod,
        },
        severity: "info",
      },
      tx,
    );

    return {
      entryId: repaymentEntry.entryId,
      duplicate: false,
      outstandingPaisa: updatedAcct.outstandingPaisa.toString(),
    };
  });
}

export async function writeOffCredit(
  auth: AuthContext,
  customerId: string,
  input: { amountPaisa: string; operationKey: string; reason: string },
) {
  const amount = BigInt(input.amountPaisa);
  if (amount <= 0n) throw new AppError("Write-off must be positive", 400, "INVALID_AMOUNT");

  return withTenantTx(auth, async (tx) => {
    const acct = await tx.customerCreditAccount.findFirst({
      where: { tenantId: auth.tenantId, customerId },
    });
    if (!acct) throw new AppError("Credit account not found", 404, "CREDIT_ACCOUNT_NOT_FOUND");
    if (amount > acct.outstandingPaisa) {
      throw new AppError("Write-off exceeds outstanding balance", 409, "INVALID_WRITE_OFF");
    }

    const entry = await tx.customerCreditLedgerEntry.create({
      data: {
        tenantId: auth.tenantId,
        creditAccountId: acct.creditAccountId,
        entryType: CreditEntryType.write_off,
        amountPaisa: amount,
        remainingPaisa: 0n,
        operationKey: input.operationKey,
        reason: input.reason,
        actorUserId: auth.userId,
      },
    });

    const updated = await tx.customerCreditAccount.update({
      where: { creditAccountId: acct.creditAccountId },
      data: {
        outstandingPaisa: acct.outstandingPaisa - amount,
        version: { increment: 1 },
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        userId: auth.userId,
        role: auth.role,
        action: "credit.write_off",
        entity: "customer_credit_ledger_entry",
        entityId: entry.entryId,
        after: { amountPaisa: amount.toString(), outstandingPaisa: updated.outstandingPaisa.toString() },
        reason: input.reason,
        severity: "warning",
      },
      tx,
    );

    return {
      entryId: entry.entryId,
      outstandingPaisa: updated.outstandingPaisa.toString(),
    };
  });
}
