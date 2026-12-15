import type { Request, Response } from "express";
import type { AuthContext } from "@/middleware/auth.middleware.js";
import * as menuService from "../services/menu.service.js";

function getAuthContext(req: Request, res: Response): AuthContext {
  return res.locals.auth as AuthContext;
}

export async function listCategoriesHandler(req: Request, res: Response) {
  const data = await menuService.listCategories(getAuthContext(req, res));
  res.status(200).json(data);
}

export async function createCategoryHandler(req: Request, res: Response) {
  const data = await menuService.createCategory(getAuthContext(req, res), req.body);
  res.status(201).json(data);
}

export async function updateCategoryHandler(req: Request, res: Response) {
  const data = await menuService.updateCategory(
    getAuthContext(req, res),
    String(req.params.id),
    req.body,
  );
  res.status(200).json(data);
}

export async function listMenuItemsHandler(req: Request, res: Response) {
  const q = req.query as unknown as {
    categoryId?: string;
    search?: string;
    includeArchived?: boolean;
    page?: number;
    limit?: number;
  };
  const result = await menuService.listMenuItems(getAuthContext(req, res), {
    ...(q.categoryId !== undefined ? { categoryId: q.categoryId } : {}),
    ...(q.search !== undefined ? { search: q.search } : {}),
    includeArchived: Boolean(q.includeArchived),
    page: Number(q.page ?? 1),
    limit: Number(q.limit ?? 50),
  });
  res.status(200).json(result);
}

export async function getMenuItemHandler(req: Request, res: Response) {
  const data = await menuService.getMenuItem(
    getAuthContext(req, res),
    String(req.params.id),
  );
  res.status(200).json(data);
}

export async function createMenuItemHandler(req: Request, res: Response) {
  const data = await menuService.createMenuItem(getAuthContext(req, res), req.body);
  res.status(201).json(data);
}

export async function updateMenuItemHandler(req: Request, res: Response) {
  const data = await menuService.updateMenuItem(
    getAuthContext(req, res),
    String(req.params.id),
    req.body,
  );
  res.status(200).json(data);
}

export async function archiveMenuItemHandler(req: Request, res: Response) {
  const data = await menuService.archiveMenuItem(
    getAuthContext(req, res),
    String(req.params.id),
  );
  res.status(200).json(data);
}

export async function createVariantHandler(req: Request, res: Response) {
  const data = await menuService.createVariant(
    getAuthContext(req, res),
    String(req.params.id),
    req.body,
  );
  res.status(201).json(data);
}

export async function upsertOutletOverrideHandler(req: Request, res: Response) {
  const data = await menuService.upsertOutletOverride(
    getAuthContext(req, res),
    String(req.params.id),
    String(req.params.outletId),
    req.body,
  );
  res.status(200).json(data);
}

export async function listModifierGroupsHandler(req: Request, res: Response) {
  const data = await menuService.listModifierGroups(getAuthContext(req, res));
  res.status(200).json(data);
}

export async function createModifierGroupHandler(req: Request, res: Response) {
  const data = await menuService.createModifierGroup(getAuthContext(req, res), req.body);
  res.status(201).json(data);
}

export async function updateModifierGroupHandler(req: Request, res: Response) {
  const data = await menuService.updateModifierGroup(
    getAuthContext(req, res),
    String(req.params.id),
    req.body,
  );
  res.status(200).json(data);
}

export async function createModifierHandler(req: Request, res: Response) {
  const data = await menuService.createModifier(
    getAuthContext(req, res),
    String(req.params.id),
    req.body,
  );
  res.status(201).json(data);
}

export async function assignModifierGroupsHandler(req: Request, res: Response) {
  const data = await menuService.assignModifierGroupsToItem(
    getAuthContext(req, res),
    String(req.params.id),
    req.body.groups,
  );
  res.status(200).json(data);
}
