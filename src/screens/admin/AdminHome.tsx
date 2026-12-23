import {
  BarChart3,
  FileSearch,
  LayoutDashboard,
  MessageSquareQuote,
  Plus,
  RotateCcw,
  Terminal,
  Trophy,
  Users,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { ProductCard } from '@/components/product/ProductCard';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { NumberedPagination } from '@/components/ui/PaginationBar';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { useProducts } from '@/hooks/queries/products';
import { useWalletLiability } from '@/hooks/queries/wallet';
import { formatCurrency } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { ProductStatus } from '@/types/api';

const STATUS_KEYS: ProductStatus[] = [
  'draft',
  'active',
  'closed',
  'cancelled',
  'drawn',
  'delivered',
];

const ADMIN_PRODUCTS_PAGE_SIZE = 12;

export function AdminHome() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const [page, setPage] = useState(1);
  const countsQuery = useProducts({ status: 'all', page_size: 100 });
  const query = useProducts({
    status: 'all',
    page,
    page_size: ADMIN_PRODUCTS_PAGE_SIZE,
  });
  const liabilityQuery = useWalletLiability();
  const allProducts = countsQuery.data?.items ?? [];
  const products = query.data?.items ?? [];
  const totalProducts = query.data?.total ?? products.length;
  const totalPages = Math.max(
    1,
    Math.ceil(totalProducts / (query.data?.page_size ?? ADMIN_PRODUCTS_PAGE_SIZE))
  );

  const counts = STATUS_KEYS.reduce<Record<ProductStatus, number>>(
    (acc, status) => {
      acc[status] = allProducts.filter((p) => p.status === status).length;
      return acc;
    },
    { draft: 0, active: 0, closed: 0, cancelled: 0, drawn: 0, delivered: 0 }
  );

  return (
    <AppShell title={t('admin.title')} backTo="/me">
      <PageContainer>
        <p className="text-sm text-textSecondary">{t('admin.dashboard_sub')}</p>

        {/* Quick stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {STATUS_KEYS.map((status) => (
            <Card key={status} className="p-4 text-center">
              <p className="text-xs text-textSecondary">
                {status === 'cancelled'
                  ? t('products.status.cancelled')
                  : t(`admin.stats.${status}`)}
              </p>
              <p className="mt-1 font-display text-2xl font-bold tabular-nums text-textPrimary">
                {counts[status]}
              </p>
            </Card>
          ))}
        </div>

        {/* Wallet Liability Card */}
        {liabilityQuery.data && (
          <Card className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-accent/25 bg-accentSubtle/30">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface text-accent shadow-xs">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-textSecondary">
                  {t('admin.liability.title')}
                </p>
                <p className="font-display text-2xl font-extrabold text-ink tabular-nums">
                  {formatCurrency(liabilityQuery.data.total_balance, locale)}
                </p>
                <p className="text-xs text-textSecondary tabular-nums">
                  {t('admin.liability.users_with_balance', {
                    count: liabilityQuery.data.user_count_with_balance,
                  })}
                </p>
              </div>
            </div>
            <Link
              to="/admin/wallets"
              className="focus-ring inline-flex min-h-tap items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-semibold text-accent hover:bg-surfaceMuted"
            >
              {t('admin.liability.manage')}
            </Link>
          </Card>
        )}

        {/* Quick actions */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Link
            to="/admin/products/new"
            className="focus-ring flex min-h-tap items-center justify-center gap-2 rounded-md bg-accent px-4 py-3 text-sm font-medium text-white shadow-xs hover:bg-accentHover"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('admin.products.create')}</span>
          </Link>
          <Link
            to="/admin/winners"
            className="focus-ring flex min-h-tap items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium text-textPrimary hover:bg-surfaceMuted"
          >
            <Trophy className="h-4 w-4 shrink-0 text-gold" aria-hidden="true" />
            <span>{t('admin.winners.title')}</span>
          </Link>
          <Link
            to="/admin/testimonials"
            className="focus-ring flex min-h-tap items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium text-textPrimary hover:bg-surfaceMuted"
          >
            <MessageSquareQuote
              className="h-4 w-4 shrink-0 text-accent"
              aria-hidden="true"
            />
            <span>{t('testimonials.admin.title')}</span>
          </Link>
        </div>

        {/* Operations & Analytics Nav */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { to: '/admin/dashboard', label: t('admin.nav_dashboard'), icon: LayoutDashboard },
            { to: '/admin/users', label: t('admin.nav_users'), icon: Users },
            { to: '/admin/wallets', label: t('admin.nav_wallets'), icon: Wallet },
            { to: '/admin/refunds', label: t('admin.nav_refunds'), icon: RotateCcw },
            { to: '/admin/audit-log', label: t('admin.nav_audit'), icon: FileSearch },
            { to: '/admin/analytics', label: t('admin.nav_analytics'), icon: BarChart3 },
            ...(import.meta.env.DEV
              ? [{ to: '/admin/dev-tools', label: t('admin.dev_tools.title'), icon: Terminal }]
              : []),
          ].map((nav) => {
            const Icon = nav.icon;
            return (
              <Link
                key={nav.to}
                to={nav.to}
                className="focus-ring flex min-h-tap flex-col items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-3 text-xs font-semibold text-textPrimary transition-colors hover:bg-surfaceMuted"
              >
                <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>{nav.label}</span>
              </Link>
            );
          })}
        </div>

        <Section title={t('admin.products.list')}>
          {query.isLoading && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <ProductCardSkeleton />
              <ProductCardSkeleton />
              <ProductCardSkeleton />
            </div>
          )}

          {query.isError && (
            <ErrorState
              message={(query.error as { message?: string })?.message}
              onRetry={() => query.refetch()}
            />
          )}

          {!query.isLoading && !query.isError && products.length === 0 && (
            <EmptyState
              title={t('products.empty')}
              body={t('products.empty_body')}
            />
          )}

          {!query.isLoading && !query.isError && products.length > 0 && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={idx}
                    to={`/admin/products/${product.id}`}
                  />
                ))}
              </div>
              <NumberedPagination
                page={page}
                totalPages={totalPages}
                totalItems={totalProducts}
                shownCount={products.length}
                onPageChange={setPage}
              />
            </div>
          )}
        </Section>
      </PageContainer>
    </AppShell>
  );
}
