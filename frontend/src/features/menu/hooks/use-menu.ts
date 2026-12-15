import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context";
import {
  archiveMenuItem,
  createCategory,
  createMenuItem,
  fetchCategories,
  fetchMenuItems,
  fetchModifierGroups,
  fetchPosCatalog,
  updateMenuItem,
} from "../api/menu.api";

export function useMenuCategories() {
  const { tenant } = useAuth();
  const tenantScope = tenant?.slug ?? "anon";
  return useQuery({
    queryKey: ["menu", "categories", tenantScope],
    queryFn: fetchCategories,
  });
}

export function useMenuItems(filters?: {
  categoryId?: string;
  search?: string;
  includeArchived?: boolean;
}) {
  const { tenant } = useAuth();
  const tenantScope = tenant?.slug ?? "anon";
  return useQuery({
    queryKey: ["menu", "items", tenantScope, filters ?? {}],
    queryFn: () => fetchMenuItems(filters),
  });
}

export function useModifierGroups() {
  const { tenant } = useAuth();
  const tenantScope = tenant?.slug ?? "anon";
  return useQuery({
    queryKey: ["menu", "modifier-groups", tenantScope],
    queryFn: fetchModifierGroups,
  });
}

export function usePosCatalog(outletId?: string) {
  const { user, tenant } = useAuth();
  const tenantScope = tenant?.slug ?? "anon";
  const outletScope = outletId ?? user?.assignedOutlet?.slug ?? "default";
  return useQuery({
    queryKey: ["pos", "catalog", tenantScope, outletScope],
    queryFn: () => fetchPosCatalog(outletId),
  });
}

export function useMenuMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["menu"] });
    void queryClient.invalidateQueries({ queryKey: ["pos", "catalog"] });
  };

  return {
    createCategory: useMutation({
      mutationFn: createCategory,
      onSuccess: invalidate,
    }),
    createMenuItem: useMutation({
      mutationFn: createMenuItem,
      onSuccess: invalidate,
    }),
    updateMenuItem: useMutation({
      mutationFn: ({
        itemId,
        payload,
      }: {
        itemId: string;
        payload: Parameters<typeof updateMenuItem>[1];
      }) => updateMenuItem(itemId, payload),
      onSuccess: invalidate,
    }),
    archiveMenuItem: useMutation({
      mutationFn: archiveMenuItem,
      onSuccess: invalidate,
    }),
  };
}
