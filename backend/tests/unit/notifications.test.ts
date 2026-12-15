import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import {
  NotificationChannel,
  NotificationPriority,
} from "../../src/modules/notifications/enums/notification.enums.js";
import {
  _resetNotificationStoreForTests,
  dispatchDomainNotification,
  getUnreadCount,
  listNotifications,
  markAllNotificationsRead,
  setNotificationReadState,
  updateUserPreferences,
} from "../../src/modules/notifications/services/notification.service.js";
import { renderNotificationTemplate } from "../../src/modules/notifications/templates/notification.templates.js";

describe("BREZZA-NOTIFICATION-001: Centralized Notification Engine", () => {
  beforeEach(() => {
    _resetNotificationStoreForTests();
  });

  it("deduplicates replayed domain events and isolates notifications across tenants", async () => {
    const first = await dispatchDomainNotification({
      tenantId: "tenant-a",
      recipientUserId: "user-1",
      eventId: "evt-ord-100",
      type: "kitchen.order_ready",
      vars: { orderNumber: "ORD-100" },
    });
    const replay = await dispatchDomainNotification({
      tenantId: "tenant-a",
      recipientUserId: "user-1",
      eventId: "evt-ord-100",
      type: "kitchen.order_ready",
      vars: { orderNumber: "ORD-100" },
    });

    assert.equal(first.deduplicated, false);
    assert.equal(replay.deduplicated, true);
    assert.equal(getUnreadCount("tenant-a", "user-1"), 1);
    assert.equal(getUnreadCount("tenant-b", "user-1"), 0);

    // Cross-tenant read attempt must fail with 404
    assert.throws(
      () => setNotificationReadState("tenant-b", "user-1", first.notification.id, true),
      /Notification not found/,
    );
  });

  it("preserves concurrently arriving notifications via cutoff in markAllNotificationsRead", async () => {
    await dispatchDomainNotification({
      tenantId: "tenant-a",
      recipientUserId: "user-1",
      eventId: "evt-1",
      type: "order.confirmed",
      vars: { orderNumber: "ORD-1" },
    });
    const cutoff = new Date(Date.now() + 5).toISOString();
    const res = markAllNotificationsRead("tenant-a", "user-1", cutoff);
    assert.equal(res.updatedCount, 1);
    assert.equal(getUnreadCount("tenant-a", "user-1"), 0);
  });

  it("escapes untrusted template variables and enforces quiet-hour bypass for CRITICAL alerts", async () => {
    const rendered = renderNotificationTemplate("inventory.low_stock", {
      itemName: "<script>alert(1)</script>Milk",
      remaining: "2L",
    });
    assert.ok(!rendered.titleEn.includes("<script>"));
    assert.ok(rendered.titleNe.includes("कम स्टक सूचना"));

    updateUserPreferences("tenant-a", "user-1", {
      quietHoursStart: "22:00",
      quietHoursEnd: "07:00",
      pushEnabled: true,
    });
    const critical = await dispatchDomainNotification({
      tenantId: "tenant-a",
      recipientUserId: "user-1",
      eventId: "evt-pay-unknown",
      type: "payment.unknown_outcome",
      vars: { orderNumber: "ORD-500" },
      priority: NotificationPriority.CRITICAL,
      channels: [NotificationChannel.IN_APP, NotificationChannel.PUSH],
      currentLocalTimeHHmm: "23:30",
    });
    assert.equal(critical.notification.mandatory, true);
    const page = listNotifications({ tenantId: "tenant-a", userId: "user-1" });
    assert.equal(page.items.length, 1);
    assert.equal(page.unreadCount, 1);
  });
});
