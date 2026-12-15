import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { httpClient } from "@/lib/api/http-client";

export type NotificationCategory =
  | "ORDERS"
  | "KITCHEN"
  | "PAYMENTS"
  | "INVENTORY"
  | "MANAGEMENT"
  | "CUSTOMERS"
  | "SAAS"
  | "SYSTEM";

export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "CRITICAL";

export interface NotificationItemRecord {
  id: string;
  type: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  mandatory: boolean;
  titleEn: string;
  titleNe: string;
  bodyEn: string;
  bodyNe: string;
  resourcePath: string | null;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPreferencesRecord {
  inAppEnabled: boolean;
  pushEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  soundEnabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  timezone: string;
  language: "en" | "ne";
  mutedCategories: NotificationCategory[];
}

export interface NotificationsListResponse {
  items: NotificationItemRecord[];
  unreadCount: number;
  pagination: {
    page: number;
    pageSize: number;
    totalItems: number;
    totalPages: number;
  };
}

export const NOTIFICATIONS_KEYS = {
  all: ["notifications"] as const,
  list: (filters: Record<string, unknown>) => ["notifications", "list", filters] as const,
  unreadCount: ["notifications", "unread-count"] as const,
  preferences: ["notifications", "preferences"] as const,
};

export function useNotificationsList(params: {
  page?: number;
  pageSize?: number;
  category?: string;
  priority?: string;
  unreadOnly?: boolean;
  q?: string;
}) {
  return useQuery({
    queryKey: NOTIFICATIONS_KEYS.list(params),
    queryFn: async ({ signal }): Promise<NotificationsListResponse> => {
      const res = await httpClient.get<{
        data: NotificationItemRecord[];
        meta?: {
          unreadCount?: number;
          pagination?: NotificationsListResponse["pagination"];
        };
      }>("/notifications", { params, signal });
      return {
        items: res.data.data ?? [],
        unreadCount: res.data.meta?.unreadCount ?? 0,
        pagination: res.data.meta?.pagination ?? {
          page: 1,
          pageSize: 20,
          totalItems: 0,
          totalPages: 1,
        },
      };
    },
    staleTime: 15_000,
  });
}

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEYS.unreadCount,
    queryFn: async ({ signal }) => {
      const res = await httpClient.get<{ data: { unreadCount: number } }>(
        "/notifications/unread-count",
        { signal },
      );
      return res.data.data.unreadCount;
    },
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
}

export function useToggleNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, isRead }: { id: string; isRead: boolean }) => {
      const endpoint = isRead
        ? `/notifications/${id}/read`
        : `/notifications/${id}/unread`;
      const res = await httpClient.patch<{ data: NotificationItemRecord }>(endpoint);
      return res.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEYS.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await httpClient.patch<{ data: { updatedCount: number } }>(
        "/notifications/read-all",
        { cutoff: new Date().toISOString() },
      );
      return res.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEYS.all });
    },
  });
}

export function useNotificationPreferences() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEYS.preferences,
    queryFn: async ({ signal }) => {
      const res = await httpClient.get<{ data: NotificationPreferencesRecord }>(
        "/notifications/preferences",
        { signal },
      );
      return res.data.data;
    },
    staleTime: 60_000,
  });
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (patch: Partial<NotificationPreferencesRecord>) => {
      const res = await httpClient.patch<{ data: NotificationPreferencesRecord }>(
        "/notifications/preferences",
        patch,
      );
      return res.data.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(NOTIFICATIONS_KEYS.preferences, updated);
    },
  });
}
