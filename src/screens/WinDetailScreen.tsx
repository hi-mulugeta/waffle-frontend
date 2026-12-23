import { AlertTriangle, CheckCircle2, Circle, Truck, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Countdown } from '@/components/ui/Countdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { VerifiedBadge } from '@/components/verify/VerifiedBadge';
import { ClaimButton } from '@/components/win/ClaimButton';
import { useDelivery } from '@/hooks/queries/delivery';
import { useDraw } from '@/hooks/queries/draw';
import { useMyWins } from '@/hooks/queries/wins';
import { useCountdown } from '@/hooks/useCountdown';
import { formatDate, statusToBadgeVariant } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

const TIMELINE_STEPS = ['pending', 'scheduled', 'delivered'] as const;

export function WinDetailScreen() {
  const { productId: rawId } = useParams();
  const productId = Number(rawId);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);

  const winsQuery = useMyWins();
  const win = winsQuery.data?.find((w) => w.product_id === productId);
  const deliveryQuery = useDelivery(productId, Boolean(win));
  const drawQuery = useDraw(productId, Boolean(win));
  const { isUnderTwoDays } = useCountdown(win?.claim_deadline);

  if (winsQuery.isLoading) {
    return (
      <AppShell title={t('wins.detail_title')} backTo="/me/entries?tab=wins">
        <PageContainer className="mx-auto max-w-2xl">
          <Skeleton className="h-44 w-full rounded-lg" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </PageContainer>
      </AppShell>
    );
  }

  if (winsQuery.isError) {
    return (
      <AppShell title={t('wins.detail_title')} backTo="/me/entries?tab=wins">
        <ErrorState
          message={(winsQuery.error as { message?: string })?.message}
          onRetry={() => winsQuery.refetch()}
        />
      </AppShell>
    );
  }

  if (!win) {
    return (
      <AppShell title={t('wins.detail_title')} backTo="/me/entries?tab=wins">
        <EmptyState
          title={t('wins.empty_wins_title')}
          body={t('wins.empty_wins_body')}
          ctaLabel={t('nav.home')}
          onCta={() => navigate('/')}
        />
      </AppShell>
    );
  }

  const delivery = deliveryQuery.data;
  const activeStepIndex = delivery
    ? TIMELINE_STEPS.indexOf(
        delivery.status === 'failed' ? 'pending' : delivery.status
      )
    : -1;

  const hasRedraw =
    Array.isArray(drawQuery.data?.audit_snapshot?.redraw_history) &&
    drawQuery.data.audit_snapshot.redraw_history.length > 0;

  return (
    <AppShell title={t('wins.detail_title')} backTo="/me/entries?tab=wins">
      <PageContainer className="mx-auto max-w-2xl">
        <Card className="border-gold/50 p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-goldSubtle border border-gold/40 text-gold">
                <Trophy className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-textPrimary">
                  {win.product_title}
                </h2>
                <p className="text-xs text-textSecondary tabular-nums">
                  {t('draw.winner_spot', { id: win.winning_spot_id })} ·{' '}
                  {formatDate(win.drawn_at, locale)}
                </p>
              </div>
            </div>
            <Badge variant={statusToBadgeVariant(win.claim_status)}>
              {t(`wins.claim_status.${win.claim_status}`)}
            </Badge>
          </div>

          {hasRedraw && (
            <div className="rounded-md bg-surfaceMuted p-3 text-xs text-textSecondary">
              {t('wins.redraw_notice')}
            </div>
          )}

          {win.claim_status === 'unclaimed' && isUnderTwoDays && (
            <div className="flex items-center gap-2 rounded-md bg-warning/10 p-3 text-xs font-medium text-warning">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t('wins.expiry_warning')}</span>
            </div>
          )}

          {win.claim_status === 'unclaimed' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-textSecondary">
                  {t('wins.claim_deadline')}
                </span>
                <Countdown target={win.claim_deadline} />
              </div>
              <ClaimButton productId={win.product_id} size="lg" pulse />
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <VerifiedBadge productId={win.product_id} />
            <Link
              to={`/products/${win.product_id}/verify`}
              className="focus-ring text-xs font-semibold text-accent hover:underline"
            >
              {t('draw.verify_cta')}
            </Link>
          </div>
        </Card>

        {/* Delivery Timeline */}
        <Section title={t('delivery.title')}>
          <Card className="p-5 space-y-4">
            {deliveryQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-6 w-2/3" />
                <Skeleton className="h-6 w-1/2" />
              </div>
            ) : !delivery ? (
              <div className="flex items-center gap-3 text-sm text-textSecondary">
                <Truck className="h-5 w-5 shrink-0 text-textSecondary" aria-hidden="true" />
                <p>{t('delivery.not_scheduled_yet')}</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-textPrimary">
                    {t('delivery.title')}
                  </span>
                  <Badge variant={statusToBadgeVariant(delivery.status)}>
                    {t(`delivery.status.${delivery.status}`)}
                  </Badge>
                </div>

                <ol className="space-y-3 pt-1">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const completed = idx <= activeStepIndex;
                    return (
                      <li key={step} className="flex items-center gap-3">
                        {completed ? (
                          <CheckCircle2
                            className="h-5 w-5 shrink-0 text-success"
                            aria-hidden="true"
                          />
                        ) : (
                          <Circle
                            className="h-5 w-5 shrink-0 text-border"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={
                            completed
                              ? 'text-sm font-medium text-textPrimary'
                              : 'text-sm text-textSecondary'
                          }
                        >
                          {t(`delivery.timeline.${step}`)}
                        </span>
                      </li>
                    );
                  })}
                </ol>

                <dl className="divide-y divide-border rounded-md border border-border bg-background text-sm">
                  {delivery.city && (
                    <div className="flex justify-between gap-2 px-3 py-2">
                      <dt className="text-textSecondary">{t('delivery.city')}</dt>
                      <dd className="font-medium text-textPrimary">
                        {delivery.city}
                      </dd>
                    </div>
                  )}
                  {delivery.address && (
                    <div className="flex justify-between gap-2 px-3 py-2">
                      <dt className="text-textSecondary">
                        {t('delivery.address')}
                      </dt>
                      <dd className="font-medium text-textPrimary text-right">
                        {delivery.address}
                      </dd>
                    </div>
                  )}
                  {delivery.phone && (
                    <div className="flex justify-between gap-2 px-3 py-2">
                      <dt className="text-textSecondary">{t('delivery.phone')}</dt>
                      <dd className="font-medium text-textPrimary tabular-nums">
                        {delivery.phone}
                      </dd>
                    </div>
                  )}
                  {delivery.notes && (
                    <div className="space-y-1 px-3 py-2">
                      <dt className="text-textSecondary">{t('delivery.notes')}</dt>
                      <dd className="text-xs text-textPrimary">
                        {delivery.notes}
                      </dd>
                    </div>
                  )}
                  {delivery.delivered_at && (
                    <div className="flex justify-between gap-2 px-3 py-2">
                      <dt className="text-textSecondary">
                        {t('delivery.delivered_at')}
                      </dt>
                      <dd className="text-xs font-medium text-success">
                        {formatDate(delivery.delivered_at, locale, true)}
                      </dd>
                    </div>
                  )}
                </dl>
              </>
            )}
          </Card>
        </Section>
      </PageContainer>
    </AppShell>
  );
}
