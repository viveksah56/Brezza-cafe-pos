import type { NextFunction, Request, Response } from "express";
import { paginationQuerySchema } from "@/common/pagination/index.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import type {
  CreateExpenseCategoryInput,
  CreateExpenseInput,
  ReverseExpenseInput,
} from "../schema/expense.schema.js";
import * as expenseService from "../services/expense.service.js";

export async function listCategoriesHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const data = await expenseService.listExpenseCategories(auth);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function createCategoryHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as CreateExpenseCategoryInput;
    const data = await expenseService.createExpenseCategory(auth, body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function listExpensesHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const parsed = paginationQuerySchema.parse(req.query);
    const query: {
      outletSlug?: string;
      status?: string;
      categoryId?: string;
      q?: string;
      page: number;
      pageSize?: number | undefined;
      sortBy?: string;
      sortOrder?: "asc" | "desc";
    } = {
      page: parsed.page,
      ...(parsed.pageSize !== undefined || parsed.limit !== undefined
        ? { pageSize: parsed.pageSize ?? parsed.limit }
        : {}),
      ...(parsed.sortBy ? { sortBy: parsed.sortBy } : {}),
      ...(parsed.sortOrder ? { sortOrder: parsed.sortOrder } : {}),
    };
    if (typeof req.query.outletSlug === "string") query.outletSlug = req.query.outletSlug;
    if (typeof req.query.status === "string") query.status = req.query.status;
    if (typeof req.query.categoryId === "string") query.categoryId = req.query.categoryId;
    if (typeof req.query.q === "string") query.q = req.query.q;
    else if (parsed.search) query.q = parsed.search;

    const result = await expenseService.listExpenses(auth, query);
    res.status(200).json({
      success: true,
      data: result.items,
      meta: { pagination: result.pagination },
    });
  } catch (error) {
    next(error);
  }
}

export async function createExpenseHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as CreateExpenseInput;
    const data = await expenseService.createExpense(auth, body);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function approveExpenseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const data = await expenseService.transitionExpenseStatus(
      auth,
      String(req.params.slug),
      "approve",
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function rejectExpenseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const data = await expenseService.transitionExpenseStatus(
      auth,
      String(req.params.slug),
      "reject",
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function payExpenseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const data = await expenseService.transitionExpenseStatus(
      auth,
      String(req.params.slug),
      "pay",
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export async function reverseExpenseHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const auth = res.locals.auth as AuthContext;
    const body = res.locals.validatedBody as ReverseExpenseInput;
    const data = await expenseService.transitionExpenseStatus(
      auth,
      String(req.params.slug),
      "reverse",
      body.reason,
    );
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}
