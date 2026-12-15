import { httpClient } from "@/lib/api/http-client";

export interface IngredientItem {
  ingredientId: string;
  code: string;
  nameEn: string;
  nameNe: string | null;
  dimension: "mass" | "volume" | "count";
  baseUnit: "g" | "ml" | "piece";
  reorderThresholdMilli: string;
  onHandMilli: string;
  stockValuePaisa: string;
  isLowStock: boolean;
  isActive: boolean;
}

export interface StockMovementItem {
  movementId: string;
  outletId: string;
  outletName: string;
  ingredientId: string;
  ingredientName: string;
  baseUnit: string;
  movementType: string;
  quantityDeltaMilli: string;
  valueDeltaPaisa: string;
  unitCostPaisaPerUnit: string;
  sourceType: string;
  reason: string | null;
  postedAt: string;
}

export interface InventoryAlertItem {
  alertId: string;
  outletId: string;
  outletName: string;
  ingredientId: string;
  ingredientName: string;
  baseUnit: string;
  status: "open" | "acknowledged" | "resolved";
  onHandMilli: string;
  thresholdMilli: string;
  updatedAt: string;
}

export interface ProfitabilityReport {
  recognizedNetSalesPaisa: string;
  totalCogsPaisa: string;
  totalWastePaisa: string;
  grossProfitPaisa: string;
  orderCount: number;
  isProvisional: boolean;
}

export interface InventoryValuationReport {
  totalValuationPaisa: string;
  items: Array<{
    outletName: string;
    ingredientCode: string;
    ingredientName: string;
    baseUnit: string;
    onHandMilli: string;
    stockValuePaisa: string;
  }>;
}

export async function fetchIngredients(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: IngredientItem[] }>(
    "/inventory/ingredients",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export async function createIngredient(payload: {
  code: string;
  nameEn: string;
  nameNe?: string;
  dimension: "mass" | "volume" | "count";
  baseUnit: "g" | "ml" | "piece";
  reorderThresholdMilli: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: IngredientItem }>(
    "/inventory/ingredients",
    payload,
  );
  return res.data.data;
}

export async function fetchStockMovements(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: StockMovementItem[] }>(
    "/inventory/movements",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export async function fetchInventoryAlerts(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: InventoryAlertItem[] }>(
    "/inventory/alerts",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export async function recordWaste(payload: {
  outletId: string;
  ingredientId: string;
  quantityMilli: string;
  wasteKind: "raw_spoilage" | "prepared_void";
  reason: string;
  idempotencyKey: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    "/inventory/waste",
    payload,
  );
  return res.data.data;
}

export async function fetchProfitabilityReport(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: ProfitabilityReport }>(
    "/reports/profitability",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export async function fetchInventoryValuationReport(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: InventoryValuationReport }>(
    "/reports/inventory",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export interface InventoryDashboardSummary {
  kpis: {
    totalIngredients: number;
    activeIngredients: number;
    inStockIngredients: number;
    lowStockIngredients: number;
    outOfStockIngredients: number;
    pendingPurchaseOrders: number;
    pendingTransfers: number;
    openCounts: number;
    openAlerts: number;
    wasteRecords: number;
    totalValuationPaisa?: string;
  };
  canViewCost: boolean;
  alerts: Array<InventoryAlertItem & { ingredientCode: string }>;
  pendingDeliveries: Array<{
    poId: string;
    poNumber: string;
    status: string;
    supplierName: string;
    outletName: string;
    lineCount: number;
    createdAt: string;
  }>;
  pendingTransfers: Array<{
    transferId: string;
    transferNumber: string;
    status: string;
    fromOutletName: string;
    toOutletName: string;
    lineCount: number;
    createdAt: string;
  }>;
  recentMovements: Array<{
    movementId: string;
    outletName: string;
    ingredientName: string;
    ingredientCode: string;
    baseUnit: string;
    movementType: string;
    quantityDeltaMilli: string;
    reason: string | null;
    postedAt: string;
  }>;
}

export interface SupplierItem {
  supplierId: string;
  name: string;
  phone: string | null;
  email: string | null;
  isActive: boolean;
}

export interface PurchaseOrderItem {
  poId: string;
  poNumber: string;
  outletId: string;
  outletName: string;
  supplierId: string;
  supplierName: string;
  status: "draft" | "approved" | "partially_received" | "received" | "cancelled";
  subtotalPaisa: string;
  createdAt: string;
  lines: Array<{
    poLineId: string;
    ingredientId: string;
    ingredientName: string;
    baseUnit: string;
    orderedMilli: string;
    receivedMilli: string;
    unitCostPaisa: string;
    lineTotalPaisa: string;
  }>;
}

export interface StockCountItem {
  countId: string;
  outletId: string;
  outletName: string;
  status: "draft" | "posted";
  notes: string | null;
  version: number;
  createdAt: string;
  postedAt: string | null;
  lines: Array<{
    countLineId: string;
    ingredientId: string;
    ingredientName: string;
    ingredientCode: string;
    baseUnit: string;
    expectedMilli: string;
    countedMilli: string;
    varianceMilli: string;
  }>;
}

export interface StockAdjustmentItem {
  adjustmentId: string;
  outletId: string;
  outletName: string;
  ingredientId: string;
  ingredientName: string;
  ingredientCode: string;
  baseUnit: string;
  quantityDeltaMilli: string;
  reason: string;
  createdAt: string;
}

export interface WasteRecordItem {
  wasteId: string;
  outletId: string;
  outletName: string;
  ingredientId: string;
  ingredientName: string;
  ingredientCode: string;
  baseUnit: string;
  quantityMilli: string;
  wasteKind: string;
  reason: string;
  createdAt: string;
}

export async function fetchInventoryDashboardSummary(outletId?: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: InventoryDashboardSummary;
  }>("/inventory/dashboard/summary", { params: outletId ? { outletId } : {} });
  return res.data.data;
}

export async function recordOpeningStock(payload: {
  outletId: string;
  ingredientId: string;
  quantityMilli: string;
  unitCostPaisaPerUnit?: string;
  reason?: string;
  idempotencyKey: string;
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: { movementId: string; idempotentReplay: boolean };
  }>("/inventory/opening-stock", payload);
  return res.data.data;
}

export async function fetchSuppliers() {
  const res = await httpClient.get<{ success: boolean; data: SupplierItem[] }>(
    "/inventory/suppliers",
  );
  return res.data.data;
}

export async function createSupplier(payload: {
  name: string;
  phone?: string;
  email?: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: SupplierItem }>(
    "/inventory/suppliers",
    payload,
  );
  return res.data.data;
}

export async function fetchPurchaseOrders(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: PurchaseOrderItem[] }>(
    "/inventory/purchase-orders",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export async function createPurchaseOrder(payload: {
  outletId: string;
  supplierId: string;
  notes?: string;
  lines: Array<{
    ingredientId: string;
    orderedMilli: string;
    unitCostPaisa: string;
  }>;
}) {
  const res = await httpClient.post<{ success: boolean; data: PurchaseOrderItem }>(
    "/inventory/purchase-orders",
    payload,
  );
  return res.data.data;
}

export async function approvePurchaseOrder(poId: string) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/inventory/purchase-orders/${poId}/approve`,
  );
  return res.data.data;
}

export async function receivePurchaseOrder(
  poId: string,
  payload: {
    idempotencyKey: string;
    notes?: string;
    lines: Array<{ poLineId: string; receivedMilli: string }>;
  },
) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/inventory/purchase-orders/${poId}/receipts`,
    payload,
  );
  return res.data.data;
}

export async function fetchStockCounts(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: StockCountItem[] }>(
    "/inventory/counts",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export async function createStockCount(payload: {
  outletId: string;
  notes?: string;
  lines: Array<{ ingredientId: string; countedMilli: string }>;
}) {
  const res = await httpClient.post<{ success: boolean; data: StockCountItem }>(
    "/inventory/counts",
    payload,
  );
  return res.data.data;
}

export async function postStockCount(countId: string, expectedVersion: number) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/inventory/counts/${countId}/post`,
    { expectedVersion },
  );
  return res.data.data;
}

export async function fetchStockAdjustments(outletId?: string) {
  const res = await httpClient.get<{
    success: boolean;
    data: StockAdjustmentItem[];
  }>("/inventory/adjustments", { params: outletId ? { outletId } : {} });
  return res.data.data;
}

export async function createStockAdjustment(payload: {
  outletId: string;
  ingredientId: string;
  quantityDeltaMilli: string;
  reason: string;
  idempotencyKey: string;
}) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    "/inventory/adjustments",
    payload,
  );
  return res.data.data;
}

export async function fetchWasteRecords(outletId?: string) {
  const res = await httpClient.get<{ success: boolean; data: WasteRecordItem[] }>(
    "/inventory/waste",
    { params: outletId ? { outletId } : {} },
  );
  return res.data.data;
}

export async function acknowledgeInventoryAlert(alertId: string) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/inventory/alerts/${alertId}/acknowledge`,
  );
  return res.data.data;
}

export async function downloadPurchaseOrderGrnPdf(poId: string, poNumber: string) {
  const res = await httpClient.get<Blob>(`/inventory/purchase-orders/${poId}/grn.pdf`, {
    responseType: "blob",
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = `grn-${poNumber}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadInventoryWorkbookXlsx(outletId?: string) {
  const res = await httpClient.get<Blob>("/reports/inventory/export.xlsx", {
    params: outletId ? { outletId } : {},
    responseType: "blob",
  });
  const url = URL.createObjectURL(res.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = `brezza-inventory-${new Date().toISOString().slice(0, 10)}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
