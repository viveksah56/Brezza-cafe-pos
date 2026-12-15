export interface MenuCategory {
  categoryId: string;
  tenantId: string;
  slug: string;
  code: string;
  nameEn: string;
  nameNe: string | null;
  sortOrder: number;
  isAvailable: boolean;
  version: string;
}

export interface ItemVariant {
  variantId: string;
  code: string;
  nameEn: string;
  nameNe: string | null;
  priceAdjustmentPaisa: string;
  explicitPricePaisa: string | null;
  effectivePricePaisa: string;
  isAvailable: boolean;
  sortOrder: number;
  version: string;
}

export interface ModifierOption {
  modifierId: string;
  groupId: string;
  code: string;
  titleEn: string;
  titleNe: string | null;
  priceDeltaPaisa: string;
  isAvailable: boolean;
  sortOrder: number;
  version: string;
}

export interface ModifierGroup {
  groupId: string;
  slug: string;
  titleEn: string;
  titleNe: string | null;
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
  version: string;
  displayOrder?: number;
  modifiers: ModifierOption[];
}

export interface MenuItem {
  itemId: string;
  tenantId: string;
  categoryId: string;
  category: MenuCategory;
  slug: string;
  sku: string;
  nameEn: string;
  nameNe: string | null;
  description: string | null;
  basePricePaisa: string;
  effectivePricePaisa: string;
  currency: "NPR";
  taxCategory: "taxable" | "exempt";
  isActive: boolean;
  isAvailable: boolean;
  effectiveAvailable: boolean;
  isArchived: boolean;
  imageUrl: string | null;
  version: string;
  variants: ItemVariant[];
  modifierGroups: ModifierGroup[];
}

export interface PosCatalogResponse {
  outletId: string;
  outletSlug: string;
  outletName: string;
  categories: MenuCategory[];
  items: MenuItem[];
}
