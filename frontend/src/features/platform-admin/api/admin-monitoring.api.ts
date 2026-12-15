import { httpClient } from "@/lib/api/http-client";

export interface PlatformMonitoringData {
  collectedAt: string;
  environment: string;
  nodeVersion: string;
  uptimeSeconds: number;
  memory: {
    heapUsedMb: number;
    rssMb: number;
  };
  services: {
    api: { status: "healthy" | "degraded" };
    postgres: { status: "healthy" | "degraded"; latencyMs: number };
    redis: { status: "not_configured" | "healthy" | "degraded" };
    email: { status: "not_configured" | "healthy" | "degraded" };
  };
  counts: {
    tenantsTotal: number;
    activeTenants: number;
    outletsTotal: number;
    devicesTotal: number;
    openSupportCases: number;
    syncConflictsOpen: number;
    paymentJobsFailed: number;
  };
}

export async function fetchPlatformMonitoring(): Promise<PlatformMonitoringData> {
  const res = await httpClient.get<{
    success: boolean;
    data: PlatformMonitoringData;
  }>("/admin/monitoring");
  return res.data.data;
}
