import { httpClient } from "@/lib/api/http-client";

export interface TenantProfile {
  slug: string;
  name: string;
  panVatNo: string | null;
  planId: string;
  status: string;
}

export interface OutletItem {
  slug: string;
  name: string;
  address: string | null;
  vatRateBp: number;
  serviceChargeBp: number;
  timezone: string;
}

export interface DeviceItem {
  slug: string;
  name: string;
  platform: "android" | "ios" | "web";
  lastSeenAt: string | null;
  revokedAt: string | null;
  outlet: { slug: string; name: string } | null;
}

export interface StaffMember {
  slug: string;
  name: string;
  email: string | null;
  role: string;
  hasPin: boolean;
}

export async function fetchTenantProfile() {
  const res = await httpClient.get<{ success: boolean; data: TenantProfile }>("/tenant");
  return res.data.data;
}

export async function updateTenantProfile(payload: {
  name?: string;
  panVatNo?: string | null;
}) {
  const res = await httpClient.patch<{ success: boolean; data: TenantProfile }>(
    "/tenant",
    payload,
  );
  return res.data.data;
}

export async function fetchStaffList() {
  const res = await httpClient.get<{ success: boolean; data: StaffMember[] }>(
    "/tenant/staff",
  );
  return res.data.data;
}

export async function fetchOutlets() {
  const res = await httpClient.get<{ success: boolean; data: OutletItem[] }>("/outlets");
  return res.data.data;
}

export async function createOutlet(payload: {
  name: string;
  address?: string;
  vatRateBp: number;
  serviceChargeBp: number;
}) {
  const res = await httpClient.post<{ success: boolean; data: OutletItem }>(
    "/outlets",
    payload,
  );
  return res.data.data;
}

export async function fetchDevices() {
  const res = await httpClient.get<{ success: boolean; data: DeviceItem[] }>("/devices");
  return res.data.data;
}

export async function registerDevice(payload: {
  outletSlug: string;
  name: string;
  platform: "android" | "ios" | "web";
}) {
  const res = await httpClient.post<{
    success: boolean;
    data: { device: DeviceItem; deviceKey: string };
  }>("/devices/register", payload);
  return res.data.data;
}

export async function revokeDevice(slug: string) {
  await httpClient.delete(`/devices/${slug}`);
}
