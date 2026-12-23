import {
  Activity,
  Bell,
  Clock,
  Lock,
  RotateCcw,
  Ticket,
  Truck,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { PullToRefresh } from '@/components/ui/PullToRefresh';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminDashboard } from '@/hooks/queries/admin';
import { formatCurrency } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

export function AdminDashboardScreen() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const query = useAdminDashboard();
  const data = query.data;

  const cards = data
    ? [
        {
          label: t('admin.dashboard.total_users'),
          value: data.total_users.toLocaleString('en-US'),
          icon: Users,
        },
        {
          label: t('admin.dashboard.new_users_today'),
          value: data.new_users_today.toLocaleString('en-US'),
          icon: UserPlus,
        },
        {
          label: t('admin.dashboard.active_products'),
          value: data.active_products.toLocaleString('en-US'),
          icon: Activity,
        },
        {
          label: t('admin.dashboard.entries_today'),
          value: data.entries_today.toLocaleString('en-US'),
          icon: Ticket,
        },
        {
          label: t('admin.dashboard.revenue_today'),
          value: formatCurrency(data.revenue_today_etb, locale),
          icon: Wallet,
        },
        {
          label: t('admin.dashboard.refunds_today'),
          value: formatCurrency(data.refunds_today_etb, locale),
          icon: RotateCcw,
        },
        {
          label: t('admin.dashboard.frozen_wallets'),
          value: data.frozen_wallets.toLocaleString('en-US'),
          icon: Lock,
        },
        {
          label: t('admin.dashboard.pending_draws'),
          value: data.pending_draws.toLocaleString('en-US'),
          icon: Clock,
        },
        {
          label: t('admin.dashboard.pending_deliveries'),
          value: data.pending_deliveries.toLocaleString('en-US'),
          icon: Truck,
        },
        {
          label: t('admin.dashboard.unread_notifications'),
          value: data.unread_notifications.toLocaleString('en-US'),
          icon: Bell,
        },
      ]
    : [];

  return (
    <AppShell title={t('admin.dashboard.title')} backTo="/admin">
      <PullToRefresh onRefresh={async () => { await query.refetch(); }}>
        <PageContainer className="mx-auto max-w-5xl">
          <Breadcrumbs
            items={[
              { label: t('admin.breadcrumb.admin'), to: '/admin' },
              { label: t('admin.breadcrumb.dashboard') },
            ]}
          />
          <p className="text-sm text-textSecondary">
            {t('admin.dashboard.subtitle')}
          </p>

          {query.isLoading && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
          )}

          {query.isError && (
            <ErrorState
              message={(query.error as { message?: string })?.message}
              onRetry={() => query.refetch()}
            />
          )}

          {data && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {cards.map((stat) => {
                const Icon = stat.icon;
                return (
                  <Card key={stat.label} className="p-4 space-y-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surfaceMuted text-accent">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="font-display text-xl font-extrabold text-ink tabular-nums">
                        {stat.value}
                      </p>
                      <p className="text-xs text-textSecondary">{stat.label}</p>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </PageContainer>
      </PullToRefresh>
    </AppShell>
  );
}
