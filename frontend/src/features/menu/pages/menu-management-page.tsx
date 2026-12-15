import { Archive, Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { getWorkspaceNavGroups } from "@/app/config/navigation";
import { AppSidebarLayout } from "@/app/layouts/app-sidebar-layout";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { CategoryIcon, ProductMedia } from "@/components/shared/product-media";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePagination } from "@/hooks/use-pagination";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { InventoryPanels } from "@/features/inventory/components/inventory-panels";
import { useAuth } from "@/context";
import { ApiError } from "@/lib/api/api-error";
import { formatPaisaToNpr, parseNprInputToPaisaString } from "@/lib/money/paisa";
import { normalizeClientRole } from "@/lib/rbac";
import {
  useMenuCategories,
  useMenuItems,
  useMenuMutations,
} from "../hooks/use-menu";
import type { MenuItem } from "../types/menu.types";

type SubTab = "menu" | "ingredients" | "wastage";

export default function MenuManagementPage({
  initialTab = "menu",
}: {
  initialTab?: SubTab;
} = {}) {
  const { user, tenant } = useAuth();
  const role = normalizeClientRole(user?.role);
  const menuPagination = usePagination(25);

  const [activeTab, setActiveTab] = useState<SubTab>(initialTab);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [showUnavailableOnly, setShowUnavailableOnly] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [editorSheetOpen, setEditorSheetOpen] = useState(false);

  // Quick edit draft state for right-docked inspector
  const [editPriceNpr, setEditPriceNpr] = useState<string>("");
  const [editItemId, setEditItemId] = useState<string | null>(null);

  // Modals
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [itemOpen, setItemOpen] = useState(false);

  // Category form
  const [catCode, setCatCode] = useState("");
  const [catNameEn, setCatNameEn] = useState("");
  const [catNameNe, setCatNameNe] = useState("");

  // Item form
  const [itemCategoryId, setItemCategoryId] = useState("");
  const [itemSku, setItemSku] = useState("");
  const [itemNameEn, setItemNameEn] = useState("");
  const [itemNameNe, setItemNameNe] = useState("");
  const [itemPriceNpr, setItemPriceNpr] = useState("250.00");
  const [itemTaxCategory, setItemTaxCategory] = useState<"taxable" | "exempt">(
    "taxable",
  );

  const categoriesQuery = useMenuCategories();
  const itemsQuery = useMenuItems({
    ...(selectedCategoryId !== "all" ? { categoryId: selectedCategoryId } : {}),
    ...(search.trim() ? { search: search.trim() } : {}),
  });
  const mutations = useMenuMutations();

  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const allItems = useMemo(
    () => itemsQuery.data?.items ?? [],
    [itemsQuery.data],
  );

  const visibleItems = useMemo(() => {
    if (!showUnavailableOnly) return allItems;
    return allItems.filter((item) => !item.isAvailable || !item.isActive);
  }, [allItems, showUnavailableOnly]);

  const selectedItem: MenuItem | null = useMemo(() => {
    if (visibleItems.length === 0) return null;
    return (
      visibleItems.find((i) => i.itemId === selectedItemId) ??
      visibleItems[0] ??
      null
    );
  }, [visibleItems, selectedItemId]);

  const handleSelectItem = (item: MenuItem) => {
    setSelectedItemId(item.itemId);
    setEditItemId(item.itemId);
    const whole = (BigInt(item.basePricePaisa) / 100n).toString();
    const rem = (BigInt(item.basePricePaisa) % 100n).toString().padStart(2, "0");
    setEditPriceNpr(`${whole}.${rem}`);
    setEditorSheetOpen(true);
  };

  const handleCreateCategory = async () => {
    try {
      await mutations.createCategory.mutateAsync({
        code: catCode.trim().toUpperCase(),
        nameEn: catNameEn.trim(),
        nameNe: catNameNe.trim() || null,
        sortOrder: categories.length,
        isAvailable: true,
      });
      notify.success("Category created");
      setCatCode("");
      setCatNameEn("");
      setCatNameNe("");
      setCategoryOpen(false);
    } catch (err) {
      notify.error(err instanceof ApiError ? err.message : "Failed to create category");
    }
  };

  const handleCreateItem = async () => {
    try {
      const targetCategoryId = itemCategoryId || categories[0]?.categoryId;
      if (!targetCategoryId) {
        notify.error("Create a category first");
        return;
      }
      const basePricePaisa = parseNprInputToPaisaString(itemPriceNpr);
      await mutations.createMenuItem.mutateAsync({
        categoryId: targetCategoryId,
        sku: itemSku.trim().toUpperCase(),
        nameEn: itemNameEn.trim(),
        nameNe: itemNameNe.trim() || null,
        basePricePaisa,
        taxCategory: itemTaxCategory,
        isActive: true,
        isAvailable: true,
      });
      notify.success("Menu item added");
      setItemSku("");
      setItemNameEn("");
      setItemNameNe("");
      setItemPriceNpr("250.00");
      setItemOpen(false);
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Failed to create menu item",
      );
    }
  };

  const handleSaveSelectedItem = async () => {
    if (!selectedItem) return;
    try {
      const nextPricePaisa =
        editItemId === selectedItem.itemId && editPriceNpr.trim()
          ? parseNprInputToPaisaString(editPriceNpr)
          : selectedItem.basePricePaisa;

      await mutations.updateMenuItem.mutateAsync({
        itemId: selectedItem.itemId,
        payload: {
          basePricePaisa: nextPricePaisa,
          expectedVersion: selectedItem.version,
        },
      });
      notify.success(`${selectedItem.nameEn} saved & synced to POS terminals`);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Failed to update item");
    }
  };

  return (
    <AppSidebarLayout
      navGroups={getWorkspaceNavGroups(role, tenant?.capabilities)}
      badgeLabel="Menu & Stock"
    >
      <div className="space-y-4">
        {/* Top Stitch-Style Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <h1 className="text-base font-extrabold text-foreground">
              Menu &amp; Recipe Inventory
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1 text-xs font-bold text-success-soft-foreground">
              <span className="size-2 rounded-full bg-success" />
              <span>Online · Catalog Synced</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-[44px] rounded-full text-xs font-bold"
              onClick={() => setCategoryOpen(true)}
            >
              <Plus className="mr-1.5 size-3.5" />
              Add Category
            </Button>
            <Button
              type="button"
              className="min-h-[44px] rounded-full text-xs font-extrabold"
              onClick={() => {
                if (!itemCategoryId && categories[0]) {
                  setItemCategoryId(categories[0].categoryId);
                }
                setItemOpen(true);
              }}
            >
              <Plus className="mr-1.5 size-3.5" />
              Add Menu Item
            </Button>
          </div>
        </header>

        {/* Sub-Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "menu", label: "Menu & Recipes" },
                { id: "ingredients", label: "Raw Ingredients & Stock Levels" },
                { id: "wastage", label: "Wastage & Stock Counts" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-touch rounded-full px-4 text-xs font-bold transition-colors ${
                  activeTab === tab.id
                    ? "bg-primary-soft text-primary-ink ring-1 ring-primary-ink/25"
                    : "border border-border bg-card text-foreground hover:bg-muted"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            Active Catalog Items: {allItems.length}
          </span>
        </div>

        {activeTab !== "menu" ? (
          <InventoryPanels
            mode={activeTab === "ingredients" ? "ingredients" : "wastage"}
          />
        ) : (
          /* Full-Width Workspace: Menu Table + Slide-Over Item Editor Sheet */
          <div className="space-y-4">
            {/* Filter Strip + Menu Table */}
            <div className="min-w-0 space-y-3">
              <div className="space-y-2.5 rounded-xl border border-border bg-card p-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative min-w-0 flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search item in English or नेपाली..."
                      aria-label="Search menu items"
                      className="min-h-[44px] w-full rounded-xl border border-border bg-muted/40 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowUnavailableOnly((v) => !v)}
                    className={`min-h-[44px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
                      showUnavailableOnly
                        ? "bg-warning text-warning-foreground ring-2 ring-foreground"
                        : "bg-warning-soft text-warning-soft-foreground"
                    }`}
                  >
                    Show 86&apos;d / Unavailable Only
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId("all")}
                    className={`min-h-[36px] rounded-full px-3 text-[11px] font-bold transition-colors ${
                      selectedCategoryId === "all"
                        ? "bg-primary text-primary-foreground"
                        : "border border-border bg-muted/40 text-foreground hover:bg-muted"
                    }`}
                  >
                    All ({allItems.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.categoryId}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.categoryId)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                        selectedCategoryId === cat.categoryId
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-muted/40 text-foreground hover:bg-muted"
                      }`}
                    >
                      <CategoryIcon categoryName={cat.nameEn} size="sm" />
                      <span>{cat.nameEn}</span>
                    </button>
                  ))}
                </div>
              </div>

              <section className="overflow-hidden rounded-xl border border-border bg-card">
                <DataTable
                  data={visibleItems}
                  columns={
                    [
                      {
                        accessorKey: "nameEn",
                        header: "Item (EN / NE)",
                        cell: ({ row }) => (
                          <div className="flex items-center gap-3">
                            <ProductMedia
                              itemName={row.original.nameEn}
                              categoryName={row.original.category.nameEn}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <div className="truncate font-bold text-foreground">
                                {row.original.nameEn}
                              </div>
                              <div className="truncate text-[11px] text-muted-foreground">
                                {row.original.nameNe ?? row.original.sku}
                              </div>
                            </div>
                          </div>
                        ),
                      },
                      {
                        id: "category",
                        header: "Category",
                        cell: ({ row }) => (
                          <span className="whitespace-nowrap text-muted-foreground">
                            {row.original.category.nameEn}
                          </span>
                        ),
                      },
                      {
                        id: "price",
                        header: "Price",
                        cell: ({ row }) => (
                          <span className="breeze-money block text-right font-bold text-foreground">
                            {formatPaisaToNpr(row.original.effectivePricePaisa)}
                          </span>
                        ),
                      },
                      {
                        accessorKey: "taxCategory",
                        header: "Tax",
                        cell: ({ row }) => (
                          <Badge variant="outline" className="text-[11px]">
                            {row.original.taxCategory === "taxable"
                              ? "13% VAT"
                              : "Exempt"}
                          </Badge>
                        ),
                      },
                      {
                        id: "modifiers",
                        header: "Modifiers",
                        cell: ({ row }) => (
                          <span className="text-muted-foreground">
                            {row.original.modifierGroups.length > 0
                              ? row.original.modifierGroups
                                  .map((g) => g.titleEn)
                                  .join(", ")
                              : "None"}
                          </span>
                        ),
                      },
                      {
                        id: "availability",
                        header: 'Avail ("86")',
                        cell: ({ row }) => {
                          const item = row.original;
                          return (
                            <div
                              className="flex justify-end"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Switch
                                checked={item.isAvailable}
                                aria-label={`Toggle availability for ${item.nameEn}`}
                                onCheckedChange={(checked) =>
                                  mutations.updateMenuItem.mutate({
                                    itemId: item.itemId,
                                    payload: {
                                      isAvailable: checked,
                                      expectedVersion: item.version,
                                    },
                                  })
                                }
                              />
                            </div>
                          );
                        },
                      },
                    ] satisfies ColumnDef<MenuItem>[]
                  }
                  getRowId={(item) => item.itemId}
                  pagination={menuPagination.pagination}
                  onPaginationChange={menuPagination.setPagination}
                  rowCount={visibleItems.length}
                  isLoading={itemsQuery.isLoading}
                  emptyMessage="No matching menu items"
                  emptyDescription="Add a category and item to populate the POS catalog."
                  onRowClick={handleSelectItem}
                  getRowClassName={(item) =>
                    selectedItem?.itemId === item.itemId
                      ? "bg-primary-soft/50"
                      : !item.isAvailable
                        ? "bg-destructive-soft/30"
                        : ""
                  }
                  caption="Menu Items & Pricing"
                />
              </section>
            </div>

            {/* Item Editor & Pricing Sheet */}
            <Sheet open={editorSheetOpen} onOpenChange={setEditorSheetOpen}>
              <SheetContent className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
                <SheetHeader className="pb-2">
                  <SheetTitle>Item Editor &amp; Pricing</SheetTitle>
                  <SheetDescription>
                    Update branch price, 86&apos;d availability, and review modifiers.
                  </SheetDescription>
                </SheetHeader>
                <aside
                  aria-label="Item Editor and Recipe BOM"
                  className="flex flex-col justify-between"
                >
                  {selectedItem ? (
                <>
                  <div className="space-y-3.5 p-4">
                    <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <ProductMedia
                          itemName={selectedItem.nameEn}
                          categoryName={selectedItem.category.nameEn}
                          size="sm"
                        />
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-extrabold text-foreground">
                            {selectedItem.nameEn}
                          </h2>
                          <p className="text-xs text-muted-foreground">
                            {selectedItem.nameNe ? `${selectedItem.nameNe} · ` : ""}
                            {selectedItem.category.nameEn} · {selectedItem.sku}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="outline" className="text-[11px]">
                          {selectedItem.taxCategory === "taxable"
                            ? "13% VAT"
                            : "Exempt"}
                        </Badge>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          aria-label={`Archive ${selectedItem.nameEn}`}
                          onClick={() =>
                            mutations.archiveMenuItem.mutate(selectedItem.itemId)
                          }
                        >
                          <Archive className="size-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Pricing & Outlet Override Card */}
                    <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">
                          Base Selling Price (NPR)
                        </span>
                        <input
                          type="text"
                          value={
                            editItemId === selectedItem.itemId
                              ? editPriceNpr
                              : (
                                  BigInt(selectedItem.basePricePaisa) / 100n
                                ).toString()
                          }
                          onChange={(e) => {
                            setEditItemId(selectedItem.itemId);
                            setEditPriceNpr(e.target.value);
                          }}
                          aria-label="Base selling price in NPR"
                          className="h-8 w-24 rounded-lg border border-input bg-background px-2 text-right font-mono font-bold tabular-nums text-foreground"
                        />
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">
                          Effective Outlet Price
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-foreground">
                          {formatPaisaToNpr(selectedItem.effectivePricePaisa)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-border pt-1.5">
                        <span className="font-semibold text-foreground">
                          Available at this branch
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            selectedItem.effectiveAvailable
                              ? "bg-success text-success-foreground"
                              : "bg-destructive text-destructive-foreground"
                          }`}
                        >
                          {selectedItem.effectiveAvailable ? "ON" : "OFF · 86'd"}
                        </span>
                      </div>
                    </div>

                    {/* Variants & Modifiers */}
                    <div className="space-y-2">
                      <h3 className="text-xs font-extrabold text-foreground">
                        Variants &amp; Modifier Groups
                      </h3>
                      {selectedItem.variants.length === 0 &&
                      selectedItem.modifierGroups.length === 0 ? (
                        <p className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                          No variants or modifier groups assigned to this item.
                        </p>
                      ) : (
                        <div className="space-y-1.5 text-xs">
                          {selectedItem.variants.map((v) => (
                            <div
                              key={v.variantId}
                              className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-2"
                            >
                              <span className="font-semibold text-foreground">
                                Variant: {v.nameEn}
                              </span>
                              <span className="font-mono font-bold tabular-nums">
                                {formatPaisaToNpr(v.effectivePricePaisa)}
                              </span>
                            </div>
                          ))}
                          {selectedItem.modifierGroups.map((mg) => (
                            <div
                              key={mg.groupId}
                              className="flex items-center justify-between rounded-xl border border-border bg-muted/30 px-3 py-2"
                            >
                              <span className="font-semibold text-foreground">
                                {mg.titleEn}
                              </span>
                              <span className="text-muted-foreground">
                                {mg.minSelections}–{mg.maxSelections} picks
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Recipe BOM & Costing Link */}
                    <div className="rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                      <p className="font-bold text-foreground">
                        Recipe Ingredients &amp; Margin
                      </p>
                      <p className="mt-1">
                        Automated recipe BOM deduction and ingredient cost
                        tracking are managed under Inventory Recipes &amp;
                        Costing. Catalog pricing is live and authoritative.
                      </p>
                      <a
                        href="/inventory/recipes"
                        className="mt-2 inline-flex items-center font-semibold text-primary-ink underline underline-offset-4 hover:opacity-80"
                      >
                        Open Recipe BOM &amp; Costing
                      </a>
                    </div>
                  </div>

                  <div className="border-t border-border bg-muted/40 p-4">
                    <Button
                      type="button"
                      disabled={mutations.updateMenuItem.isPending}
                      onClick={handleSaveSelectedItem}
                      className="min-h-[44px] w-full rounded-full text-xs font-extrabold"
                    >
                      Save &amp; Push to POS Terminals
                    </Button>
                  </div>
                </>
              ) : (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  Select a menu item to inspect pricing, tax, and modifiers.
                </div>
              )}
                </aside>
              </SheetContent>
            </Sheet>
          </div>
        )}
      </div>

      {/* Category Modal */}
      <Dialog open={categoryOpen} onOpenChange={setCategoryOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Menu Category</DialogTitle>
            <DialogDescription>
              Create a category for grouping café items.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <TextField
              label="Code"
              value={catCode}
              onChange={(e) => setCatCode(e.target.value)}
              placeholder="ESPRESSO"
            />
            <TextField
              label="Name (English)"
              value={catNameEn}
              onChange={(e) => setCatNameEn(e.target.value)}
              placeholder="Espresso & Hot Drinks"
            />
            <TextField
              label="Name (Nepali, optional)"
              value={catNameNe}
              onChange={(e) => setCatNameNe(e.target.value)}
              placeholder="एस्प्रेसो र तातो पेय"
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => setCategoryOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="min-h-[44px]"
              disabled={!catCode.trim() || !catNameEn.trim()}
              onClick={handleCreateCategory}
            >
              Save Category
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Item Modal */}
      <Dialog open={itemOpen} onOpenChange={setItemOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Menu Item</DialogTitle>
            <DialogDescription>
              Prices are converted to exact integer paisa on save.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <SelectField
              label="Category"
              value={itemCategoryId}
              onValueChange={setItemCategoryId}
              triggerClassName="min-h-[44px]"
              options={categories.map((c) => ({
                value: c.categoryId,
                label: c.nameEn,
              }))}
            />
            <TextField
              label="SKU"
              value={itemSku}
              onChange={(e) => setItemSku(e.target.value)}
              placeholder="ESP-FW-01"
            />
            <TextField
              label="Name (English)"
              value={itemNameEn}
              onChange={(e) => setItemNameEn(e.target.value)}
              placeholder="Flat White"
            />
            <TextField
              label="Name (Nepali, optional)"
              value={itemNameNe}
              onChange={(e) => setItemNameNe(e.target.value)}
              placeholder="फ्ल्याट ह्वाइट"
            />
            <TextField
              label="Base Price (NPR)"
              value={itemPriceNpr}
              onChange={(e) => setItemPriceNpr(e.target.value)}
              placeholder="280.00"
            />
            <SelectField
              label="Tax Category"
              value={itemTaxCategory}
              onValueChange={(value) =>
                setItemTaxCategory(value as "taxable" | "exempt")
              }
              triggerClassName="min-h-[44px]"
              options={[
                { value: "taxable", label: "Taxable (VAT 13%)" },
                { value: "exempt", label: "VAT Exempt" },
              ]}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="min-h-[44px]"
              onClick={() => setItemOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="min-h-[44px]"
              disabled={!itemSku.trim() || !itemNameEn.trim()}
              onClick={handleCreateItem}
            >
              Create Item
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppSidebarLayout>
  );
}
