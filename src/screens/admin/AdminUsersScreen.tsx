import { Users, Wallet } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { NumberedPagination } from '@/components/ui/PaginationBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminUsers } from '@/hooks/queries/admin';
import {
  formatCurrency,
  formatDate,
  formatDisplayPhone,
  statusToBadgeVariant,
} from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import { VALID_CITIES } from '@/types/api';

export function AdminUsersScreen() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);

  const [status, setStatus] = useState('');
  const [city, setCity] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);

  const query = useAdminUsers({
    status: status || undefined,
    city: city || undefined,
    role: role || undefined,
    page,
    page_size: 20,
  });

  const items = query.data?.items ?? [];
  const totalPages = Math.max(
    1,
    Math.ceil((query.data?.total ?? 0) / (query.data?.page_size ?? 20))
  );

  return (
    <AppShell title={t('admin.users.title')} backTo="/admin">
      <PageContainer className="mx-auto max-w-4xl">
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.users') },
          ]}
        />
        <Card className="p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.users.filter_status')}
              className="focus-ring min-h-tap rounded-md border border-border bg-surface px-3 text-sm text-textPrimary"
            >
              <option value="">{t('admin.users.all_statuses')}</option>
              <option value="active">active</option>
              <option value="pending">pending</option>
              <option value="suspended">suspended</option>
            </select>

            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.users.filter_city')}
              className="focus-ring min-h-tap rounded-md border border-border bg-surface px-3 text-sm text-textPrimary"
            >
              <option value="">{t('admin.users.all_cities')}</option>
              {VALID_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.users.filter_role')}
              className="focus-ring min-h-tap rounded-md border border-border bg-surface px-3 text-sm text-textPrimary"
            >
              <option value="">{t('admin.users.all_roles')}</option>
              <option value="user">user</option>
              <option value="admin">admin</option>
            </select>
          </div>
        </Card>

        {query.data && (
          <p className="text-xs font-medium text-textSecondary tabular-nums">
            {t('admin.users.total_count', { total: query.data.total })}
          </p>
        )}

        {query.isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-lg" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        )}

        {query.isError && (
          <ErrorState
            message={(query.error as { message?: string })?.message}
            onRetry={() => query.refetch()}
          />
        )}

        {!query.isLoading && !query.isError && items.length === 0 && (
          <EmptyState
            illustration={
              <Users className="h-10 w-10 text-textSecondary" aria-hidden="true" />
            }
            title={t('admin.users.empty')}
            body=""
          />
        )}

        {!query.isLoading && !query.isError && items.length > 0 && (
          <div className="space-y-4">
            <Card className="divide-y divide-border overflow-hidden">
              {items.map((u) => (
                <div
                  key={u.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-textPrimary">
                        {u.name || `User #${u.id}`}
                      </span>
                      <Badge variant={statusToBadgeVariant(u.status)}>
                        {u.status}
                      </Badge>
                      {u.role === 'admin' && (
                        <Badge variant="accent">admin</Badge>
                      )}
                      {u.wallet_status === 'frozen' && (
                        <Badge variant="error">{t('wallet.status_frozen')}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-textSecondary tabular-nums">
                      #{u.id} · {formatDisplayPhone(u.phone)}
                      {u.city ? ` · ${u.city}` : ''} ·{' '}
                      {formatDate(u.created_at, locale)}
                    </p>
                    <p className="text-xs text-textSecondary tabular-nums">
                      {t('admin.users.entries_count', { count: u.paid_entries })} ·{' '}
                      {t('admin.users.wins_count', { count: u.wins })}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end shrink-0">
                    <p className="font-display text-sm font-bold text-ink tabular-nums">
                      {t('admin.users.wallet_label')}:{' '}
                      {formatCurrency(u.wallet_balance, locale)}
                    </p>
                    <Link
                      to={`/admin/wallets/${u.id}`}
                      className="focus-ring inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-accent hover:bg-surfaceMuted"
                    >
                      <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('admin.users.open_wallet')}</span>
                    </Link>
                  </div>
                </div>
              ))}
            </Card>

            <NumberedPagination
              page={page}
              totalPages={totalPages}
              totalItems={query.data?.total ?? items.length}
              shownCount={items.length}
              onPageChange={setPage}
            />
          </div>
        )}
      </PageContainer>
    </AppShell>
  );
}
