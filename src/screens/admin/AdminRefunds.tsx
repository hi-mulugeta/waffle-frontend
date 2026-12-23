import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { NumberedPagination } from '@/components/ui/PaginationBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminRefunds } from '@/hooks/queries/wallet';
import { formatCurrency, formatDate } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

export function AdminRefunds() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const [searchParams, setSearchParams] = useSearchParams();

  const initialProductId = searchParams.get('product_id') ?? '';
  const initialUserId = searchParams.get('user_id') ?? '';

  const [productInput, setProductInput] = useState(initialProductId);
  const [userInput, setUserInput] = useState(initialUserId);
  const [page, setPage] = useState(1);

  const productId = Number(initialProductId) || undefined;
  const userId = Number(initialUserId) || undefined;

  const query = useAdminRefunds({
    product_id: productId,
    user_id: userId,
    page,
    page_size: 25,
  });

  const items = query.data?.items ?? [];
  const totalPages = Math.max(
    1,
    Math.ceil((query.data?.total ?? 0) / (query.data?.page_size ?? 25))
  );

  const applyFilters = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (productInput.trim()) next.product_id = productInput.trim();
    if (userInput.trim()) next.user_id = userInput.trim();
    setSearchParams(next);
    setPage(1);
  };

  const clearFilters = () => {
    setProductInput('');
    setUserInput('');
    setSearchParams({});
    setPage(1);
  };

  return (
    <AppShell title={t('admin.refunds.title')} backTo="/admin">
      <PageContainer className="mx-auto max-w-4xl">
        <Breadcrumbs
          items={
            productId
              ? [
                  { label: t('admin.breadcrumb.admin'), to: '/admin' },
                  { label: t('admin.breadcrumb.refunds'), to: '/admin/refunds' },
                  { label: t('admin.breadcrumb.product_id', { id: productId }) },
                ]
              : [
                  { label: t('admin.breadcrumb.admin'), to: '/admin' },
                  { label: t('admin.breadcrumb.refunds') },
                ]
          }
        />
        <Card className="p-4">
          <form
            onSubmit={applyFilters}
            className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end"
          >
            <Input
              type="number"
              min="1"
              label={t('admin.refunds.filter_product')}
              value={productInput}
              onChange={(e) => setProductInput(e.target.value)}
            />
            <Input
              type="number"
              min="1"
              label={t('admin.refunds.filter_user')}
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
            />
            <div className="flex gap-2">
              <Button type="submit" variant="primary" size="sm" fullWidth>
                {t('admin.refunds.apply_filters')}
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={clearFilters}>
                {t('admin.refunds.clear_filters')}
              </Button>
            </div>
          </form>
        </Card>

        {query.isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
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
              <RotateCcw className="h-10 w-10 text-textSecondary" aria-hidden="true" />
            }
            title={t('admin.refunds.empty')}
            body=""
          />
        )}

        {!query.isLoading && !query.isError && items.length > 0 && (
          <div className="space-y-4">
            <Card className="divide-y divide-border overflow-hidden">
              {items.map((item) => (
                <div
                  key={item.refund_id}
                  className="flex items-start justify-between gap-3 p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="success">
                        {t('admin.refunds.refund_id', { id: item.refund_id })}
                      </Badge>
                      <Link
                        to={`/admin/products/${item.product_id}`}
                        className="text-xs font-semibold text-accent hover:underline tabular-nums"
                      >
                        {t('admin.refunds.product_ref', { id: item.product_id })}
                      </Link>
                      <Link
                        to={`/admin/wallets/${item.user_id}`}
                        className="text-xs font-semibold text-textPrimary hover:underline tabular-nums"
                      >
                        {t('admin.refunds.user_ref', { id: item.user_id })}
                      </Link>
                    </div>
                    <p className="text-sm text-textPrimary">{item.reason}</p>
                    <p className="text-xs text-textSecondary tabular-nums">
                      {t('admin.refunds.payment_ref', { id: item.payment_id })} ·{' '}
                      {formatDate(item.created_at, locale, true)}
                    </p>
                  </div>

                  <span className="shrink-0 font-display text-base font-bold text-warning tabular-nums">
                    {formatCurrency(item.amount, locale)}
                  </span>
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
