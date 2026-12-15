import {
  buildStandardPaginationMeta,
  normalizeSearchText,
  parseOffsetPagination,
  resolveAllowedSort,
  type SortOrder,
} from "@/common/pagination/index.js";
import { AppError } from "@/error/app-error.js";
import { withTenantTx } from "@/lib/tenant-tx.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import { resolveScopedOutletId } from "@/middleware/plan-guard.middleware.js";
import { AuditAction } from "@/modules/audit/index.js";
import * as auditService from "@/modules/audit/services/audit.service.js";
import { generateSlug } from "@/utils/slug.js";
import type {
  CreateExpenseCategoryInput,
  CreateExpenseInput,
} from "../schema/expense.schema.js";

const DEFAULT_EXPENSE_CATEGORIES = [
  { name: "Rent", description: "Outlet lease and property rent" },
  { name: "Electricity & Utilities", description: "Power, water, and internet" },
  { name: "Salaries & Wages", description: "Staff payroll and allowances" },
  { name: "Packaging & Supplies", description: "Cups, lids, napkins, and disposables" },
  { name: "Maintenance & Repairs", description: "Espresso machine and equipment upkeep" },
  { name: "Marketing & Misc", description: "Promotions, transport, and general expenses" },
];

function serializeExpense(row: {
  expenseId: string;
  slug: string;
  outletId: string;
  categoryId: string;
  description: string;
  amountPaisa: bigint;
  expenseDate: Date;
  paymentMethod: string;
  payee: string | null;
  notes: string | null;
  status: string;
  approvedAt: Date | null;
  paidAt: Date | null;
  reversedAt: Date | null;
  reversalReason: string | null;
  createdAt: Date;
  outlet?: { slug: string; name: string } | null;
  category?: { categoryId: string; name: string } | null;
  createdBy?: { name: string } | null;
}) {
  return {
    expenseId: row.expenseId,
    slug: row.slug,
    outletId: row.outletId,
    outletName: row.outlet?.name ?? "Outlet",
    outletSlug: row.outlet?.slug ?? "",
    categoryId: row.categoryId,
    categoryName: row.category?.name ?? "General",
    description: row.description,
    amountPaisa: row.amountPaisa.toString(),
    amountNpr: Number(row.amountPaisa) / 100,
    expenseDate: row.expenseDate.toISOString(),
    paymentMethod: row.paymentMethod,
    payee: row.payee,
    notes: row.notes,
    status: row.status,
    createdByName: row.createdBy?.name ?? "Staff",
    approvedAt: row.approvedAt?.toISOString() ?? null,
    paidAt: row.paidAt?.toISOString() ?? null,
    reversedAt: row.reversedAt?.toISOString() ?? null,
    reversalReason: row.reversalReason,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listExpenseCategories(auth: AuthContext) {
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.expenseCategory.findMany({
      where: { tenantId: auth.tenantId, isActive: true },
      orderBy: [{ name: "asc" }, { categoryId: "asc" }],
      take: 100,
    });
    if (existing.length > 0) {
      return existing;
    }

    await tx.expenseCategory.createMany({
      data: DEFAULT_EXPENSE_CATEGORIES.map((c) => ({
        tenantId: auth.tenantId,
        name: c.name,
        description: c.description,
      })),
      skipDuplicates: true,
    });

    return tx.expenseCategory.findMany({
      where: { tenantId: auth.tenantId, isActive: true },
      orderBy: { name: "asc" },
    });
  });
}

export async function createExpenseCategory(
  auth: AuthContext,
  input: CreateExpenseCategoryInput,
) {
  return withTenantTx(auth, async (tx) => {
    const dup = await tx.expenseCategory.findFirst({
      where: {
        tenantId: auth.tenantId,
        name: { equals: input.name, mode: "insensitive" },
      },
    });
    if (dup) {
      throw new AppError(
        "Expense category already exists",
        409,
        "EXPENSE_CATEGORY_EXISTS",
      );
    }

    return tx.expenseCategory.create({
      data: {
        tenantId: auth.tenantId,
        name: input.name,
        ...(input.description ? { description: input.description } : {}),
      },
    });
  });
}

const EXPENSE_SORT_FIELDS = {
  expenseDate: "expenseDate",
  amountPaisa: "amountPaisa",
  createdAt: "createdAt",
  status: "status",
} as const;

export async function listExpenses(
  auth: AuthContext,
  query: {
    outletSlug?: string;
    status?: string;
    categoryId?: string;
    q?: string;
    page?: number;
    pageSize?: number | undefined;
    sortBy?: string;
    sortOrder?: SortOrder;
  },
) {
  const { page, pageSize, skip, take } = parseOffsetPagination(
    { page: query.page, pageSize: query.pageSize },
    { pageSize: 20 },
  );
  const { field, order } = resolveAllowedSort(
    query.sortBy,
    query.sortOrder,
    EXPENSE_SORT_FIELDS,
    "expenseDate",
    "desc",
  );
  const q = normalizeSearchText(query.q);

  return withTenantTx(auth, async (tx) => {
    let requestedOutletId: string | null = null;
    if (query.outletSlug && query.outletSlug !== "all") {
      const outlet = await tx.outlet.findFirst({
        where: { tenantId: auth.tenantId, slug: query.outletSlug },
        select: { outletId: true },
      });
      if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
      requestedOutletId = outlet.outletId;
    }
    const scopedOutletId = resolveScopedOutletId(auth, requestedOutletId);

    const where = {
      tenantId: auth.tenantId,
      ...(scopedOutletId ? { outletId: scopedOutletId } : {}),
      ...(query.status && query.status !== "all"
        ? { status: query.status as "draft" | "approved" | "rejected" | "paid" | "reversed" }
        : {}),
      ...(query.categoryId && query.categoryId !== "all"
        ? { categoryId: query.categoryId }
        : {}),
      ...(q
        ? {
            OR: [
              { description: { contains: q, mode: "insensitive" as const } },
              { payee: { contains: q, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [rows, totalItems] = await Promise.all([
      tx.expense.findMany({
        where,
        orderBy: [{ [field]: order }, { createdAt: "desc" }, { expenseId: "asc" }],
        skip,
        take,
        include: {
          outlet: { select: { slug: true, name: true } },
          category: { select: { categoryId: true, name: true } },
          createdBy: { select: { name: true } },
        },
      }),
      tx.expense.count({ where }),
    ]);

    return {
      items: rows.map(serializeExpense),
      pagination: buildStandardPaginationMeta(totalItems, page, pageSize),
    };
  });
}

export async function createExpense(
  auth: AuthContext,
  input: CreateExpenseInput,
) {
  const amountPaisa = BigInt(input.amountPaisa);
  if (amountPaisa <= 0n) {
    throw new AppError("Expense amount must be greater than zero", 400, "INVALID_AMOUNT");
  }

  return withTenantTx(auth, async (tx) => {
    let outletId = auth.assignedOutletId ?? null;
    if (input.outletSlug) {
      const outlet = await tx.outlet.findFirst({
        where: { tenantId: auth.tenantId, slug: input.outletSlug },
        select: { outletId: true },
      });
      if (!outlet) throw new AppError("Outlet not found", 404, "OUTLET_NOT_FOUND");
      outletId = outlet.outletId;
    }
    if (!outletId) {
      const firstOutlet = await tx.outlet.findFirst({
        where: { tenantId: auth.tenantId },
        orderBy: { createdAt: "asc" },
        select: { outletId: true },
      });
      outletId = firstOutlet?.outletId ?? null;
    }
    if (!outletId) {
      throw new AppError("No outlet available for expense", 400, "OUTLET_REQUIRED");
    }

    const scopedOutletId = resolveScopedOutletId(auth, outletId) ?? outletId;

    const category = await tx.expenseCategory.findFirst({
      where: { tenantId: auth.tenantId, categoryId: input.categoryId },
    });
    if (!category) {
      throw new AppError("Expense category not found", 404, "EXPENSE_CATEGORY_NOT_FOUND");
    }

    const canAutoApprove =
      input.submitAsApproved &&
      (auth.canonicalRole === "owner" ||
        auth.canonicalRole === "accountant" ||
        auth.canonicalRole === "manager");

    const now = new Date();
    const created = await tx.expense.create({
      data: {
        slug: generateSlug("exp", input.description),
        tenantId: auth.tenantId,
        outletId: scopedOutletId,
        categoryId: category.categoryId,
        description: input.description,
        amountPaisa,
        expenseDate: input.expenseDate ? new Date(input.expenseDate) : now,
        paymentMethod: input.paymentMethod,
        ...(input.payee ? { payee: input.payee } : {}),
        ...(input.notes ? { notes: input.notes } : {}),
        status: canAutoApprove ? "approved" : "draft",
        createdById: auth.userId,
        ...(canAutoApprove ? { approvedById: auth.userId, approvedAt: now } : {}),
      },
      include: {
        outlet: { select: { slug: true, name: true } },
        category: { select: { categoryId: true, name: true } },
        createdBy: { select: { name: true } },
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: scopedOutletId,
        userId: auth.userId,
        role: auth.role,
        action: AuditAction.UPDATE,
        entity: "expense",
        entityId: created.expenseId,
        reason: `Expense recorded (${created.status}): ${created.description}`,
      },
      tx,
    );

    return serializeExpense(created);
  });
}

export async function transitionExpenseStatus(
  auth: AuthContext,
  slug: string,
  action: "approve" | "reject" | "pay" | "reverse",
  reason?: string,
) {
  return withTenantTx(auth, async (tx) => {
    const existing = await tx.expense.findFirst({
      where: { tenantId: auth.tenantId, slug },
    });
    if (!existing) {
      throw new AppError("Expense not found", 404, "EXPENSE_NOT_FOUND");
    }

    const scopedOutletId = resolveScopedOutletId(auth, existing.outletId);
    if (scopedOutletId && scopedOutletId !== existing.outletId) {
      throw new AppError("Forbidden outlet scope", 403, "AUTH_FORBIDDEN");
    }

    const now = new Date();
    let updateData: Record<string, unknown> = {};

    if (action === "approve") {
      if (existing.status !== "draft") {
        throw new AppError("Only draft expenses can be approved", 409, "INVALID_EXPENSE_STATE");
      }
      updateData = { status: "approved", approvedById: auth.userId, approvedAt: now };
    } else if (action === "reject") {
      if (existing.status !== "draft") {
        throw new AppError("Only draft expenses can be rejected", 409, "INVALID_EXPENSE_STATE");
      }
      updateData = { status: "rejected" };
    } else if (action === "pay") {
      if (existing.status !== "approved") {
        throw new AppError("Only approved expenses can be marked paid", 409, "INVALID_EXPENSE_STATE");
      }
      updateData = { status: "paid", paidAt: now };
    } else if (action === "reverse") {
      if (existing.status !== "approved" && existing.status !== "paid") {
        throw new AppError(
          "Only approved or paid expenses can be reversed",
          409,
          "INVALID_EXPENSE_STATE",
        );
      }
      updateData = {
        status: "reversed",
        reversedAt: now,
        reversalReason: reason ?? "Reversed by authorized user",
      };
    }

    const updated = await tx.expense.update({
      where: { expenseId: existing.expenseId },
      data: updateData,
      include: {
        outlet: { select: { slug: true, name: true } },
        category: { select: { categoryId: true, name: true } },
        createdBy: { select: { name: true } },
      },
    });

    await auditService.recordAuditEvent(
      {
        tenantId: auth.tenantId,
        outletId: existing.outletId,
        userId: auth.userId,
        role: auth.role,
        action: AuditAction.UPDATE,
        entity: "expense",
        entityId: existing.expenseId,
        reason: `Expense ${action}: ${existing.description}${reason ? ` (${reason})` : ""}`,
      },
      tx,
    );

    return serializeExpense(updated);
  });
}
