import { Router } from "express";
import { requireAuth, requireRoles } from "@/middleware/auth.middleware.js";
import { requireActiveTenantWrite } from "@/middleware/plan-guard.middleware.js";
import { validateRequest } from "@/middleware/validate.middleware.js";
import {
  archiveMenuItemHandler,
  assignModifierGroupsHandler,
  createCategoryHandler,
  createMenuItemHandler,
  createModifierGroupHandler,
  createModifierHandler,
  createVariantHandler,
  getMenuItemHandler,
  listCategoriesHandler,
  listMenuItemsHandler,
  listModifierGroupsHandler,
  updateCategoryHandler,
  updateMenuItemHandler,
  updateModifierGroupHandler,
  upsertOutletOverrideHandler,
} from "../controllers/menu.controller.js";
import {
  assignModifierGroupsSchema,
  createCategorySchema,
  createMenuItemSchema,
  createModifierGroupSchema,
  createModifierSchema,
  createVariantSchema,
  itemOutletParamSchema,
  listMenuItemsQuerySchema,
  updateCategorySchema,
  updateMenuItemSchema,
  updateModifierGroupSchema,
  upsertOutletOverrideSchema,
  uuidParamSchema,
} from "../schema/menu.schema.js";

export const menuRouter = Router();

menuRouter.use(requireAuth);

const MENU_READ_ROLES = [
  "owner",
  "admin",
  "manager",
  "branch_manager",
  "cashier",
  "barista",
  "waiter",
] as const;

const MENU_WRITE_ROLES = ["owner", "admin", "manager", "branch_manager"] as const;

menuRouter.get(
  "/categories",
  requireRoles(...MENU_READ_ROLES),
  listCategoriesHandler,
);

menuRouter.post(
  "/categories",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ body: createCategorySchema }),
  createCategoryHandler,
);

menuRouter.patch(
  "/categories/:id",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: uuidParamSchema, body: updateCategorySchema }),
  updateCategoryHandler,
);

menuRouter.get(
  "/items",
  requireRoles(...MENU_READ_ROLES),
  validateRequest({ query: listMenuItemsQuerySchema }),
  listMenuItemsHandler,
);

menuRouter.post(
  "/items",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ body: createMenuItemSchema }),
  createMenuItemHandler,
);

menuRouter.get(
  "/items/:id",
  requireRoles(...MENU_READ_ROLES),
  validateRequest({ params: uuidParamSchema }),
  getMenuItemHandler,
);

menuRouter.patch(
  "/items/:id",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: uuidParamSchema, body: updateMenuItemSchema }),
  updateMenuItemHandler,
);

menuRouter.post(
  "/items/:id/archive",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: uuidParamSchema }),
  archiveMenuItemHandler,
);

menuRouter.post(
  "/items/:id/variants",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: uuidParamSchema, body: createVariantSchema }),
  createVariantHandler,
);

menuRouter.put(
  "/items/:id/outlet-overrides/:outletId",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: itemOutletParamSchema, body: upsertOutletOverrideSchema }),
  upsertOutletOverrideHandler,
);

menuRouter.get(
  "/modifier-groups",
  requireRoles(...MENU_READ_ROLES),
  listModifierGroupsHandler,
);

menuRouter.post(
  "/modifier-groups",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ body: createModifierGroupSchema }),
  createModifierGroupHandler,
);

menuRouter.patch(
  "/modifier-groups/:id",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: uuidParamSchema, body: updateModifierGroupSchema }),
  updateModifierGroupHandler,
);

menuRouter.post(
  "/modifier-groups/:id/modifiers",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: uuidParamSchema, body: createModifierSchema }),
  createModifierHandler,
);

menuRouter.put(
  "/items/:id/modifier-groups",
  requireActiveTenantWrite(),
  requireRoles(...MENU_WRITE_ROLES),
  validateRequest({ params: uuidParamSchema, body: assignModifierGroupsSchema }),
  assignModifierGroupsHandler,
);
