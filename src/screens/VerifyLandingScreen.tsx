import { Search, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useVerifyRecent } from '@/hooks/queries/public';
import { formatDate } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

export function VerifyLandingScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const locale = useUiStore((s) => s.locale);
  const [productIdInput, setProductIdInput] = useState('');

  const recentQuery = useVerifyRecent(20);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = Number(productIdInput.trim());
    if (!Number.isFinite(cleaned) || cleaned <= 0) return;
    navigate(`/verify/${cleaned}`);
  };

  return (
    <AppShell title={t('verify.title')} backTo="/" showFooter>
      <PageContainer className="mx-auto max-w-3xl">
        {/* Hero + Lookup */}
        <Card className="p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-successSubtle text-success">
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h2 className="font-display text-2xl font-extrabold text-textPrimary">
                {t('verify.title')}
              </h2>
              <p className="text-sm text-textSecondary">
                {t('verify.subtitle')}
              </p>
            </div>
          </div>

          <form onSubmit={handleLookup} className="space-y-2">
            <label
              htmlFor="verify-product-id"
              className="block text-sm font-medium text-textPrimary"
            >
              {t('verify.search_label')}
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-textSecondary"
                  aria-hidden="true"
                />
                <input
                  id="verify-product-id"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={productIdInput}
                  onChange={(e) => setProductIdInput(e.target.value)}
                  placeholder={t('verify.search_placeholder')}
                  className="focus-ring min-h-tap w-full rounded-md border border-border bg-surface pl-10 pr-4 text-sm text-textPrimary placeholder:text-textSecondary/70"
                />
              </div>
              <Button type="submit" variant="primary" disabled={!productIdInput.trim()}>
                {t('verify.search_button')}
              </Button>
            </div>
          </form>
        </Card>

        {/* Recently verified draws */}
        <Section title={t('verify.recent_title')}>
          {recentQuery.isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          )}

          {recentQuery.isError && (
            <ErrorState
              message={(recentQuery.error as { message?: string })?.message}
              onRetry={() => recentQuery.refetch()}
            />
          )}

          {!recentQuery.isLoading &&
            !recentQuery.isError &&
            (recentQuery.data?.draws.length ?? 0) === 0 && (
              <EmptyState
                illustration={
                  <ShieldCheck className="h-10 w-10 text-textSecondary" aria-hidden="true" />
                }
                title={t('verify.recent_empty')}
                body={t('verify.subtitle')}
              />
            )}

          {!recentQuery.isLoading &&
            !recentQuery.isError &&
            (recentQuery.data?.draws.length ?? 0) > 0 && (
              <div className="space-y-2.5">
                {recentQuery.data!.draws.map((item) => (
                  <Link
                    key={item.product_id}
                    to={`/verify/${item.product_id}`}
                    className="focus-ring block rounded-lg"
                  >
                    <Card className="p-4 flex items-center justify-between gap-3 transition-shadow hover:shadow-md">
                      <div className="min-w-0 space-y-1">
                        <h3 className="truncate text-base font-bold text-textPrimary">
                          {item.product_title}
                        </h3>
                        <p className="text-xs text-textSecondary tabular-nums">
                          #{item.product_id} · {formatDate(item.drawn_at, locale, true)}
                        </p>
                      </div>
                      <Badge variant={item.verified ? 'success' : 'error'}>
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('draw.verified')}</span>
                      </Badge>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
        </Section>
      </PageContainer>
    </AppShell>
  );
}
