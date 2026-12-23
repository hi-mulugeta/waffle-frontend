import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import { NumberedPagination } from '@/components/ui/PaginationBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDelivery, useUpsertDelivery } from '@/hooks/queries/delivery';
import { useDraw } from '@/hooks/queries/draw';
import { useProducts } from '@/hooks/queries/products';
import { useNotifyWinner, useRedraw } from '@/hooks/queries/wins';
import { cn } from '@/lib/cn';
import { statusToBadgeVariant } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { DeliveryStatus, ProductListItem } from '@/types/api';

const PAGE_SIZE = 10;

function WinnerRowCard({ product }: { product: ProductListItem }) {
  const { t } = useTranslation();
  const addToast = useUiStore((s) => s.addToast);
  const drawQuery = useDraw(product.id);
  const deliveryQuery = useDelivery(product.id);
  const notifyWinner = useNotifyWinner();
  const redraw = useRedraw();
  const upsertDelivery = useUpsertDelivery(product.id);
  const [confirmRedraw, setConfirmRedraw] = useState(false);

  const isNotified = Boolean(drawQuery.data?.notified_at);
  const isClaimed = Boolean(drawQuery.data?.claimed_at);

  const handleNotify = async (force: boolean) => {
    try {
      const res = await notifyWinner.mutateAsync({ productId: product.id, force });
      const provider = res.sms_provider ?? '';
      if (provider === 'mock') {
        addToast(t('admin.winners.force_mock'), 'info');
      } else if (res.resent && res.sms_sent) {
        addToast(t('admin.winners.resend_success', { provider: provider || 'SMS' }), 'success');
      } else if (res.resent && !res.sms_sent) {
        addToast(t('admin.winners.resend_not_confirmed'), 'warning');
      } else if (!res.resent && res.already_notified) {
        addToast(t('admin.winners.resend_already'), 'info');
      } else if (res.sms_sent) {
        addToast(t('admin.winners.notify_success'), 'success');
      } else {
        addToast(t('admin.winners.notify_failed'), 'warning');
      }
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('errors.generic');
      addToast(msg, 'error');
      void drawQuery.refetch();
    }
  };

  const handleRedraw = async () => {
    setConfirmRedraw(false);
    try {
      await redraw.mutateAsync(product.id);
      addToast(t('admin.winners.redraw_success'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleDeliveryStatus = async (status: DeliveryStatus) => {
    try {
      await upsertDelivery.mutateAsync({ status });
      addToast(t('admin.delivery.updated'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const deliveryStatus = deliveryQuery.data?.status ?? 'pending';

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <Link
            to={`/admin/products/${product.id}`}
            className="focus-ring text-base font-semibold text-textPrimary hover:text-accent truncate block"
          >
            {product.title}
          </Link>
          <p className="text-xs text-textSecondary tabular-nums">
            {drawQuery.data
              ? t('draw.winner_user', { id: drawQuery.data.winner_user_id })
              : '—'}
          </p>
        </div>

        <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
          {isClaimed && (
            <Badge variant="success">{t('admin.winners.claimed_badge')}</Badge>
          )}
          {isNotified && !isClaimed && (
            <Badge variant="success">{t('admin.winners.notified_badge')}</Badge>
          )}
          <Badge variant={statusToBadgeVariant(product.status)}>
            {t(`products.status.${product.status}`)}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <span
          title={isClaimed ? t('admin.winners.resend_claimed') : undefined}
          className="block"
        >
          <Button
            variant="primary"
            size="sm"
            fullWidth
            disabled={isClaimed}
            loading={notifyWinner.isPending}
            onClick={() => handleNotify(isNotified)}
          >
            {isNotified ? t('admin.winners.resend') : t('admin.winners.notify')}
          </Button>
        </span>
        <Button
          variant="secondary"
          size="sm"
          loading={redraw.isPending}
          onClick={() => setConfirmRedraw(true)}
        >
          {t('admin.winners.redraw')}
        </Button>
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
        <span className="text-xs text-textSecondary">{t('delivery.title')}</span>
        <select
          aria-label={t('delivery.title')}
          value={deliveryStatus}
          disabled={upsertDelivery.isPending}
          onChange={(e) =>
            handleDeliveryStatus(e.target.value as DeliveryStatus)
          }
          className="focus-ring min-h-tap rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-textPrimary"
        >
          <option value="pending">{t('delivery.status.pending')}</option>
          <option value="scheduled">{t('delivery.status.scheduled')}</option>
          <option value="delivered">{t('delivery.status.delivered')}</option>
          <option value="failed">{t('delivery.status.failed')}</option>
        </select>
      </div>

      <Modal
        open={confirmRedraw}
        onClose={() => setConfirmRedraw(false)}
        title={t('admin.winners.redraw_confirm_title')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmRedraw(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleRedraw}>
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-textSecondary">
          {t('admin.winners.redraw_confirm_body')}
        </p>
      </Modal>
    </Card>
  );
}

export function AdminWinners() {
  const { t } = useTranslation();
  const [statusFilter, setStatusFilter] = useState<'drawn' | 'delivered'>('drawn');
  const [page, setPage] = useState(1);

  const query = useProducts({
    status: statusFilter,
    page,
    page_size: PAGE_SIZE,
  });

  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / (query.data?.page_size ?? PAGE_SIZE)));

  return (
    <AppShell title={t('admin.winners.title')} backTo="/admin">
      <PageContainer className="mx-auto max-w-3xl">
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.winners') },
          ]}
        />

        <div className="flex gap-2">
          {(['drawn', 'delivered'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={cn(
                'focus-ring rounded-full px-4 py-1.5 text-xs font-semibold transition-colors',
                statusFilter === st
                  ? 'bg-accent text-white'
                  : 'border border-border bg-surface text-textSecondary hover:bg-surfaceMuted'
              )}
            >
              {t(`products.status.${st}`)}
            </button>
          ))}
        </div>

        {query.isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-36 w-full rounded-lg" />
            <Skeleton className="h-36 w-full rounded-lg" />
          </div>
        )}

        {query.isError && (
          <ErrorState onRetry={() => query.refetch()} />
        )}

        {!query.isLoading && !query.isError && items.length === 0 && (
          <EmptyState
            title={t('admin.winners.empty')}
            body={t('admin.winners.empty_body')}
          />
        )}

        {!query.isLoading && !query.isError && items.length > 0 && (
          <div className="space-y-4">
            <div className="space-y-3">
              {items.map((product) => (
                <WinnerRowCard key={product.id} product={product} />
              ))}
            </div>
            <NumberedPagination
              page={page}
              totalPages={totalPages}
              totalItems={total}
              shownCount={items.length}
              onPageChange={setPage}
            />
          </div>
        )}
      </PageContainer>
    </AppShell>
  );
}
