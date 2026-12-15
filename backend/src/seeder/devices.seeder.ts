import { prisma } from "@/lib/dbConnect.js";

export async function seedDevices(): Promise<number> {
  const tenant = await prisma.tenant.findUnique({
    where: { slug: "brezza-demo-cafe" },
  });
  if (!tenant) return 0;

  const thamel = await prisma.outlet.upsert({
    where: { slug: "thamel-flagship" },
    update: {},
    create: {
      slug: "thamel-flagship",
      tenantId: tenant.tenantId,
      name: "Thamel Flagship",
      address: "Thamel, Kathmandu",
    },
  });

  const jhamsikhel = await prisma.outlet.upsert({
    where: { slug: "jhamsikhel-roastery" },
    update: {},
    create: {
      slug: "jhamsikhel-roastery",
      tenantId: tenant.tenantId,
      name: "Jhamsikhel Roastery",
      address: "Jhamsikhel, Lalitpur",
    },
  });

  const now = Date.now();

  const devices = [
    {
      slug: "dev-thamel-counter-01",
      outletId: thamel.outletId,
      name: "Counter iPad 01",
      platform: "ios" as const,
      appVersion: "1.4.2",
      syncStatus: "online" as const,
      lastSeenAt: new Date(now - 2 * 60 * 1000),
      lastSyncAt: new Date(now - 2 * 60 * 1000),
      lastReportedAt: new Date(now - 2 * 60 * 1000),
      pendingOrdersCount: 0,
      recentSyncErrors: [],
    },
    {
      slug: "dev-thamel-barista-01",
      outletId: thamel.outletId,
      name: "Barista Display 01",
      platform: "android" as const,
      appVersion: "1.4.1",
      syncStatus: "delayed" as const,
      lastSeenAt: new Date(now - 18 * 60 * 1000),
      lastSyncAt: new Date(now - 42 * 60 * 1000),
      lastReportedAt: new Date(now - 18 * 60 * 1000),
      pendingOrdersCount: 3,
      recentSyncErrors: [
        {
          code: "NETWORK_TIMEOUT",
          message: "Upstream sync push timed out after 15,000ms",
          at: new Date(now - 19 * 60 * 1000).toISOString(),
        },
      ],
    },
    {
      slug: "dev-jhamsikhel-patio-02",
      outletId: jhamsikhel.outletId,
      name: "Patio Tablet 02",
      platform: "android" as const,
      appVersion: "1.3.9",
      syncStatus: "error" as const,
      lastSeenAt: new Date(now - 35 * 60 * 1000),
      lastSyncAt: new Date(now - 3 * 60 * 60 * 1000),
      lastReportedAt: new Date(now - 35 * 60 * 1000),
      pendingOrdersCount: 14,
      recentSyncErrors: [
        {
          code: "ITEM_NOT_FOUND",
          message: "Offline order references deleted menu item",
          clientUuid: "c3e9a1b2-4d77-4a3e-9f6a-9c1e7d100001",
          at: new Date(now - 36 * 60 * 1000).toISOString(),
        },
        {
          code: "APP_UPDATE_REQUIRED",
          message: "Schema version 2 is deprecated; update app to 1.4.x",
          at: new Date(now - 75 * 60 * 1000).toISOString(),
        },
      ],
    },
  ];

  for (const dev of devices) {
    await prisma.device.upsert({
      where: { slug: dev.slug },
      update: {
        name: dev.name,
        outletId: dev.outletId,
        platform: dev.platform,
        appVersion: dev.appVersion,
        syncStatus: dev.syncStatus,
        lastSeenAt: dev.lastSeenAt,
        lastSyncAt: dev.lastSyncAt,
        lastReportedAt: dev.lastReportedAt,
        pendingOrdersCount: dev.pendingOrdersCount,
        recentSyncErrors: dev.recentSyncErrors,
        revokedAt: null,
      },
      create: {
        slug: dev.slug,
        tenantId: tenant.tenantId,
        outletId: dev.outletId,
        name: dev.name,
        platform: dev.platform,
        appVersion: dev.appVersion,
        syncStatus: dev.syncStatus,
        lastSeenAt: dev.lastSeenAt,
        lastSyncAt: dev.lastSyncAt,
        lastReportedAt: dev.lastReportedAt,
        pendingOrdersCount: dev.pendingOrdersCount,
        recentSyncErrors: dev.recentSyncErrors,
      },
    });
  }

  return devices.length;
}
