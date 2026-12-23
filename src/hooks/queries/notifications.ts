import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import type {
  NotificationsListResponse,
  UnreadCountResponse,
} from '@/types/api';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (params: { unread_only?: boolean; limit?: number; offset?: number }) =>
    ['notifications', 'list', params] as const,
  unreadCount: ['notifications', 'unread-count'] as const,
};

function usePageVisible() {
  const [visible, setVisible] = useState(
    typeof document === 'undefined' ? true : !document.hidden
  );

  useEffect(() => {
    const onChange = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  return visible;
}

export function useNotifications(params?: {
  unread_only?: boolean;
  limit?: number;
  offset?: number;
}) {
  const clean = {
    unread_only: params?.unread_only ?? false,
    limit: params?.limit ?? 30,
    offset: params?.offset ?? 0,
  };
  return useQuery<NotificationsListResponse>({
    queryKey: notificationKeys.list(clean),
    queryFn: async () => {
      const { data } = await api.get<NotificationsListResponse>('/notifications', {
        params: clean,
      });
      return data;
    },
    staleTime: 15_000,
  });
}

export function useInfiniteNotifications(unreadOnly = false, limit = 20) {
  return useInfiniteQuery<NotificationsListResponse>({
    queryKey: ['notifications', 'infinite', { unreadOnly, limit }] as const,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const offset = Number(pageParam) || 0;
      const { data } = await api.get<NotificationsListResponse>('/notifications', {
        params: { unread_only: unreadOnly, limit, offset },
      });
      return data;
    },
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, p) => sum + p.items.length, 0);
      if (lastPage.items.length < limit || loaded >= lastPage.total) {
        return undefined;
      }
      return loaded;
    },
    staleTime: 15_000,
  });
}

export function useUnreadNotificationCount(enabled = true) {
  const visible = usePageVisible();
  return useQuery<UnreadCountResponse>({
    queryKey: notificationKeys.unreadCount,
    queryFn: async () => {
      const { data } = await api.get<UnreadCountResponse>(
        '/notifications/unread-count'
      );
      return data;
    },
    enabled,
    staleTime: 15_000,
    refetchInterval: enabled && visible ? 30_000 : false,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation<{ status: string }, Error, number>({
    mutationFn: async (notificationId) => {
      const { data } = await api.post<{ status: string }>(
        `/notifications/${notificationId}/read`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation<{ marked_read: number }, Error, void>({
    mutationFn: async () => {
      const { data } = await api.post<{ marked_read: number }>(
        '/notifications/read-all'
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}

export function useDeleteNotification() {
  const queryClient = useQueryClient();
  return useMutation<{ status: string }, Error, number>({
    mutationFn: async (notificationId) => {
      const { data } = await api.post<{ status: string }>(
        `/notifications/${notificationId}/delete`
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
}
