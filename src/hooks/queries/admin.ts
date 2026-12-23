import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import type {
  AdminDashboardResponse,
  AdminUsersListResponse,
  AnalyticsCitiesResponse,
  AnalyticsProductsResponse,
  AnalyticsRevenueResponse,
  AnalyticsRulesResponse,
  AuditLogListResponse,
} from '@/types/api';

export interface DateRangeParams {
  date_from?: string;
  date_to?: string;
}

export const adminKeys = {
  dashboard: ['admin', 'dashboard'] as const,
  users: (params?: {
    status?: string;
    city?: string;
    role?: string;
    page?: number;
    page_size?: number;
  }) => ['admin', 'users', params ?? {}] as const,
  auditLog: (params?: {
    actor_id?: number;
    action?: string;
    entity_type?: string;
    entity_id?: number;
    date_from?: string;
    date_to?: string;
    page?: number;
    page_size?: number;
  }) => ['admin', 'audit-log', params ?? {}] as const,
  analyticsProducts: (params?: DateRangeParams & { limit?: number }) =>
    ['admin', 'analytics', 'products', params ?? {}] as const,
  analyticsRules: (params?: DateRangeParams) =>
    ['admin', 'analytics', 'rules', params ?? {}] as const,
  analyticsCities: (params?: DateRangeParams) =>
    ['admin', 'analytics', 'cities', params ?? {}] as const,
  analyticsRevenue: (params?: DateRangeParams) =>
    ['admin', 'analytics', 'revenue', params ?? {}] as const,
};

export function useAdminDashboard() {
  return useQuery<AdminDashboardResponse>({
    queryKey: adminKeys.dashboard,
    queryFn: async () => {
      const { data } = await api.get<AdminDashboardResponse>('/admin/dashboard');
      return data;
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });
}

export function useAdminUsers(params?: {
  status?: string;
  city?: string;
  role?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery<AdminUsersListResponse>({
    queryKey: adminKeys.users(params),
    queryFn: async () => {
      const clean: Record<string, string | number> = {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 20,
      };
      if (params?.status) clean.status = params.status;
      if (params?.city) clean.city = params.city;
      if (params?.role) clean.role = params.role;
      const { data } = await api.get<AdminUsersListResponse>('/admin/users', {
        params: clean,
      });
      return data;
    },
    staleTime: 20_000,
  });
}

export function useAuditLog(params?: {
  actor_id?: number;
  action?: string;
  entity_type?: string;
  entity_id?: number;
  date_from?: string;
  date_to?: string;
  page?: number;
  page_size?: number;
}) {
  return useQuery<AuditLogListResponse>({
    queryKey: adminKeys.auditLog(params),
    queryFn: async () => {
      const clean: Record<string, string | number> = {
        page: params?.page ?? 1,
        page_size: params?.page_size ?? 30,
      };
      if (params?.actor_id) clean.actor_id = params.actor_id;
      if (params?.action) clean.action = params.action;
      if (params?.entity_type) clean.entity_type = params.entity_type;
      if (params?.entity_id) clean.entity_id = params.entity_id;
      if (params?.date_from) clean.date_from = params.date_from;
      if (params?.date_to) clean.date_to = params.date_to;
      const { data } = await api.get<AuditLogListResponse>('/admin/audit-log', {
        params: clean,
      });
      return data;
    },
    staleTime: 15_000,
  });
}

export function useAnalyticsProducts(
  params?: DateRangeParams & { limit?: number },
  enabled = true
) {
  return useQuery<AnalyticsProductsResponse>({
    queryKey: adminKeys.analyticsProducts(params),
    queryFn: async () => {
      const clean: Record<string, string | number> = {
        limit: params?.limit ?? 50,
      };
      if (params?.date_from) clean.date_from = params.date_from;
      if (params?.date_to) clean.date_to = params.date_to;
      const { data } = await api.get<AnalyticsProductsResponse>(
        '/admin/analytics/products',
        { params: clean }
      );
      return data;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useAnalyticsRules(params?: DateRangeParams, enabled = true) {
  return useQuery<AnalyticsRulesResponse>({
    queryKey: adminKeys.analyticsRules(params),
    queryFn: async () => {
      const clean: Record<string, string> = {};
      if (params?.date_from) clean.date_from = params.date_from;
      if (params?.date_to) clean.date_to = params.date_to;
      const { data } = await api.get<AnalyticsRulesResponse>(
        '/admin/analytics/rules',
        { params: clean }
      );
      return data;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useAnalyticsCities(params?: DateRangeParams, enabled = true) {
  return useQuery<AnalyticsCitiesResponse>({
    queryKey: adminKeys.analyticsCities(params),
    queryFn: async () => {
      const clean: Record<string, string> = {};
      if (params?.date_from) clean.date_from = params.date_from;
      if (params?.date_to) clean.date_to = params.date_to;
      const { data } = await api.get<AnalyticsCitiesResponse>(
        '/admin/analytics/cities',
        { params: clean }
      );
      return data;
    },
    enabled,
    staleTime: 30_000,
  });
}

export function useAnalyticsRevenue(params?: DateRangeParams, enabled = true) {
  return useQuery<AnalyticsRevenueResponse>({
    queryKey: adminKeys.analyticsRevenue(params),
    queryFn: async () => {
      const clean: Record<string, string> = {};
      if (params?.date_from) clean.date_from = params.date_from;
      if (params?.date_to) clean.date_to = params.date_to;
      const { data } = await api.get<AnalyticsRevenueResponse>(
        '/admin/analytics/revenue',
        { params: clean }
      );
      return data;
    },
    enabled,
    staleTime: 30_000,
  });
}
