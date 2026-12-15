import { httpClient } from "@/lib/api/http-client";

export interface MultiOutletMetric {
  outletId: string;
  slug: string;
  name: string;
  address: string | null;
  vatRateBp: number;
  serviceChargeBp: number;
  timezone: string;
  onlineDevices: number;
  totalDevices: number;
  todayOrders: number;
  todayNetSalesPaisa: string;
  avgBillPaisa: string;
  voidRatePct: number;
  cashVariancePaisa: string;
  lowStockAlerts: number;
}

export interface MultiOutletSummaryResponse {
  totals: {
    outletCount: number;
    totalNetSalesPaisa: string;
    totalOrders: number;
    onlineDevices: number;
    totalDevices: number;
    inTransitTransfers: number;
    pendingTransfers: number;
    lowStockAlerts: number;
  };
  outlets: MultiOutletMetric[];
}

export interface MultiOutletMenuItem {
  itemId: string;
  slug: string;
  sku: string;
  nameEn: string;
  nameNe: string | null;
  basePricePaisa: string;
  isAvailable: boolean;
  outletOverrides?: Array<{
    outletId: string;
    priceOverridePaisa: string | null;
    isAvailable: boolean;
  }>;
}

export interface MultiOutletIngredient {
  ingredientId: string;
  nameEn: string;
  baseUnit: string;
}

export interface MultiOutletStockBalance {
  outletId: string;
  ingredientId: string;
  onHandMilli: string;
}

export interface MultiOutletStockTransfer {
  transferId: string;
  transferNumber: string;
  status: string;
  notes: string | null;
  fromOutlet: { outletId: string; slug: string; name: string };
  toOutlet: { outletId: string; slug: string; name: string };
  createdAt: string;
  dispatchedAt: string | null;
  receivedAt: string | null;
  lines: Array<{
    transferLineId: string;
    ingredientId: string;
    ingredientName: string;
    baseUnit: string;
    requestedMilli: string;
    receivedMilli: string | null;
  }>;
}

export async function fetchMultiOutletSummary(): Promise<MultiOutletSummaryResponse> {
  const res = await httpClient.get<{
    success: boolean;
    data: MultiOutletSummaryResponse;
  }>("/outlets/multi-outlet-summary");
  return res.data.data;
}

export async function fetchMultiOutletMenuItems(): Promise<MultiOutletMenuItem[]> {
  const res = await httpClient.get<{
    success: boolean;
    data: { items?: MultiOutletMenuItem[] } | MultiOutletMenuItem[];
  }>("/menu/items");
  const raw = res.data.data;
  if (Array.isArray(raw)) {
    return raw;
  }
  return raw.items ?? [];
}

export async function upsertMenuOutletOverride(payload: {
  itemId: string;
  outletId: string;
  priceOverridePaisa: string | null;
  isAvailable: boolean;
}) {
  const res = await httpClient.put<{ success: boolean; data: unknown }>(
    `/menu/items/${payload.itemId}/outlet-overrides/${payload.outletId}`,
    {
      priceOverridePaisa: payload.priceOverridePaisa,
      isAvailable: payload.isAvailable,
    },
  );
  return res.data.data;
}

export async function fetchMultiOutletIngredients(): Promise<MultiOutletIngredient[]> {
  const res = await httpClient.get<{
    success: boolean;
    data: MultiOutletIngredient[];
  }>("/inventory/ingredients");
  return res.data.data;
}

export async function fetchMultiOutletStockBalances(): Promise<
  MultiOutletStockBalance[]
> {
  const res = await httpClient.get<{
    success: boolean;
    data: MultiOutletStockBalance[];
  }>("/inventory/balances");
  return res.data.data;
}

export async function fetchMultiOutletTransfers(): Promise<
  MultiOutletStockTransfer[]
> {
  const res = await httpClient.get<{
    success: boolean;
    data: MultiOutletStockTransfer[];
  }>("/inventory/transfers");
  return res.data.data;
}

export async function createAndDispatchTransfer(payload: {
  fromOutletId: string;
  toOutletId: string;
  ingredientId: string;
  requestedMilli: string;
  notes?: string;
}) {
  const created = await httpClient.post<{
    success: boolean;
    data: { transferId: string; transferNumber: string };
  }>("/inventory/transfers", {
    fromOutletId: payload.fromOutletId,
    toOutletId: payload.toOutletId,
    notes: payload.notes,
    lines: [
      {
        ingredientId: payload.ingredientId,
        requestedMilli: payload.requestedMilli,
      },
    ],
  });
  const transferId = created.data.data.transferId;
  await httpClient.post(`/inventory/transfers/${transferId}/dispatch`);
  return created.data.data;
}

export async function receiveMultiOutletTransfer(payload: {
  transferId: string;
  lines: Array<{ transferLineId: string; receivedMilli: string }>;
}) {
  const res = await httpClient.post<{ success: boolean; data: unknown }>(
    `/inventory/transfers/${payload.transferId}/receive`,
    { lines: payload.lines },
  );
  return res.data.data;
}
