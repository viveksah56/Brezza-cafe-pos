import type { NextFunction, Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as managerService from "./manager.service.js";

function getAuth(res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function getManagerDashboardHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const data = await managerService.getManagerDashboard(getAuth(res), outletId);
    res.json({
      success: true,
      data,
      message: "Manager dashboard retrieved",
    });
  } catch (err) {
    next(err);
  }
}

export async function getManagerOutletsHandler(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await managerService.getManagerOutlets(getAuth(res));
    res.json({
      success: true,
      data,
      message: "Authorized outlets retrieved",
    });
  } catch (err) {
    next(err);
  }
}

export async function getManagerOperationsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const data = await managerService.getManagerOperations(getAuth(res), outletId);
    res.json({
      success: true,
      data,
      message: "Daily operations summary retrieved",
    });
  } catch (err) {
    next(err);
  }
}

export async function listManagerApprovalsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const statusFilter =
      req.query.status === "history" || req.query.status === "all"
        ? req.query.status
        : "pending";
    const data = await managerService.listManagerApprovals(
      getAuth(res),
      outletId,
      statusFilter,
    );
    res.json({
      success: true,
      data,
      message: "Approval queue retrieved",
    });
  } catch (err) {
    next(err);
  }
}

export async function decideManagerApprovalHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const type =
      req.params.type === "purchase_order" ? "purchase_order" : "expense";
    const id = String(req.params.id);
    const decision = req.body.decision === "reject" ? "reject" : "approve";
    const reason =
      typeof req.body.reason === "string" ? req.body.reason : undefined;
    const data = await managerService.decideManagerApproval(getAuth(res), {
      type,
      id,
      decision,
      reason,
    });
    res.json({
      success: true,
      data,
      message: `Approval ${decision}d successfully`,
    });
  } catch (err) {
    next(err);
  }
}

export async function exportManagerOperationsPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const pdfBuffer = await managerService.exportManagerOperationsPdf(
      getAuth(res),
      outletId,
    );
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="brezza-manager-operations.pdf"',
    );
    res.send(pdfBuffer);
  } catch (err) {
    next(err);
  }
}

export async function exportManagerOperationsXlsxHandler(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const outletId =
      typeof req.query.outletId === "string" && req.query.outletId.length > 0
        ? req.query.outletId
        : undefined;
    const xlsxBuffer = await managerService.exportManagerOperationsXlsx(
      getAuth(res),
      outletId,
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="brezza-manager-operations.xlsx"',
    );
    res.send(xlsxBuffer);
  } catch (err) {
    next(err);
  }
}
