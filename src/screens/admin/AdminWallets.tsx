import {
  Lock,
  Unlock,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { NumberedPagination } from '@/components/ui/PaginationBar';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useAdminWalletDetail,
  useAdminWallets,
  useCreditWallet,
  useDebitWallet,
  useFreezeWallet,
  useUnfreezeWallet,
} from '@/hooks/queries/wallet';
import { cn } from '@/lib/cn';
import {
  formatCurrency,
  formatDate,
  formatDisplayPhone,
  statusToBadgeVariant,
} from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { WalletStatus } from '@/types/api';

function AdminWalletDetailView({ userId }: { userId: number }) {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const addToast = useUiStore((s) => s.addToast);

  const detailQuery = useAdminWalletDetail(userId);
  const freezeWallet = useFreezeWallet(userId);
  const unfreezeWallet = useUnfreezeWallet(userId);
  const creditWallet = useCreditWallet(userId);
  const debitWallet = useDebitWallet(userId);

  const [freezeOpen, setFreezeOpen] = useState(false);
  const [freezeReason, setFreezeReason] = useState('');
  const [adjustMode, setAdjustMode] = useState<'credit' | 'debit' | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const wallet = detailQuery.data;

  const handleFreeze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!freezeReason.trim()) return;
    try {
      await freezeWallet.mutateAsync({ reason: freezeReason.trim() });
      addToast(t('admin.wallets.freeze_success'), 'success');
      setFreezeReason('');
      setFreezeOpen(false);
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleUnfreeze = async () => {
    try {
      await unfreezeWallet.mutateAsync();
      addToast(t('admin.wallets.unfreeze_success'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(adjustAmount);
    if (!adjustMode || !Number.isFinite(amountNum) || amountNum <= 0 || !adjustReason.trim()) {
      return;
    }
    try {
      const mutation = adjustMode === 'credit' ? creditWallet : debitWallet;
      const res = await mutation.mutateAsync({
        amount: amountNum,
        reason: adjustReason.trim(),
      });
      addToast(
        t(
          adjustMode === 'credit'
            ? 'admin.wallets.credit_success'
            : 'admin.wallets.debit_success',
          { balance: formatCurrency(res.new_balance, locale) }
        ),
        'success'
      );
      setAdjustMode(null);
      setAdjustAmount('');
      setAdjustReason('');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  return (
    <AppShell title={t('admin.wallets.title')} backTo="/admin/wallets">
      <PageContainer className="mx-auto max-w-3xl">
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.wallets'), to: '/admin/wallets' },
            {
              label:
                wallet?.name ||
                (wallet?.phone ? formatDisplayPhone(wallet.phone) : `#${userId}`),
            },
          ]}
        />

        {detailQuery.isLoading && <Skeleton className="h-44 w-full rounded-xl" />}
        {detailQuery.isError && (
          <ErrorState
            message={(detailQuery.error as { message?: string })?.message}
            onRetry={() => detailQuery.refetch()}
          />
        )}

        {wallet && (
          <>
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-bold text-textPrimary">
                      {wallet.name || `User #${wallet.user_id}`}
                    </h2>
                    <Badge variant={statusToBadgeVariant(wallet.status)}>
                      {wallet.status === 'frozen'
                        ? t('wallet.status_frozen')
                        : t('wallet.status_active')}
                    </Badge>
                  </div>
                  <p className="text-xs text-textSecondary tabular-nums">
                    #{wallet.user_id}
                    {wallet.phone ? ` · ${formatDisplayPhone(wallet.phone)}` : ''}
                  </p>
                </div>

                <p className="font-display text-3xl font-extrabold text-ink tabular-nums">
                  {formatCurrency(wallet.balance, locale)}
                </p>
              </div>

              {wallet.status === 'frozen' && (
                <div className="rounded-lg border border-error/25 bg-errorSubtle p-3 text-xs text-error space-y-0.5">
                  {wallet.frozen_reason && (
                    <p className="font-semibold">{wallet.frozen_reason}</p>
                  )}
                  {wallet.frozen_at && (
                    <p>
                      {t('admin.wallets.frozen_since', {
                        date: formatDate(wallet.frozen_at, locale, true),
                      })}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setAdjustMode('credit')}
                >
                  {t('admin.wallets.credit')}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setAdjustMode('debit')}
                >
                  {t('admin.wallets.debit')}
                </Button>
                {wallet.status === 'frozen' ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={unfreezeWallet.isPending}
                    onClick={handleUnfreeze}
                  >
                    <Unlock className="h-4 w-4" aria-hidden="true" />
                    <span>{t('admin.wallets.unfreeze')}</span>
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setFreezeOpen(true)}
                  >
                    <Lock className="h-4 w-4 text-error" aria-hidden="true" />
                    <span>{t('admin.wallets.freeze')}</span>
                  </Button>
                )}
              </div>
            </Card>

            <Section title={t('admin.wallets.transactions_title')}>
              {wallet.transactions.length === 0 ? (
                <EmptyState
                  illustration={
                    <Wallet className="h-9 w-9 text-textSecondary" aria-hidden="true" />
                  }
                  title={t('admin.wallets.no_transactions')}
                  body=""
                />
              ) : (
                <Card className="divide-y divide-border overflow-hidden">
                  {wallet.transactions.map((tx) => {
                    const amountNum = Number(tx.amount);
                    const isCredit = amountNum >= 0;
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
                          <p className="text-sm text-textPrimary break-words">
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
                            'shrink-0 font-display text-sm font-bold tabular-nums',
                            isCredit ? 'text-success' : 'text-textPrimary'
                          )}
                        >
                          {isCredit ? '+' : '-'}
                          {formatCurrency(Math.abs(amountNum), locale)}
                        </span>
                      </div>
                    );
                  })}
                </Card>
              )}
            </Section>
          </>
        )}
      </PageContainer>

      {/* Freeze Modal */}
      <Modal
        open={freezeOpen}
        onClose={() => setFreezeOpen(false)}
        title={t('admin.wallets.freeze')}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setFreezeOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="freeze-wallet-form"
              variant="primary"
              size="sm"
              loading={freezeWallet.isPending}
              disabled={!freezeReason.trim()}
            >
              {t('admin.wallets.freeze')}
            </Button>
          </>
        }
      >
        <form id="freeze-wallet-form" onSubmit={handleFreeze} className="space-y-3">
          <div className="space-y-1">
            <label
              htmlFor="freeze-reason"
              className="block text-sm font-medium text-textPrimary"
            >
              {t('admin.wallets.reason_label')}
            </label>
            <textarea
              id="freeze-reason"
              rows={3}
              required
              value={freezeReason}
              onChange={(e) => setFreezeReason(e.target.value)}
              placeholder={t('admin.wallets.reason_placeholder')}
              className="focus-ring w-full rounded-md border border-border bg-surface px-4 py-3 text-sm text-textPrimary"
            />
          </div>
        </form>
      </Modal>

      {/* Credit / Debit Modal */}
      <Modal
        open={Boolean(adjustMode)}
        onClose={() => setAdjustMode(null)}
        title={
          adjustMode === 'credit'
            ? t('admin.wallets.credit')
            : t('admin.wallets.debit')
        }
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setAdjustMode(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="adjust-wallet-form"
              variant="primary"
              size="sm"
              loading={creditWallet.isPending || debitWallet.isPending}
              disabled={!adjustAmount || Number(adjustAmount) <= 0 || !adjustReason.trim()}
            >
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <form id="adjust-wallet-form" onSubmit={handleAdjust} className="space-y-3">
          <Input
            type="number"
            step="0.01"
            min="0.01"
            required
            label={t('admin.wallets.amount_label')}
            value={adjustAmount}
            onChange={(e) => setAdjustAmount(e.target.value)}
          />
          <div className="space-y-1">
            <label
              htmlFor="adjust-reason"
              className="block text-sm font-medium text-textPrimary"
            >
              {t('admin.wallets.reason_label')}
            </label>
            <textarea
              id="adjust-reason"
              rows={3}
              required
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder={t('admin.wallets.reason_placeholder')}
              className="focus-ring w-full rounded-md border border-border bg-surface px-4 py-3 text-sm text-textPrimary"
            />
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}

export function AdminWallets() {
  const { userId } = useParams();
  const parsedUserId = userId ? Number(userId) : null;
  if (parsedUserId && Number.isFinite(parsedUserId)) {
    return <AdminWalletDetailView userId={parsedUserId} />;
  }
  return <AdminWalletsListView />;
}

function AdminWalletsListView() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const [statusFilter, setStatusFilter] = useState<WalletStatus | ''>('');
  const [page, setPage] = useState(1);

  const listQuery = useAdminWallets({
    status: statusFilter,
    page,
    page_size: 20,
  });

  const items = listQuery.data?.items ?? [];
  const totalPages = Math.max(
    1,
    Math.ceil((listQuery.data?.total ?? 0) / (listQuery.data?.page_size ?? 20))
  );

  return (
    <AppShell title={t('admin.wallets.title')} backTo="/admin">
      <PageContainer className="mx-auto max-w-4xl">
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.wallets') },
          ]}
        />
        <div className="flex flex-wrap gap-2">
          {([
            { value: '', label: t('admin.wallets.filter_all') },
            { value: 'active', label: t('admin.wallets.filter_active') },
            { value: 'frozen', label: t('admin.wallets.filter_frozen') },
          ] as const).map((opt) => (
            <button
              key={opt.value || 'all'}
              type="button"
              onClick={() => {
                setStatusFilter(opt.value);
                setPage(1);
              }}
              className={cn(
                'focus-ring rounded-full px-4 py-1.5 text-xs font-semibold transition-colors',
                statusFilter === opt.value
                  ? 'bg-accent text-white'
                  : 'border border-border bg-surface text-textSecondary hover:bg-surfaceMuted'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {listQuery.isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        )}

        {listQuery.isError && (
          <ErrorState
            message={(listQuery.error as { message?: string })?.message}
            onRetry={() => listQuery.refetch()}
          />
        )}

        {!listQuery.isLoading && !listQuery.isError && items.length === 0 && (
          <EmptyState
            illustration={
              <Wallet className="h-10 w-10 text-textSecondary" aria-hidden="true" />
            }
            title={t('admin.wallets.empty')}
            body=""
          />
        )}

        {!listQuery.isLoading && !listQuery.isError && items.length > 0 && (
          <div className="space-y-4">
            <Card className="divide-y divide-border overflow-hidden">
              {items.map((w) => (
                <Link
                  key={w.user_id}
                  to={`/admin/wallets/${w.user_id}`}
                  className="focus-ring flex items-center justify-between gap-3 p-4 transition-colors hover:bg-surfaceMuted/50"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-bold text-textPrimary">
                        {w.name || `User #${w.user_id}`}
                      </span>
                      <Badge variant={statusToBadgeVariant(w.status)}>
                        {w.status === 'frozen'
                          ? t('wallet.status_frozen')
                          : t('wallet.status_active')}
                      </Badge>
                    </div>
                    <p className="text-xs text-textSecondary tabular-nums">
                      #{w.user_id}
                      {w.phone ? ` · ${formatDisplayPhone(w.phone)}` : ''}
                    </p>
                  </div>

                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-display text-base font-bold text-ink tabular-nums">
                      {formatCurrency(w.balance, locale)}
                    </p>
                    <p className="text-xs font-semibold text-accent">
                      {t('admin.wallets.view_detail')} →
                    </p>
                  </div>
                </Link>
              ))}
            </Card>

            <NumberedPagination
              page={page}
              totalPages={totalPages}
              totalItems={listQuery.data?.total ?? items.length}
              shownCount={items.length}
              onPageChange={setPage}
            />
          </div>
        )}
      </PageContainer>
    </AppShell>
  );
}
