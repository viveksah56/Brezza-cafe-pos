# Menu Model & Permission Matrix

## 1. Catalog Models (`backend/prisma/schema/menu.prisma`)
- `Category` (`categories`)
- `MenuItem` (`menu_items`)
- `ItemVariant` (`item_variants`)
- `ItemOutletOverride` (`item_outlet_overrides`)
- `ModifierGroup` (`modifier_groups`)
- `Modifier` (`modifiers`)
- `ItemModifierGroup` (`item_modifier_groups`)

All 7 tables enforce composite tenant-aware foreign keys and `FORCE ROW LEVEL SECURITY`.

## 2. Price Resolution Precedence
1. **Outlet + Variant Override** (`item_outlet_overrides` where `outletId` and `variantId`)
2. **Variant Explicit Price** (`item_variants.explicit_price_paisa`) or `(Outlet Item Override ?? MenuItem.basePricePaisa) + variant.priceAdjustmentPaisa`
3. **Outlet + Item Override** (`item_outlet_overrides` where `outletId` and `variantId IS NULL`)
4. **MenuItem Base Price** (`menu_items.base_price_paisa`)

## 3. Permission Matrix
| Route | Allowed Roles |
|---|---|
| `GET /menu/categories`, `GET /menu/items`, `GET /menu/items/:id`, `GET /menu/modifier-groups` | `owner`, `admin`, `manager`, `branch_manager`, `cashier`, `barista`, `waiter` |
| `POST/PATCH /menu/categories`, `POST/PATCH/archive /menu/items`, `POST /menu/items/:id/variants`, `PUT /menu/items/:id/outlet-overrides/:outletId`, `POST/PATCH /menu/modifier-groups`, `PUT /menu/items/:id/modifier-groups` | `owner`, `admin`, `manager`, `branch_manager` (outlet-scoped for `branch_manager`) |
| `GET /pos/catalog` | `owner`, `admin`, `manager`, `branch_manager`, `cashier`, `waiter` |
