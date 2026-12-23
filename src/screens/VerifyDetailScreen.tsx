import {
  ChevronDown,
  ChevronUp,
  Copy,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useVerifyAlgorithm, useVerifyPublic } from '@/hooks/queries/public';
import { formatDate } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { DrawRule } from '@/types/api';

export function VerifyDetailScreen() {
  const { productId: rawId } = useParams();
  const productId = Number(rawId);
  const { t } = useTranslation();
  const navigate = useNavigate();
  const locale = useUiStore((s) => s.locale);
  const addToast = useUiStore((s) => s.addToast);

  const [snapshotOpen, setSnapshotOpen] = useState(false);

  const verifyQuery = useVerifyPublic(productId);
  const data = verifyQuery.data;
  const rawRule = data?.audit_snapshot?.rule;
  const validRule: DrawRule | null =
    rawRule === 'random' || rawRule === 'weighted' || rawRule === 'skill'
      ? rawRule
      : data?.algorithm?.toLowerCase().includes('weighted')
        ? 'weighted'
        : data?.algorithm?.toLowerCase().includes('skill')
          ? 'skill'
          : data
            ? 'random'
            : null;
  const algorithmQuery = useVerifyAlgorithm(validRule);

  const handleCopySeed = async () => {
    if (!data?.seed) return;
    try {
      await navigator.clipboard.writeText(data.seed);
      addToast(t('verify.seed_copied'), 'success');
    } catch {
      addToast(t('errors.generic'), 'error');
    }
  };

  return (
    <AppShell title={t('verify.title')} backTo="/verify" showFooter>
      <PageContainer className="mx-auto max-w-3xl">
        {verifyQuery.isLoading && (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        )}

        {verifyQuery.isError &&
          ((verifyQuery.error as { status?: number })?.status === 404 ? (
            <EmptyState
              illustration={
                <ShieldAlert className="h-10 w-10 text-warning" aria-hidden="true" />
              }
              title={t('verify.not_found_title')}
              body={t('verify.not_found_body', { id: productId })}
              ctaLabel={t('verify.browse_recent')}
              onCta={() => navigate('/verify')}
            />
          ) : (
            <ErrorState
              message={(verifyQuery.error as { message?: string })?.message}
              onRetry={() => verifyQuery.refetch()}
            />
          ))}

        {data && (
          <>
            {/* Main Verification Certificate Card */}
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <Badge variant={data.verified ? 'success' : 'error'}>
                    {data.verified ? (
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {data.verified
                        ? t('verify.verified_badge')
                        : t('verify.mismatch_badge')}
                    </span>
                  </Badge>
                  <h2 className="font-display text-2xl font-extrabold text-textPrimary">
                    {data.product_title}
                  </h2>
                  <p className="text-xs text-textSecondary tabular-nums">
                    #{data.product_id} · Draw #{data.draw_id}
                  </p>
                </div>

                <Link
                  to={`/products/${data.product_id}`}
                  className="focus-ring inline-flex min-h-tap items-center rounded-full border border-border bg-surface px-4 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted"
                >
                  {t('verify.view_product')}
                </Link>
              </div>

              {/* Anonymized Winner + Metadata (NO PII) */}
              <div className="grid grid-cols-1 gap-4 rounded-xl bg-surfaceMuted/60 p-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-goldSubtle text-gold">
                    <Trophy className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-textSecondary">
                      {t('verify.winner_label')}
                    </p>
                    <p className="font-semibold text-textPrimary">
                      {data.winner_display_name}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface text-accent">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-xs text-textSecondary">
                      {t('verify.city_label')}
                    </p>
                    <p className="font-semibold text-textPrimary">
                      {data.winner_city || '—'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-textSecondary">
                    {t('verify.drawn_at_label')}
                  </p>
                  <p className="text-sm font-semibold text-textPrimary">
                    {formatDate(data.drawn_at, locale, true)}
                  </p>
                </div>

                <div>
                  <p className="text-xs text-textSecondary">
                    {t('verify.algorithm_label')}
                  </p>
                  <p className="text-sm font-mono font-semibold text-textPrimary">
                    {data.algorithm}
                  </p>
                </div>
              </div>

              {/* Public Seed */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold uppercase tracking-wide text-textSecondary">
                  {t('verify.seed_label')}
                </p>
                <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2.5">
                  <code className="min-w-0 flex-1 break-all text-xs font-mono text-textPrimary">
                    {data.seed}
                  </code>
                  <Button variant="ghost" size="sm" onClick={handleCopySeed}>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="sr-only">{t('verify.copy_seed')}</span>
                  </Button>
                </div>
              </div>
            </Card>

            {/* Algorithm Explainer */}
            {algorithmQuery.data && (
              <Section title={t('verify.how_it_works_title')}>
                <Card className="p-5 space-y-2">
                  <Badge variant="accent">
                    {t(`products.rule.${algorithmQuery.data.rule}`, {
                      defaultValue: algorithmQuery.data.rule,
                    })}
                  </Badge>
                  <p className="text-sm leading-relaxed text-textSecondary">
                    {algorithmQuery.data.explanation}
                  </p>
                </Card>
              </Section>
            )}

            {/* Collapsible Audit Snapshot */}
            <Section title={t('verify.audit_snapshot_title')}>
              <Card className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => setSnapshotOpen((o) => !o)}
                  className="focus-ring flex w-full items-center justify-between px-5 py-4 text-sm font-semibold text-textPrimary hover:bg-surfaceMuted/50"
                >
                  <span>
                    {snapshotOpen
                      ? t('verify.hide_snapshot')
                      : t('verify.show_snapshot')}
                  </span>
                  {snapshotOpen ? (
                    <ChevronUp className="h-4 w-4 text-textSecondary" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-textSecondary" aria-hidden="true" />
                  )}
                </button>
                {snapshotOpen && (
                  <pre className="max-h-96 overflow-auto border-t border-border bg-background p-4 text-xs font-mono text-textPrimary">
                    {JSON.stringify(data.audit_snapshot, null, 2)}
                  </pre>
                )}
              </Card>
            </Section>
          </>
        )}
      </PageContainer>
    </AppShell>
  );
}
