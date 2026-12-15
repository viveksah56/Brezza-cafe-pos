import { httpClient } from "@/lib/api/http-client";
import type {
  MenuCategory,
  MenuItem,
  ModifierGroup,
  PosCatalogResponse,
} from "../types/menu.types";

export async function fetchCategories(): Promise<MenuCategory[]> {
  const res = await httpClient.get<{ data: MenuCategory[] }>("/menu/categories");
  return res.data.data;
}

export async function createCategory(payload: {
  code: string;
  nameEn: string;
  nameNe?: string | null;
  sortOrder?: number;
  isAvailable?: boolean;
}): Promise<MenuCategory> {
  const res = await httpClient.post<{ data: MenuCategory }>("/menu/categories", payload);
  return res.data.data;
}

export async function fetchMenuItems(params?: {
  categoryId?: string;
  search?: string;
  includeArchived?: boolean;
}) {
  const res = await httpClient.get<{
    data: {
      items: MenuItem[];
      meta: { page: number; limit: number; total: number; totalPages: number };
    };
  }>("/menu/items", { params });
  return res.data.data;
}

export async function createMenuItem(payload: {
  categoryId: string;
  sku: string;
  nameEn: string;
  nameNe?: string | null;
  description?: string | null;
  basePricePaisa: string;
  taxCategory: "taxable" | "exempt";
  isActive?: boolean;
  isAvailable?: boolean;
}): Promise<MenuItem> {
  const res = await httpClient.post<{ data: MenuItem }>("/menu/items", payload);
  return res.data.data;
}

export async function updateMenuItem(
  itemId: string,
  payload: {
    nameEn?: string;
    nameNe?: string | null;
    basePricePaisa?: string;
    taxCategory?: "taxable" | "exempt";
    isAvailable?: boolean;
    expectedVersion?: string;
  },
): Promise<MenuItem> {
  const res = await httpClient.patch<{ data: MenuItem }>(`/menu/items/${itemId}`, payload);
  return res.data.data;
}

export async function archiveMenuItem(itemId: string): Promise<MenuItem> {
  const res = await httpClient.post<{ data: MenuItem }>(`/menu/items/${itemId}/archive`);
  return res.data.data;
}

export async function upsertOutletOverride(
  itemId: string,
  outletId: string,
  payload: {
    variantId?: string | null;
    priceOverridePaisa?: string | null;
    isAvailable: boolean;
  },
) {
  const res = await httpClient.put<{ data: unknown }>(
    `/menu/items/${itemId}/outlet-overrides/${outletId}`,
    payload,
  );
  return res.data.data;
}

export async function fetchModifierGroups(): Promise<ModifierGroup[]> {
  const res = await httpClient.get<{ data: ModifierGroup[] }>("/menu/modifier-groups");
  return res.data.data;
}

export async function fetchPosCatalog(outletId?: string): Promise<PosCatalogResponse> {
  const res = await httpClient.get<{ data: PosCatalogResponse }>("/pos/catalog", {
    params: outletId ? { outletId } : undefined,
  });
  return res.data.data;
}
