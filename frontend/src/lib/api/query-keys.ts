export interface TenantScopeKey {
  tenantId?: string | null;
  outletId?: string | null;
}

function normalizeScope(scope?: TenantScopeKey) {
  return {
    tenantId: scope?.tenantId ?? "default",
    outletId: scope?.outletId ?? "all",
  } as const;
}

/**
 * Strongly typed, tenant- and outlet-scoped React Query key factory
 * to prevent cross-tenant or cross-outlet cache leakage.
 */
export const queryKeys = {
  auth: {
    me: () => ["auth", "me"] as const,
  },
  pos: {
    all: (scope?: TenantScopeKey) => ["pos", normalizeScope(scope)] as const,
    orders: (scope?: TenantScopeKey, filter?: string) =>
      ["pos", normalizeScope(scope), "orders", filter ?? "all"] as const,
    kds: (scope?: TenantScopeKey) =>
      ["pos", normalizeScope(scope), "kds"] as const,
    tables: (scope?: TenantScopeKey) =>
      ["pos", normalizeScope(scope), "tables"] as const,
  },
  customers: {
    all: (scope?: TenantScopeKey) =>
      ["customers", normalizeScope(scope)] as const,
    list: (scope?: TenantScopeKey, search?: string) =>
      ["customers", normalizeScope(scope), "list", search ?? ""] as const,
    detail: (scope: TenantScopeKey | undefined, customerId: string) =>
      ["customers", normalizeScope(scope), "detail", customerId] as const,
  },
  audit: {
    all: (scope?: TenantScopeKey) =>
      ["audit", normalizeScope(scope)] as const,
    logs: (scope?: TenantScopeKey, filters?: Record<string, string>) =>
      ["audit", normalizeScope(scope), "logs", filters ?? {}] as const,
  },
  multiOutlet: {
    all: (scope?: TenantScopeKey) =>
      ["multi-outlet", normalizeScope(scope)] as const,
    summary: (scope?: TenantScopeKey, dateRange?: string) =>
      ["multi-outlet", normalizeScope(scope), "summary", dateRange ?? "today"] as const,
  },
  staff: {
    all: (scope?: TenantScopeKey) =>
      ["staff", normalizeScope(scope)] as const,
    list: (scope?: TenantScopeKey, role?: string) =>
      ["staff", normalizeScope(scope), "list", role ?? "all"] as const,
  },
} as const;
