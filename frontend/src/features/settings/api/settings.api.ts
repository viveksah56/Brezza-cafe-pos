import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { httpClient } from "@/lib/api/http-client";

export interface EffectiveSettingItem {
  key: string;
  category: string;
  labelEn: string;
  labelNe: string;
  description: string;
  value: unknown;
  defaultValue: unknown;
  sourceScope: string;
  state: "DEFAULT" | "INHERITED" | "OVERRIDE" | "LOCKED" | "DISABLED";
  editable: boolean;
  lockedByScope: string | null;
  revision: number;
}

export const SETTINGS_KEYS = {
  all: ["settings"] as const,
  tenant: ["settings", "tenant"] as const,
  effective: ["settings", "effective"] as const,
};

export function useTenantSettings() {
  return useQuery({
    queryKey: SETTINGS_KEYS.tenant,
    queryFn: async ({ signal }) => {
      const res = await httpClient.get<{ data: EffectiveSettingItem[] }>(
        "/settings/tenant",
        { signal },
      );
      return res.data.data ?? [];
    },
    staleTime: 30_000,
  });
}

export function useUpdateTenantSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      key: string;
      value: unknown;
      locked?: boolean;
      expectedRevision?: number;
    }) => {
      const res = await httpClient.patch<{ data: unknown }>("/settings/tenant", payload);
      return res.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SETTINGS_KEYS.all });
    },
  });
}

export function useResetSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { key: string; scope: "TENANT" | "OUTLET" | "USER" }) => {
      const res = await httpClient.post<{ data: { reset: boolean } }>(
        "/settings/reset",
        payload,
      );
      return res.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SETTINGS_KEYS.all });
    },
  });
}
