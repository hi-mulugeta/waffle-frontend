import { BarChart3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useAnalyticsCities,
  useAnalyticsProducts,
  useAnalyticsRevenue,
  useAnalyticsRules,
} from '@/hooks/queries/admin';
import { cn } from '@/lib/cn';
import { formatCurrency, statusToBadgeVariant } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

type AnalyticsTab = 'products' | 'rules' | 'cities' | 'revenue';

export function AdminAnalyticsScreen() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);

  const [tab, setTab] = useState<AnalyticsTab>('products');
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [productLimit, setProductLimit] = useState<25 | 50 | 100>(25);

  const range = useMemo(() => {
    const to = new Date();
    const from = new Date(to.getTime() - days * 86400_000);
    return {
      date_from: from.toISOString(),
      date_to: to.toISOString(),
    };
  }, [days]);

  const productsQuery = useAnalyticsProducts(
    { ...range, limit: productLimit },
    tab === 'products'
  );
  const rulesQuery = useAnalyticsRules(range, tab === 'rules');
  const citiesQuery = useAnalyticsCities(range, tab === 'cities');
  const revenueQuery = useAnalyticsRevenue(range, tab === 'revenue');

  const maxRevenue = useMemo(() => {
    const items = revenueQuery.data?.items ?? [];
    return items.reduce(
      (max, item) => Math.max(max, Number(item.gross_revenue_etb) || 0),
      1
    );
  }, [revenueQuery.data]);

  return (
    <AppShell title={t('admin.analytics.title')} backTo="/admin">
      <PageContainer className="mx-auto max-w-5xl">
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.analytics') },
          ]}
        />
        {/* Tabs + Date Range */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            className="grid grid-cols-4 gap-1 rounded-lg border border-border bg-surfaceMuted p-1"
          >
            {(
              [
                { value: 'products', label: t('admin.analytics.tab_products') },
                { value: 'rules', label: t('admin.analytics.tab_rules') },
                { value: 'cities', label: t('admin.analytics.tab_cities') },
                { value: 'revenue', label: t('admin.analytics.tab_revenue') },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                role="tab"
                aria-selected={tab === opt.value}
                onClick={() => setTab(opt.value)}
                className={cn(
                  'focus-ring min-h-tap rounded-md px-3 py-1.5 text-xs sm:text-sm font-medium transition-colors',
                  tab === opt.value
                    ? 'bg-surface text-textPrimary shadow-xs'
                    : 'text-textSecondary hover:text-textPrimary'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {([7, 30, 90] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDays(d)}
                className={cn(
                  'focus-ring rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  days === d
                    ? 'bg-ink text-white'
                    : 'border border-border bg-surface text-textSecondary hover:bg-surfaceMuted'
                )}
              >
                {t(`admin.analytics.range_${d}d`)}
              </button>
            ))}
          </div>
        </div>

        {/* PRODUCTS TAB */}
        {tab === 'products' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-textSecondary">
                {t('admin.analytics.limit_label')}
              </span>
              <div className="flex items-center gap-1.5">
                {([25, 50, 100] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setProductLimit(n)}
                    className={cn(
                      'focus-ring rounded-full px-3 py-1 text-xs font-semibold transition-colors tabular-nums',
                      productLimit === n
                        ? 'bg-accent text-white'
                        : 'border border-border bg-surface text-textSecondary hover:bg-surfaceMuted'
                    )}
                  >
                    {t('admin.analytics.top_n', { n })}
                  </button>
                ))}
              </div>
            </div>
            {productsQuery.isLoading && <Skeleton className="h-48 w-full rounded-xl" />}
            {productsQuery.isError && (
              <ErrorState
                message={(productsQuery.error as { message?: string })?.message}
                onRetry={() => productsQuery.refetch()}
              />
            )}
            {!productsQuery.isLoading &&
              !productsQuery.isError &&
              (productsQuery.data?.items.length ?? 0) === 0 && (
                <EmptyState
                  illustration={
                    <BarChart3 className="h-10 w-10 text-textSecondary" aria-hidden="true" />
                  }
                  title={t('admin.analytics.empty')}
                  body=""
                />
              )}
            {!productsQuery.isLoading &&
              !productsQuery.isError &&
              (productsQuery.data?.items.length ?? 0) > 0 && (
                <Card className="divide-y divide-border overflow-hidden">
                  {productsQuery.data!.items.map((item) => (
                    <div
                      key={item.product_id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-bold text-textPrimary">
                            {item.title}
                          </span>
                          <Badge variant={statusToBadgeVariant(item.status)}>
                            {t(`products.status.${item.status}`, {
                              defaultValue: item.status,
                            })}
                          </Badge>
                        </div>
                        <p className="text-xs text-textSecondary tabular-nums">
                          {item.category} · {t(`products.rule.${item.draw_rule}`)} ·{' '}
                          {t('admin.users.entries_count', { count: item.entries })} ·{' '}
                          {t('admin.analytics.unique_users', {
                            count: item.unique_users,
                          })}
                          {item.sell_through_pct !== null
                            ? ` · ${t('admin.analytics.sell_through', {
                                pct: item.sell_through_pct,
                              })}`
                            : ''}
                        </p>
                      </div>
                      <p className="font-display text-base font-extrabold text-accent tabular-nums">
                        {formatCurrency(item.revenue_etb, locale)}
                      </p>
                    </div>
                  ))}
                </Card>
              )}
          </div>
        )}

        {/* RULES TAB */}
        {tab === 'rules' && (
          <>
            {rulesQuery.isLoading && <Skeleton className="h-40 w-full rounded-xl" />}
            {rulesQuery.isError && (
              <ErrorState
                message={(rulesQuery.error as { message?: string })?.message}
                onRetry={() => rulesQuery.refetch()}
              />
            )}
            {!rulesQuery.isLoading &&
              !rulesQuery.isError &&
              (rulesQuery.data?.items.length ?? 0) === 0 && (
                <EmptyState
                  illustration={
                    <BarChart3 className="h-10 w-10 text-textSecondary" aria-hidden="true" />
                  }
                  title={t('admin.analytics.empty')}
                  body=""
                />
              )}
            {!rulesQuery.isLoading &&
              !rulesQuery.isError &&
              (rulesQuery.data?.items.length ?? 0) > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  {rulesQuery.data!.items.map((item) => (
                    <Card key={item.draw_rule} className="p-5 space-y-2">
                      <Badge variant="accent">
                        {t(`products.rule.${item.draw_rule}`)}
                      </Badge>
                      <p className="font-display text-2xl font-extrabold text-ink tabular-nums">
                        {formatCurrency(item.revenue_etb, locale)}
                      </p>
                      <p className="text-xs text-textSecondary tabular-nums">
                        {t('admin.analytics.product_count', {
                          count: item.product_count,
                        })}{' '}
                        · {t('admin.users.entries_count', { count: item.entries })}
                      </p>
                      <p className="text-xs text-textSecondary tabular-nums">
                        {t('admin.analytics.avg_per_product')}:{' '}
                        <span className="font-semibold text-textPrimary">
                          {formatCurrency(item.avg_revenue_per_product_etb, locale)}
                        </span>
                      </p>
                    </Card>
                  ))}
                </div>
              )}
          </>
        )}

        {/* CITIES TAB */}
        {tab === 'cities' && (
          <>
            {citiesQuery.isLoading && <Skeleton className="h-48 w-full rounded-xl" />}
            {citiesQuery.isError && (
              <ErrorState
                message={(citiesQuery.error as { message?: string })?.message}
                onRetry={() => citiesQuery.refetch()}
              />
            )}
            {!citiesQuery.isLoading &&
              !citiesQuery.isError &&
              (citiesQuery.data?.items.length ?? 0) === 0 && (
                <EmptyState
                  illustration={
                    <BarChart3 className="h-10 w-10 text-textSecondary" aria-hidden="true" />
                  }
                  title={t('admin.analytics.empty')}
                  body=""
                />
              )}
            {!citiesQuery.isLoading &&
              !citiesQuery.isError &&
              (citiesQuery.data?.items.length ?? 0) > 0 && (
                <Card className="divide-y divide-border overflow-hidden">
                  {citiesQuery.data!.items.map((item) => (
                    <div
                      key={item.city}
                      className="flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-textPrimary">
                          {item.city}
                        </p>
                        <p className="text-xs text-textSecondary tabular-nums">
                          {t('admin.users.entries_count', { count: item.entries })} ·{' '}
                          {t('admin.analytics.unique_users', {
                            count: item.unique_users,
                          })}{' '}
                          · {t('admin.analytics.wins', { count: item.wins })}
                        </p>
                      </div>
                      <p className="font-display text-base font-extrabold text-accent tabular-nums">
                        {formatCurrency(item.revenue_etb, locale)}
                      </p>
                    </div>
                  ))}
                </Card>
              )}
          </>
        )}

        {/* REVENUE TAB */}
        {tab === 'revenue' && (
          <>
            {revenueQuery.isLoading && <Skeleton className="h-56 w-full rounded-xl" />}
            {revenueQuery.isError && (
              <ErrorState
                message={(revenueQuery.error as { message?: string })?.message}
                onRetry={() => revenueQuery.refetch()}
              />
            )}
            {revenueQuery.data && (
              <div className="space-y-4">
                {/* Summary KPIs */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Card className="p-4">
                    <p className="text-xs text-textSecondary">
                      {t('admin.analytics.gross')}
                    </p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-ink tabular-nums">
                      {formatCurrency(revenueQuery.data.total_gross_etb, locale)}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs text-textSecondary">
                      {t('admin.analytics.refunds')}
                    </p>
                    <p className="mt-1 font-display text-2xl font-extrabold text-warning tabular-nums">
                      {formatCurrency(revenueQuery.data.total_refunds_etb, locale)}
                    </p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-xs text-textSecondary">
                      {t('admin.analytics.net')}
                    </p>
                    <p
                      className={cn(
                        'mt-1 font-display text-2xl font-extrabold tabular-nums',
                        Number(revenueQuery.data.total_net_etb) < 0
                          ? 'text-error'
                          : 'text-success'
                      )}
                    >
                      {formatCurrency(revenueQuery.data.total_net_etb, locale)}
                    </p>
                  </Card>
                </div>

                {revenueQuery.data.items.length === 0 ? (
                  <EmptyState
                    illustration={
                      <BarChart3
                        className="h-10 w-10 text-textSecondary"
                        aria-hidden="true"
                      />
                    }
                    title={t('admin.analytics.empty')}
                    body=""
                  />
                ) : (
                  <Card className="p-5 space-y-3">
                    {revenueQuery.data.items.map((row) => {
                      const gross = Number(row.gross_revenue_etb) || 0;
                      const refund = Number(row.refunds_etb) || 0;
                      const net = Number(row.net_revenue_etb) || 0;
                      const grossPct = Math.max(2, (gross / maxRevenue) * 100);
                      const refundPct = refund > 0 ? Math.max(2, (refund / maxRevenue) * 100) : 0;

                      return (
                        <div key={row.date} className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                            <span className="font-semibold text-textPrimary">
                              {row.date} ·{' '}
                              <span className="text-textSecondary font-normal">
                                {t('admin.analytics.payments', {
                                  count: row.payment_count,
                                })}
                              </span>
                            </span>
                            <div className="flex items-center gap-3">
                              <span className="text-textSecondary">
                                {formatCurrency(gross, locale)}
                              </span>
                              {refund > 0 && (
                                <span className="font-medium text-warning">
                                  -{formatCurrency(refund, locale)}
                                </span>
                              )}
                              <span
                                className={cn(
                                  'font-bold',
                                  net < 0 ? 'text-error' : 'text-success'
                                )}
                              >
                                {formatCurrency(net, locale)}
                              </span>
                            </div>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-surfaceMuted flex">
                            <div
                              className="h-full bg-accent transition-all"
                              style={{ width: `${Math.min(100, grossPct)}%` }}
                            />
                          </div>
                          {refundPct > 0 && (
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-surfaceMuted">
                              <div
                                className="h-full bg-warning transition-all"
                                style={{ width: `${Math.min(100, refundPct)}%` }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </Card>
                )}
              </div>
            )}
          </>
        )}
      </PageContainer>
    </AppShell>
  );
}
