import type { NextFunction, Request, Response } from "express";
import { paginationQuerySchema } from "@/common/pagination/index.js";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as customerService from "../services/customer.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function listCustomersHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = paginationQuerySchema.parse(req.query);
    const q = typeof req.query.q === "string" ? req.query.q : parsed.search;
    const result = await customerService.listCustomers(getAuth(res), {
      search: q,
      page: parsed.page,
      pageSize: parsed.pageSize ?? parsed.limit,
      sortBy: parsed.sortBy,
      sortOrder: parsed.sortOrder,
    });
    res.json({ success: true, data: result.items, meta: { pagination: result.pagination } });
  } catch (err) {
    next(err);
  }
}

export async function createCustomerHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.createCustomer(getAuth(res), req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function getCustomerDetailHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.getCustomerDetail(getAuth(res), String(req.params.id));
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateConsentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.updateCustomerConsent(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function addFeedbackHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.addCustomerFeedback(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function updateCreditPolicyHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.updateCreditPolicy(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function issueCreditChargeHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.issueCreditCharge(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function recordCreditRepaymentHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.recordCreditRepayment(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function writeOffCreditHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const data = await customerService.writeOffCredit(
      getAuth(res),
      String(req.params.id),
      req.body,
    );
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
}
