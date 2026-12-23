import { RotateCcw, Ticket, Trophy } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadMoreFooter } from '@/components/ui/PaginationBar';
import { PullToRefresh } from '@/components/ui/PullToRefresh';
import { Skeleton } from '@/components/ui/Skeleton';
import { WinCard } from '@/components/win/WinCard';
import { useAllMyEntries } from '@/hooks/queries/entries';
import { useMyRefunds } from '@/hooks/queries/wallet';
import { useMyWins } from '@/hooks/queries/wins';
import { cn } from '@/lib/cn';
import {
  formatCurrency,
  formatDate,
  statusToBadgeVariant,
} from '@/lib/format';
import { useUiStore } from '@/stores/ui';

const ENTRIES_BATCH = 10;
const WINS_BATCH = 6;
const REFUNDS_BATCH = 10;

export function MyEntriesScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const locale = useUiStore((s) => s.locale);
  const [searchParams, setSearchParams] = useSearchParams();

  const rawTab = searchParams.get('tab');
  const activeTab: 'entries' | 'wins' | 'refunds' =
    rawTab === 'wins' ? 'wins' : rawTab === 'refunds' ? 'refunds' : 'entries';
  const entriesQuery = useAllMyEntries();
  const winsQuery = useMyWins();
  const refundsQuery = useMyRefunds();

  const [entriesVisible, setEntriesVisible] = useState(ENTRIES_BATCH);
  const [winsVisible, setWinsVisible] = useState(WINS_BATCH);
  const [refundsVisible, setRefundsVisible] = useState(REFUNDS_BATCH);

  const allEntries = entriesQuery.data?.entries ?? [];
  const visibleEntries = allEntries.slice(0, entriesVisible);

  const allWins = winsQuery.data ?? [];
  const visibleWins = allWins.slice(0, winsVisible);

  const allRefunds = refundsQuery.data ?? [];
  const visibleRefunds = allRefunds.slice(0, refundsVisible);

  const winningProductIds = new Set(allWins.map((w) => w.product_id));

  const handleRefresh = async () => {
    await Promise.all([
      entriesQuery.refetch(),
      winsQuery.refetch(),
      refundsQuery.refetch(),
    ]);
  };

  return (
    <AppShell
      title={
        activeTab === 'wins'
          ? t('wins.title')
          : activeTab === 'refunds'
            ? t('refunds.title')
            : t('nav.my_entries')
      }
    >
      <PullToRefresh onRefresh={handleRefresh}>
        <PageContainer className="mx-auto max-w-3xl">
          {/* Tabs */}
          <div
            role="tablist"
            className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-surfaceMuted p-1"
          >
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'entries'}
              onClick={() => setSearchParams({})}
              className={cn(
                'focus-ring min-h-tap rounded-md px-2 py-2 text-xs sm:text-sm font-medium transition-colors',
                activeTab === 'entries'
                  ? 'bg-surface text-textPrimary shadow-xs'
                  : 'text-textSecondary hover:text-textPrimary'
              )}
            >
              {t('wins.tab_entries')}
              {entriesQuery.data ? ` (${entriesQuery.data.total})` : ''}
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'wins'}
              onClick={() => setSearchParams({ tab: 'wins' })}
              className={cn(
                'focus-ring min-h-tap rounded-md px-2 py-2 text-xs sm:text-sm font-medium transition-colors',
                activeTab === 'wins'
                  ? 'bg-surface text-textPrimary shadow-xs'
                  : 'text-textSecondary hover:text-textPrimary'
              )}
            >
              {t('wins.tab_wins')}
              {winsQuery.data ? ` (${winsQuery.data.length})` : ''}
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={activeTab === 'refunds'}
              onClick={() => setSearchParams({ tab: 'refunds' })}
              className={cn(
                'focus-ring min-h-tap rounded-md px-2 py-2 text-xs sm:text-sm font-medium transition-colors',
                activeTab === 'refunds'
                  ? 'bg-surface text-textPrimary shadow-xs'
                  : 'text-textSecondary hover:text-textPrimary'
              )}
            >
              {t('refunds.tab')}
              {refundsQuery.data ? ` (${refundsQuery.data.length})` : ''}
            </button>
          </div>

          {activeTab === 'entries' && (
            <div className="space-y-4">
              {entriesQuery.data && entriesQuery.data.total > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  <Card className="p-4 text-center">
                    <p className="text-xs text-textSecondary">
                      {t('wins.total_entries')}
                    </p>
                    <p className="mt-1 text-xl font-bold tabular-nums text-textPrimary">
                      {entriesQuery.data.total}
                    </p>
                  </Card>
                  <Card className="p-4 text-center">
                    <p className="text-xs text-textSecondary">
                      {t('wins.total_spent')}
                    </p>
                    <p className="mt-1 text-xl font-bold tabular-nums text-accent">
                      {formatCurrency(entriesQuery.data.total_paid_etb, locale)}
                    </p>
                  </Card>
                </div>
              )}

              {entriesQuery.isLoading && (
                <div className="space-y-3">
                  <Skeleton className="h-24 w-full rounded-lg" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                </div>
              )}

              {entriesQuery.isError && (
                <ErrorState
                  message={
                    (entriesQuery.error as { message?: string })?.message
                  }
                  onRetry={() => entriesQuery.refetch()}
                />
              )}

              {!entriesQuery.isLoading &&
                !entriesQuery.isError &&
                allEntries.length === 0 && (
                  <EmptyState
                    title={t('wins.empty_entries_title')}
                    body={t('wins.empty_entries_body')}
                    ctaLabel={t('nav.home')}
                    onCta={() => navigate('/')}
                  />
                )}

              {!entriesQuery.isLoading &&
                !entriesQuery.isError &&
                allEntries.length > 0 && (
                  <div className="space-y-3">
                    <div className="space-y-3">
                      {visibleEntries.map((entry) => {
                        const isWinnerProduct = winningProductIds.has(
                          entry.product_id
                        );
                        return (
                          <Link
                            key={entry.spot_id}
                            to={`/products/${entry.product_id}`}
                            className="focus-ring block rounded-lg"
                          >
                            <Card
                              className={cn(
                                'ticket-perforation pl-4 pr-4 py-4 flex items-center justify-between gap-3 transition-shadow hover:shadow-md',
                                isWinnerProduct && 'border-gold/60 bg-goldSubtle/20'
                              )}
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="inline-flex items-center gap-1 rounded-sm bg-surfaceMuted px-2 py-0.5 text-xs font-semibold text-textPrimary tabular-nums">
                                    <Ticket
                                      className="h-3 w-3 text-accent"
                                      aria-hidden="true"
                                    />
                                    #{entry.spot_number}
                                  </span>
                                  {isWinnerProduct && (
                                    <Badge variant="success">
                                      <Trophy
                                        className="h-3 w-3"
                                        aria-hidden="true"
                                      />
                                      <span>{t('wins.winner_ribbon')}</span>
                                    </Badge>
                                  )}
                                </div>
                                <h3 className="truncate text-base font-semibold text-textPrimary">
                                  {entry.product_title}
                                </h3>
                                <p className="text-xs text-textSecondary">
                                  {formatDate(entry.purchased_at, locale)}
                                </p>
                              </div>
                              <Badge variant={statusToBadgeVariant(entry.status)}>
                                {t(`products.status.${entry.product_status}`, {
                                  defaultValue: entry.status,
                                })}
                              </Badge>
                            </Card>
                          </Link>
                        );
                      })}
                    </div>

                    <LoadMoreFooter
                      hasMore={allEntries.length > visibleEntries.length}
                      shownCount={visibleEntries.length}
                      totalCount={allEntries.length}
                      onLoadMore={() => setEntriesVisible((c) => c + ENTRIES_BATCH)}
                    />
                  </div>
                )}
            </div>
          )}

          {activeTab === 'wins' && (
            <div className="space-y-3">
              {winsQuery.isLoading && (
                <div className="space-y-3">
                  <Skeleton className="h-36 w-full rounded-lg" />
                  <Skeleton className="h-36 w-full rounded-lg" />
                </div>
              )}

              {winsQuery.isError && (
                <ErrorState
                  message={(winsQuery.error as { message?: string })?.message}
                  onRetry={() => winsQuery.refetch()}
                />
              )}

              {!winsQuery.isLoading &&
                !winsQuery.isError &&
                allWins.length === 0 && (
                  <EmptyState
                    title={t('wins.empty_wins_title')}
                    body={t('wins.empty_wins_body')}
                    ctaLabel={t('nav.home')}
                    onCta={() => navigate('/')}
                  />
                )}

              {!winsQuery.isLoading &&
                !winsQuery.isError &&
                allWins.length > 0 && (
                  <div className="space-y-3">
                    <div className="space-y-3">
                      {visibleWins.map((win) => (
                        <WinCard key={win.product_id} win={win} />
                      ))}
                    </div>

                    <LoadMoreFooter
                      hasMore={allWins.length > visibleWins.length}
                      shownCount={visibleWins.length}
                      totalCount={allWins.length}
                      onLoadMore={() => setWinsVisible((c) => c + WINS_BATCH)}
                    />
                  </div>
                )}
            </div>
          )}

          {activeTab === 'refunds' && (
            <div className="space-y-3">
              {refundsQuery.isLoading && (
                <div className="space-y-3">
                  <Skeleton className="h-24 w-full rounded-lg" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                </div>
              )}

              {refundsQuery.isError && (
                <ErrorState
                  message={(refundsQuery.error as { message?: string })?.message}
                  onRetry={() => refundsQuery.refetch()}
                />
              )}

              {!refundsQuery.isLoading &&
                !refundsQuery.isError &&
                allRefunds.length === 0 && (
                  <EmptyState
                    illustration={
                      <RotateCcw className="h-10 w-10 text-textSecondary" aria-hidden="true" />
                    }
                    title={t('refunds.empty_title')}
                    body={t('refunds.empty_body')}
                    ctaLabel={t('wallet.title')}
                    onCta={() => navigate('/me/wallet')}
                  />
                )}

              {!refundsQuery.isLoading &&
                !refundsQuery.isError &&
                allRefunds.length > 0 && (
                  <div className="space-y-3">
                    <Card className="divide-y divide-border overflow-hidden">
                      {visibleRefunds.map((item) => (
                        <Link
                          key={item.refund_id}
                          to={`/products/${item.product_id}`}
                          className="focus-ring flex items-start justify-between gap-3 p-4 transition-colors hover:bg-surfaceMuted/50"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="success">{t('wallet.tx_type.refund')}</Badge>
                              <span className="text-xs text-textSecondary tabular-nums">
                                {t('refunds.product_ref', { id: item.product_id })}
                              </span>
                            </div>
                            <p className="text-sm font-medium text-textPrimary">
                              {item.reason || t('refunds.reason_cancelled')}
                            </p>
                            <p className="text-xs text-textSecondary">
                              {t('refunds.payment_ref', { id: item.payment_id })} ·{' '}
                              {formatDate(item.created_at, locale, true)}
                            </p>
                          </div>
                          <span className="shrink-0 font-display text-base font-bold text-success tabular-nums">
                            +{formatCurrency(item.amount, locale)}
                          </span>
                        </Link>
                      ))}
                    </Card>

                    <LoadMoreFooter
                      hasMore={allRefunds.length > visibleRefunds.length}
                      shownCount={visibleRefunds.length}
                      totalCount={allRefunds.length}
                      onLoadMore={() => setRefundsVisible((c) => c + REFUNDS_BATCH)}
                    />
                  </div>
                )}
            </div>
          )}
        </PageContainer>
      </PullToRefresh>
    </AppShell>
  );
}
