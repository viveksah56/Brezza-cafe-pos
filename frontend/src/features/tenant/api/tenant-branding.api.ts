import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { httpClient } from "@/lib/api/http-client";

export interface TenantBranding {
  logoUrl?: string | null;
  logoPublicId?: string | null;
  tagline?: string | null;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  receiptHeader?: string | null;
  receiptFooter?: string | null;
}

export interface TenantProfile {
  slug: string;
  name: string;
  panVatNo: string | null;
  planId: string;
  status: string;
  branding: TenantBranding;
  cloudinaryConfigured: boolean;
  platformCopyright: string;
}

export interface UpdateTenantBrandingPayload {
  name?: string;
  panVatNo?: string | null;
  branding?: TenantBranding;
}

export interface CloudinaryUploadResponse {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
}

export const TENANT_PROFILE_QUERY_KEY = ["tenant", "profile"] as const;

export const PLATFORM_COPYRIGHT_FALLBACK =
  "© 2026 Bibek Sah · Brezza Café POS. All rights reserved.";

export async function fetchTenantProfile(signal?: AbortSignal): Promise<TenantProfile> {
  const res = await httpClient.get<{ data: TenantProfile }>("/tenant", { signal });
  return res.data.data;
}

export async function updateTenantProfile(
  payload: UpdateTenantBrandingPayload,
): Promise<TenantProfile> {
  const res = await httpClient.patch<{ data: TenantProfile }>("/tenant", payload);
  return res.data.data;
}

export async function uploadTenantMedia(payload: {
  imageDataUri: string;
  category: "logo" | "menu" | "avatar";
}): Promise<CloudinaryUploadResponse> {
  const res = await httpClient.post<{ data: CloudinaryUploadResponse }>(
    "/tenant/media/upload",
    payload,
  );
  return res.data.data;
}

export function useTenantProfile() {
  return useQuery({
    queryKey: TENANT_PROFILE_QUERY_KEY,
    queryFn: ({ signal }) => fetchTenantProfile(signal),
    staleTime: 60_000,
  });
}

export function useUpdateTenantBranding() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateTenantProfile,
    onSuccess: (updated) => {
      queryClient.setQueryData(TENANT_PROFILE_QUERY_KEY, updated);
    },
  });
}

export function useUploadTenantMedia() {
  return useMutation({
    mutationFn: uploadTenantMedia,
  });
}
