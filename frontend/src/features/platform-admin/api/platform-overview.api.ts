import { httpClient } from "@/lib/api/http-client";
import type { DeviceSyncStatus } from "./admin-devices.api";

export interface PlatformOverviewData {
  metrics: {
    totalTenants: number;
    activeTenants: number;
    totalOutlets: number;
    totalDevices: number;
    onlineDevices: number;
    attentionDevicesCount: number;
    totalPendingOrders: number;
    trialsEndingSoonCount: number;
    overdueSubscriptionsCount: number;
    openSupportCasesCount: number;
    mrrNpr: number;
  };
  planBreakdown: Array<{
    planId: string;
    count: number;
  }>;
  attentionDevices: Array<{
    slug: string;
    name: string;
    syncStatus: DeviceSyncStatus;
    pendingOrdersCount: number;
    lastReportedAt: string | null;
    tenant: { slug: string; name: string };
    outlet: { slug: string; name: string } | null;
  }>;
  trialsEndingSoon: Array<{
    slug: string;
    name: string;
    planId: string;
    trialEndsAt: string | null;
  }>;
  overdueTenants: Array<{
    slug: string;
    name: string;
    planId: string;
    status: string;
    subscriptionEndsAt: string | null;
  }>;
  recentAudits: Array<{
    slug: string;
    action: string;
    auditAction?: string;
    entity: string;
    severity: string;
    reason: string | null;
    createdAt: string;
    actor: { slug: string; name: string; role: string } | null;
  }>;
}

export async function fetchPlatformOverview() {
  const res = await httpClient.get<{
    success: boolean;
    data: PlatformOverviewData;
  }>("/admin/overview");
  return res.data.data;
}
