import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDraw, useVerifyDraw } from '@/hooks/queries/draw';
import { formatDate } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

export function VerifyScreen() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const addToast = useUiStore((s) => s.addToast);

  const verifyQuery = useVerifyDraw(productId);
  const drawQuery = useDraw(productId);

  const [copied, setCopied] = useState(false);
  const [snapshotOpen, setSnapshotOpen] = useState(false);

  const handleCopySeed = async (seed: string) => {
    try {
      await navigator.clipboard.writeText(seed);
      setCopied(true);
      addToast(t('draw.verify.seed_copied'), 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  if (verifyQuery.isLoading) {
    return (
      <AppShell title={t('draw.verify.title')} backTo={`/products/${productId}`} showFooter>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </AppShell>
    );
  }

  if (verifyQuery.isError) {
    const status = (verifyQuery.error as { status?: number })?.status;
    return (
      <AppShell title={t('draw.verify.title')} backTo={`/products/${productId}`} showFooter>
        {status === 404 ? (
          <EmptyState
            title={t('draw.not_drawn_title')}
            body={t('draw.not_drawn_body')}
            ctaLabel={t('nav.home')}
            onCta={() => navigate('/')}
          />
        ) : (
          <ErrorState
            message={(verifyQuery.error as { message?: string })?.message}
            onRetry={() => verifyQuery.refetch()}
          />
        )}
      </AppShell>
    );
  }

  const verify = verifyQuery.data;
  if (!verify) return null;
  const draw = drawQuery.data;

  return (
    <AppShell title={t('draw.verify.title')} backTo={`/products/${productId}`} showFooter>
      <PageContainer>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Embossed Fairness Certificate */}
          <div className="lg:col-span-6">
            <Card
              className={
                verify.verified
                  ? 'rounded-2xl border-2 border-gold/60 bg-goldSubtle/30 p-6 sm:p-8 space-y-6 shadow-md'
                  : 'rounded-2xl border-2 border-warning/60 bg-warningSubtle p-6 sm:p-8 space-y-6 shadow-md'
              }
            >
              <div className="flex flex-col items-center text-center space-y-3">
                <div
                  className={
                    verify.verified
                      ? 'flex h-20 w-20 items-center justify-center rounded-full border-2 border-gold/60 bg-surface text-success shadow-sm'
                      : 'flex h-20 w-20 items-center justify-center rounded-full border-2 border-warning/60 bg-surface text-warning shadow-sm'
                  }
                >
                  {verify.verified ? (
                    <ShieldCheck className="h-10 w-10" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-10 w-10" aria-hidden="true" />
                  )}
                </div>
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-extrabold text-textPrimary">
                    {t('draw.verify.certificate_title')}
                  </h2>
                  <p className="text-sm text-textSecondary">
                    {verify.verified
                      ? t('draw.verify.matched')
                      : t('draw.verify.mismatched')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-border bg-surface p-4 text-center space-y-1 shadow-xs">
                  <p className="text-xs font-medium text-textSecondary">
                    {t('draw.verify.published_winner')}
                  </p>
                  <p className="flex items-center justify-center gap-1.5 text-xl font-extrabold text-textPrimary tabular-nums">
                    <span>#{verify.published_winner_user_id}</span>
                    {verify.verified && (
                      <CheckCircle2
                        className="h-5 w-5 text-success shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-surface p-4 text-center space-y-1 shadow-xs">
                  <p className="text-xs font-medium text-textSecondary">
                    {t('draw.verify.recomputed_winner')}
                  </p>
                  <p className="flex items-center justify-center gap-1.5 text-xl font-extrabold text-textPrimary tabular-nums">
                    <span>#{verify.recomputed_winner_user_id}</span>
                    {verify.verified && (
                      <CheckCircle2
                        className="h-5 w-5 text-success shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </p>
                </div>
              </div>

              {!verify.verified && verify.message && (
                <div
                  role="alert"
                  className="rounded-md border border-warning/40 bg-surface p-3 text-xs text-textPrimary"
                >
                  {verify.message}
                </div>
              )}

              <Button
                variant="secondary"
                fullWidth
                className="rounded-full"
                onClick={() => navigate(`/products/${productId}`)}
              >
                {t('payment.return.back_to_product')}
              </Button>
            </Card>
          </div>

          {/* Right: Seed, Algorithm, Explainer & Audit Snapshot */}
          <div className="space-y-6 lg:col-span-6">
            <Card className="rounded-2xl overflow-hidden divide-y divide-border text-sm">
              <div className="flex items-center justify-between gap-3 px-5 py-4">
                <span className="text-textSecondary font-medium">
                  {t('draw.verify.algorithm')}
                </span>
                <span className="rounded-md bg-surfaceMuted px-2.5 py-1 font-mono text-xs font-semibold text-textPrimary">
                  {verify.algorithm}
                </span>
              </div>
              {draw?.drawn_at && (
                <div className="flex items-center justify-between gap-3 px-5 py-4">
                  <span className="text-textSecondary font-medium">
                    {t('draw.verify.drawn_at')}
                  </span>
                  <span className="text-xs font-semibold text-textPrimary">
                    {formatDate(draw.drawn_at, locale, true)}
                  </span>
                </div>
              )}
              <div className="space-y-2.5 px-5 py-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-textSecondary font-medium">
                    {t('draw.verify.seed')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopySeed(verify.seed)}
                    className="focus-ring inline-flex items-center gap-1 rounded-full bg-accentSubtle px-3 py-1 text-xs font-semibold text-accent hover:bg-accent hover:text-white transition-colors"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copied ? t('common.copied') : t('common.copy')}</span>
                  </button>
                </div>
                <code className="block break-all rounded-lg bg-background p-3 font-mono text-xs text-textPrimary border border-border">
                  {verify.seed}
                </code>
              </div>
            </Card>

            <Section title={t('draw.verify.explainer_title')}>
              <Card className="p-5">
                <p className="text-sm text-textSecondary">
                  {t('draw.verify.explainer_body', {
                    algorithm: verify.algorithm,
                  })}
                </p>
              </Card>
            </Section>

            {draw?.audit_snapshot && (
              <Section title={t('draw.verify.snapshot')}>
                <Card className="overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={snapshotOpen}
                    onClick={() => setSnapshotOpen((o) => !o)}
                    className="focus-ring flex min-h-tap w-full items-center justify-between gap-2 px-5 py-3.5 text-sm font-semibold text-textPrimary hover:bg-surfaceMuted"
                  >
                    <span>
                      {snapshotOpen
                        ? t('draw.verify.hide_snapshot')
                        : t('draw.verify.show_snapshot')}
                    </span>
                    {snapshotOpen ? (
                      <ChevronUp className="h-4 w-4 text-textSecondary" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-textSecondary" aria-hidden="true" />
                    )}
                  </button>
                  <AnimatePresence initial={false}>
                    {snapshotOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden border-t border-border"
                      >
                        <pre className="max-h-80 overflow-auto bg-surfaceMuted p-4 font-mono text-xs text-textPrimary">
                          {JSON.stringify(draw.audit_snapshot, null, 2)}
                        </pre>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Card>
              </Section>
            )}
          </div>
        </div>
      </PageContainer>
    </AppShell>
  );
}
