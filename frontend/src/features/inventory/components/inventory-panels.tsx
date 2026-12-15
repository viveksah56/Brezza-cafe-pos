import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { PackagePlus, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { notify } from "@/lib/notifications/notification";
import { SearchInput } from "@/components/shared/form/search-input";
import { SelectField } from "@/components/shared/form/select-field";
import { TextField } from "@/components/shared/form/text-field";
import { type ColumnDef, DataTable } from "@/components/shared/saas/data-table";
import { StatusBadge } from "@/components/shared/saas/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useAuth } from "@/context";
import { usePagination } from "@/hooks/use-pagination";
import { formatPaisaToNpr } from "@/lib/money/paisa";
import {
  createIngredient,
  fetchIngredients,
  fetchInventoryAlerts,
  fetchStockMovements,
  recordWaste,
} from "../api/inventory.api";

function formatMilli(milliStr: string, unit: string): string {
  const n = BigInt(milliStr || "0");
  const whole = n / 1000n;
  const frac = (n < 0n ? -n : n) % 1000n;
  if (frac === 0n) return `${whole.toString()} ${unit}`;
  return `${whole.toString()}.${frac.toString().padStart(3, "0").replace(/0+$/, "")} ${unit}`;
}

export function InventoryPanels({
  mode,
  outletId,
}: {
  mode: "ingredients" | "wastage";
  outletId?: string;
}) {
  const queryClient = useQueryClient();
  const { tenant } = useAuth();
  const enabled = tenant?.capabilities?.features?.inventory ?? false;
  const ingPagination = usePagination(15);
  const movPagination = usePagination(15);

  const ingredientsQuery = useQuery({
    queryKey: ["inventory-ingredients", tenant?.slug, outletId],
    queryFn: () => fetchIngredients(outletId),
    enabled,
  });

  const alertsQuery = useQuery({
    queryKey: ["inventory-alerts", tenant?.slug, outletId],
    queryFn: () => fetchInventoryAlerts(outletId),
    enabled,
  });

  const movementsQuery = useQuery({
    queryKey: ["inventory-movements", tenant?.slug, outletId],
    queryFn: () => fetchStockMovements(outletId),
    enabled: enabled && mode === "wastage",
  });

  const [ingSearch, setIngSearch] = useState("");
  const [addSheetOpen, setAddSheetOpen] = useState(false);

  const [code, setCode] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [dimension, setDimension] = useState<"mass" | "volume" | "count">("mass");
  const [thresholdBase, setThresholdBase] = useState("100");

  const [wasteIngId, setWasteIngId] = useState("");
  const [wasteQtyBase, setWasteQtyBase] = useState("10");
  const [wasteReason, setWasteReason] = useState("");

  const createIngMutation = useMutation({
    mutationFn: createIngredient,
    onSuccess: (created) => {
      notify.success(`Ingredient "${created.nameEn}" added`);
      setCode("");
      setNameEn("");
      setAddSheetOpen(false);
      queryClient.invalidateQueries({ queryKey: ["inventory-ingredients"] });
    },
    onError: (err) => notify.error(err.message || "Failed to add ingredient"),
  });

  const wasteMutation = useMutation({
    mutationFn: recordWaste,
    onSuccess: () => {
      notify.success("Wastage recorded in stock ledger");
      setWasteReason("");
      queryClient.invalidateQueries({ queryKey: ["inventory-ingredients"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-movements"] });
      queryClient.invalidateQueries({ queryKey: ["inventory-alerts"] });
    },
    onError: (err) => notify.error(err.message || "Failed to record wastage"),
  });

  const movements = useMemo(() => movementsQuery.data ?? [], [movementsQuery.data]);
  const ingredients = useMemo(() => ingredientsQuery.data ?? [], [ingredientsQuery.data]);
  const alertsByIngredient = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const a of alertsQuery.data ?? []) {
      if (a.status === "resolved") continue;
      const existing = map.get(a.ingredientId) ?? [];
      if (!existing.includes(a.outletName)) {
        existing.push(a.outletName);
      }
      map.set(a.ingredientId, existing);
    }
    return map;
  }, [alertsQuery.data]);

  const filteredIngredients = useMemo(() => {
    const q = ingSearch.trim().toLowerCase();
    if (!q) return ingredients;
    return ingredients.filter(
      (ing) =>
        ing.nameEn.toLowerCase().includes(q) ||
        ing.code.toLowerCase().includes(q) ||
        (ing.nameNe && ing.nameNe.toLowerCase().includes(q)),
    );
  }, [ingredients, ingSearch]);
  const movementColumns = useMemo<ColumnDef<(typeof movements)[number]>[]>(
    () => [
      {
        accessorKey: "postedAt",
        header: "Posted",
        cell: ({ row }) => (
          <span className="whitespace-nowrap text-xs text-muted-foreground">
            {new Date(row.original.postedAt).toLocaleString()}
          </span>
        ),
      },
      {
        accessorKey: "ingredientName",
        header: "Ingredient",
        cell: ({ row }) => (
          <span className="font-semibold">{row.original.ingredientName}</span>
        ),
      },
      {
        accessorKey: "movementType",
        header: "Type",
        cell: ({ row }) => (
          <Badge variant="outline" className="capitalize">
            {row.original.movementType.replaceAll("_", " ")}
          </Badge>
        ),
      },
      {
        id: "qtyDelta",
        header: "Qty Delta",
        cell: ({ row }) => (
          <span className="breeze-money block text-right">
            {formatMilli(row.original.quantityDeltaMilli, row.original.baseUnit)}
          </span>
        ),
      },
      {
        id: "valueDelta",
        header: "Value",
        cell: ({ row }) => (
          <span className="breeze-money block text-right">
            {formatPaisaToNpr(row.original.valueDeltaPaisa)}
          </span>
        ),
      },
      {
        accessorKey: "reason",
        header: "Reason",
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.reason ?? "—"}</span>
        ),
      },
    ],
    [],
  );

  if (!enabled) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
        Recipe Inventory &amp; Costing is locked on your current plan. Upgrade to
        Growth or Pro to manage raw ingredients and stock movements.
      </div>
    );
  }

  if (mode === "ingredients") {
    const baseUnit = dimension === "mass" ? "g" : dimension === "volume" ? "ml" : "piece";
    return (
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={ingSearch}
            onChange={(value) => {
              setIngSearch(value);
              ingPagination.setPagination((prev) => ({ ...prev, pageIndex: 0 }));
            }}
            placeholder="Search ingredient by name or code..."
            label="Search raw ingredients"
            className="w-full sm:max-w-sm"
          />
          <Button
            type="button"
            onClick={() => setAddSheetOpen(true)}
            className="breeze-primary-button min-h-touch shrink-0 gap-2 text-xs font-bold"
          >
            <PackagePlus className="size-4" aria-hidden="true" />
            Add Raw Ingredient
          </Button>
        </div>

        <DataTable
          data={filteredIngredients}
          columns={
            [
              {
                accessorKey: "code",
                header: "Code",
                cell: ({ row }) => (
                  <span className="font-mono text-xs">{row.original.code}</span>
                ),
              },
              {
                accessorKey: "nameEn",
                header: "Ingredient",
                cell: ({ row }) => (
                  <span className="font-semibold text-foreground">
                    {row.original.nameEn}
                  </span>
                ),
              },
              {
                id: "onHand",
                header: "On Hand",
                cell: ({ row }) => (
                  <span className="breeze-money block text-right">
                    {formatMilli(row.original.onHandMilli, row.original.baseUnit)}
                  </span>
                ),
              },
              {
                id: "value",
                header: "Value",
                cell: ({ row }) => (
                  <span className="breeze-money block text-right">
                    {formatPaisaToNpr(row.original.stockValuePaisa)}
                  </span>
                ),
              },
              {
                id: "status",
                header: "Status",
                cell: ({ row }) => {
                  const outletAlerts =
                    alertsByIngredient.get(row.original.ingredientId) ?? [];
                  const isLow = row.original.isLowStock || outletAlerts.length > 0;
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge
                        status={isLow ? "warning" : "active"}
                        label={isLow ? "Low Stock" : "Healthy"}
                      />
                      {outletAlerts.length > 0 ? (
                        <Badge
                          variant="outline"
                          className="border-warning/40 bg-warning-soft/50 text-[11px] text-warning-soft-foreground"
                          title={outletAlerts.join(", ")}
                        >
                          {outletAlerts.length === 1
                            ? outletAlerts[0]
                            : `${outletAlerts[0]} +${outletAlerts.length - 1}`}
                        </Badge>
                      ) : null}
                    </div>
                  );
                },
              },
            ] satisfies ColumnDef<(typeof ingredients)[number]>[]
          }
          getRowId={(ing) => ing.ingredientId}
          pagination={ingPagination.pagination}
          onPaginationChange={ingPagination.setPagination}
          rowCount={filteredIngredients.length}
          isLoading={ingredientsQuery.isLoading}
          emptyMessage={
            ingSearch.trim()
              ? "No raw ingredients match your search."
              : "No raw ingredients yet. Click Add Raw Ingredient to create one."
          }
          caption="Raw Ingredients & Stock Valuation"
        />

        <Sheet open={addSheetOpen} onOpenChange={setAddSheetOpen}>
          <SheetContent side="right" className="w-full max-w-none overscroll-contain overflow-y-auto sm:w-[75vw] sm:max-w-none lg:w-[50vw] data-[side=right]:sm:w-[75vw] data-[side=right]:lg:w-[50vw]">
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <PackagePlus className="size-4 text-primary-ink" aria-hidden="true" />
                Add Raw Ingredient
              </SheetTitle>
              <SheetDescription>
                Register a tracked raw ingredient and its reorder threshold for low-stock alerts.
              </SheetDescription>
            </SheetHeader>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const thr =
                  BigInt(Math.max(0, Math.round(Number(thresholdBase || "0")))) * 1000n;
                createIngMutation.mutate({
                  code: code.trim().toUpperCase(),
                  nameEn: nameEn.trim(),
                  dimension,
                  baseUnit,
                  reorderThresholdMilli: thr.toString(),
                });
              }}
              className="mt-4 space-y-4 px-4 pb-6"
            >
              <TextField
                label="Ingredient Code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="MILK_FULL"
                required
              />
              <TextField
                label="Name (EN)"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="Whole Milk"
                required
              />
              <SelectField
                label="Measurement Dimension"
                value={dimension}
                onValueChange={(v) => setDimension(v as "mass" | "volume" | "count")}
                options={[
                  { value: "mass", label: "Mass (g)" },
                  { value: "volume", label: "Volume (ml)" },
                  { value: "count", label: "Count (piece)" },
                ]}
              />
              <TextField
                label={`Reorder Threshold (${baseUnit})`}
                type="number"
                value={thresholdBase}
                onChange={(e) => setThresholdBase(e.target.value)}
              />
              <Button
                type="submit"
                disabled={createIngMutation.isPending || !code.trim() || !nameEn.trim()}
                className="breeze-primary-button min-h-touch w-full text-xs font-bold"
              >
                {createIngMutation.isPending ? "Saving..." : "Create Ingredient"}
              </Button>
            </form>
          </SheetContent>
        </Sheet>
      </div>
    );
  }

  const resolvedOutletId =
    outletId ?? movementsQuery.data?.[0]?.outletId ?? "";

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
      <DataTable
        data={movements}
        columns={movementColumns}
        getRowId={(m) => m.movementId}
        pagination={movPagination.pagination}
        onPaginationChange={movPagination.setPagination}
        rowCount={movements.length}
        isLoading={movementsQuery.isLoading}
        emptyMessage="No stock movements or wastage entries recorded yet."
        caption="Stock Movements & Wastage Ledger"
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!resolvedOutletId || !wasteIngId) {
            notify.error("Select an outlet and ingredient");
            return;
          }
          const qtyMilli = BigInt(Math.max(1, Math.round(Number(wasteQtyBase || "1")))) * 1000n;
          wasteMutation.mutate({
            outletId: resolvedOutletId,
            ingredientId: wasteIngId,
            quantityMilli: qtyMilli.toString(),
            wasteKind: "raw_spoilage",
            reason: wasteReason.trim(),
            idempotencyKey: `ui-waste-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          });
        }}
        className="space-y-3 rounded-xl border border-border bg-card p-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Trash2 className="size-4 text-destructive-ink" aria-hidden="true" />
          <span>Log Wastage / Spoilage</span>
        </div>
        <SelectField
          label="Ingredient"
          value={wasteIngId}
          onValueChange={setWasteIngId}
          options={ingredients.map((i) => ({
            value: i.ingredientId,
            label: `${i.nameEn} (${formatMilli(i.onHandMilli, i.baseUnit)})`,
          }))}
        />
        <TextField
          label="Quantity (base unit)"
          type="number"
          value={wasteQtyBase}
          onChange={(e) => setWasteQtyBase(e.target.value)}
          required
        />
        <TextField
          label="Reason"
          value={wasteReason}
          onChange={(e) => setWasteReason(e.target.value)}
          placeholder="e.g. Milk spoiled overnight"
          required
        />
        <Button
          type="submit"
          variant="destructive"
          disabled={wasteMutation.isPending || !wasteIngId || wasteReason.trim().length < 3}
          className="min-h-touch w-full rounded-full text-xs font-bold"
        >
          {wasteMutation.isPending ? "Recording..." : "Record Wastage"}
        </Button>
      </form>
    </div>
  );
}
