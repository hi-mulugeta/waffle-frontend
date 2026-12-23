import {
  AlertTriangle,
  Info,
  Wallet as WalletIcon,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadMoreFooter } from '@/components/ui/PaginationBar';
import { PullToRefresh } from '@/components/ui/PullToRefresh';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useInfiniteWalletTransactions,
  useWallet,
} from '@/hooks/queries/wallet';
import { cn } from '@/lib/cn';
import {
  formatCurrency,
  formatDate,
  statusToBadgeVariant,
} from '@/lib/format';
import { useUiStore } from '@/stores/ui';

const TX_PAGE_SIZE = 20;

export function WalletScreen() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const [showAll, setShowAll] = useState(false);

  const walletQuery = useWallet();
  const allTxQuery = useInfiniteWalletTransactions(TX_PAGE_SIZE, showAll);

  const wallet = walletQuery.data;
  const transactions = showAll
    ? (allTxQuery.data?.pages.flatMap((p) => p.items) ?? [])
    : (wallet?.transactions ?? []);
  const totalTx =
    allTxQuery.data?.pages[0]?.total ?? wallet?.transactions.length ?? 0;

  const isLoadingList = showAll ? allTxQuery.isLoading : walletQuery.isLoading;
  const isErrorList = showAll ? allTxQuery.isError : walletQuery.isError;

  return (
    <AppShell title={t('wallet.title')} backTo="/me">
      <PullToRefresh
        onRefresh={async () => {
          await Promise.all([
            walletQuery.refetch(),
            ...(showAll ? [allTxQuery.refetch()] : []),
          ]);
        }}
      >
        <PageContainer className="mx-auto max-w-2xl">
          {walletQuery.isLoading && (
            <div className="space-y-4">
              <Skeleton className="h-36 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          )}

          {walletQuery.isError && (
            <ErrorState
              message={(walletQuery.error as { message?: string })?.message}
              onRetry={() => walletQuery.refetch()}
            />
          )}

          {wallet && (
            <>
              {/* Balance Card */}
              <Card className="p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-textSecondary">
                      {t('wallet.balance_label')}
                    </p>
                    <p className="font-display text-3xl sm:text-4xl font-extrabold text-ink tabular-nums">
                      {formatCurrency(wallet.balance, locale)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accentSubtle text-accent">
                      <WalletIcon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Badge
                      variant={
                        wallet.status === 'frozen' ? 'error' : 'success'
                      }
                    >
                      {wallet.status === 'frozen'
                        ? t('wallet.status_frozen')
                        : t('wallet.status_active')}
                    </Badge>
                  </div>
                </div>

                {/* Frozen Notice */}
                {wallet.status === 'frozen' && (
                  <div className="flex items-start gap-2.5 rounded-xl border border-error/25 bg-errorSubtle p-3.5 text-sm text-error">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>
                      {wallet.frozen_reason
                        ? t('wallet.frozen_notice_reason', {
                            reason: wallet.frozen_reason,
                          })
                        : t('wallet.frozen_notice')}
                    </p>
                  </div>
                )}

                {/* Non-withdrawable v1 info note — NO withdraw button */}
                <div className="flex items-start gap-2.5 rounded-xl bg-surfaceMuted/70 p-3.5 text-xs text-textSecondary">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-textSecondary" aria-hidden="true" />
                  <p>{t('wallet.no_withdraw_note')}</p>
                </div>
              </Card>

              {/* Transactions */}
              <Section
                title={t('wallet.recent_transactions')}
                action={
                  wallet.transactions.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowAll((v) => !v)}
                    >
                      {showAll ? t('wallet.show_less') : t('wallet.view_all')}
                    </Button>
                  ) : undefined
                }
              >
                {isLoadingList && (
                  <div className="space-y-2.5">
                    <Skeleton className="h-20 w-full rounded-lg" />
                    <Skeleton className="h-20 w-full rounded-lg" />
                  </div>
                )}

                {isErrorList && (
                  <ErrorState
                    message={
                      ((showAll ? allTxQuery.error : walletQuery.error) as {
                        message?: string;
                      })?.message
                    }
                    onRetry={() =>
                      showAll ? allTxQuery.refetch() : walletQuery.refetch()
                    }
                  />
                )}

                {!isLoadingList && !isErrorList && transactions.length === 0 && (
                  <EmptyState
                    illustration={
                      <WalletIcon className="h-10 w-10 text-textSecondary" aria-hidden="true" />
                    }
                    title={t('wallet.empty_title')}
                    body={t('wallet.empty_body')}
                  />
                )}

                {!isLoadingList && !isErrorList && transactions.length > 0 && (
                  <div className="space-y-3">
                    <Card className="divide-y divide-border overflow-hidden">
                      {transactions.map((tx) => {
                        const amountNum = Number(tx.amount);
                        const isCredit = amountNum >= 0;
                        const signedText = `${isCredit ? '+' : '-'}${formatCurrency(
                          Math.abs(amountNum),
                          locale
                        )}`;
                        return (
                          <div
                            key={tx.id}
                            className="flex items-start justify-between gap-3 p-4"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <Badge variant={statusToBadgeVariant(tx.type)}>
                                  {t(`wallet.tx_type.${tx.type}`, {
                                    defaultValue: tx.type,
                                  })}
                                </Badge>
                                <span className="text-xs text-textSecondary">
                                  {formatDate(tx.created_at, locale, true)}
                                </span>
                              </div>
                              <p className="text-sm font-medium text-textPrimary break-words">
                                {tx.reason ||
                                  t(`wallet.fallback_reason.${tx.type}`, {
                                    defaultValue: tx.type,
                                  })}
                              </p>
                              <p className="text-xs text-textSecondary tabular-nums">
                                {t('wallet.balance_after', {
                                  balance: formatCurrency(tx.balance_after, locale),
                                })}
                              </p>
                            </div>
                            <span
                              className={cn(
                                'shrink-0 font-display text-base font-bold tabular-nums',
                                isCredit ? 'text-success' : 'text-textPrimary'
                              )}
                            >
                              {signedText}
                            </span>
                          </div>
                        );
                      })}
                    </Card>

                    {showAll && (
                      <LoadMoreFooter
                        hasMore={Boolean(allTxQuery.hasNextPage)}
                        loading={allTxQuery.isFetchingNextPage}
                        error={allTxQuery.isFetchNextPageError}
                        shownCount={transactions.length}
                        totalCount={totalTx}
                        onLoadMore={() => void allTxQuery.fetchNextPage()}
                        onRetry={() => void allTxQuery.fetchNextPage()}
                      />
                    )}
                  </div>
                )}
              </Section>
            </>
          )}
        </PageContainer>
      </PullToRefresh>
    </AppShell>
  );
}
