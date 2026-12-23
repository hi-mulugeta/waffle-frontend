import { motion } from 'framer-motion';
import { ShieldCheck, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { fireConfetti } from '@/components/ui/Confetti';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { VerifiedBadge } from '@/components/verify/VerifiedBadge';
import { WinBanner } from '@/components/win/WinBanner';
import { useDraw, useVerifyDraw } from '@/hooks/queries/draw';
import { useProduct } from '@/hooks/queries/products';
import { useMyWins } from '@/hooks/queries/wins';
import { formatDate } from '@/lib/format';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';

export function DrawRevealScreen() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const user = useAuthStore((s) => s.user);

  const productQuery = useProduct(productId);
  const drawQuery = useDraw(productId);
  const verifyQuery = useVerifyDraw(productId, Boolean(drawQuery.data));
  const winsQuery = useMyWins(Boolean(user && drawQuery.data));

  const [revealed, setRevealed] = useState(false);
  const [winBannerOpen, setWinBannerOpen] = useState(false);

  const draw = drawQuery.data;
  const product = productQuery.data;
  const isWinner = Boolean(user && draw && draw.winner_user_id === user.id);
  const myWinRecord = winsQuery.data?.find((w) => w.product_id === productId);

  useEffect(() => {
    if (!draw) return;
    const timer = window.setTimeout(() => {
      setRevealed(true);
      fireConfetti('celebration');
      if (isWinner) {
        setWinBannerOpen(true);
      }
    }, 650);
    return () => window.clearTimeout(timer);
  }, [draw, isWinner]);

  if (productQuery.isLoading || drawQuery.isLoading) {
    return (
      <AppShell title={t('draw.title')} backTo={`/products/${productId}`}>
        <PageContainer className="mx-auto max-w-lg">
          <Skeleton className="h-64 w-full rounded-lg" />
          <Skeleton className="h-12 w-full rounded-md" />
        </PageContainer>
      </AppShell>
    );
  }

  if (drawQuery.isError) {
    const status = (drawQuery.error as { status?: number })?.status;
    return (
      <AppShell title={t('draw.title')} backTo={`/products/${productId}`}>
        <PageContainer className="mx-auto max-w-lg">
          {status === 404 ? (
            <EmptyState
              title={t('draw.not_drawn_title')}
              body={t('draw.not_drawn_body')}
              ctaLabel={t('nav.home')}
              onCta={() => navigate('/')}
            />
          ) : (
            <ErrorState
              message={(drawQuery.error as { message?: string })?.message}
              onRetry={() => drawQuery.refetch()}
            />
          )}
        </PageContainer>
      </AppShell>
    );
  }

  if (!draw) return null;

  const hasRedraw =
    Array.isArray(draw.audit_snapshot?.redraw_history) &&
    draw.audit_snapshot.redraw_history.length > 0;

  return (
    <AppShell title={t('draw.title')} backTo={`/products/${productId}`}>
      <PageContainer className="mx-auto max-w-lg">
        {/* 3D Flip Reveal Card */}
        <div className="perspective-1000">
          <motion.div
            animate={{ rotateY: revealed ? 180 : 0 }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
            className="relative min-h-64 w-full preserve-3d cursor-pointer"
            onClick={() => {
              if (!revealed) {
                setRevealed(true);
                fireConfetti('celebration');
                if (isWinner) setWinBannerOpen(true);
              }
            }}
          >
            {/* Card Front */}
            <Card className="backface-hidden absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 bg-accent text-white border-accent">
              <Sparkles className="h-12 w-12" aria-hidden="true" />
              <h2 className="text-2xl font-bold">{t('draw.reveal')}</h2>
              <p className="text-sm text-white/85">{t('draw.tap_to_reveal')}</p>
            </Card>

            {/* Card Back (Revealed Winner) */}
            <Card
              className="backface-hidden absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 border-gold/50 bg-goldSubtle/40"
              aria-live="polite"
            >
              <div style={{ transform: 'rotateY(180deg)' }} className="flex flex-col items-center space-y-3 w-full">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-goldSubtle border border-gold/40 text-gold shadow-sm">
                  <Trophy className="h-8 w-8" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-medium uppercase tracking-wide text-textSecondary">
                    {t('draw.reveal')}
                  </p>
                  <h2 className="text-3xl font-bold text-textPrimary tabular-nums">
                    {t('draw.winner_user', { id: draw.winner_user_id })}
                  </h2>
                  <p className="text-sm text-textSecondary tabular-nums">
                    {t('draw.winner_spot', { id: draw.winning_spot_id })}
                  </p>
                </div>
                <p className="text-xs text-textSecondary">
                  {formatDate(draw.drawn_at, locale, true)}
                </p>
                {verifyQuery.data && (
                  <VerifiedBadge
                    productId={productId}
                    verified={verifyQuery.data.verified}
                  />
                )}
              </div>
            </Card>
          </motion.div>
        </div>

        {/* Redraw notice if applicable */}
        {hasRedraw && (
          <div className="rounded-lg border border-border bg-surfaceMuted px-4 py-3 text-xs text-textSecondary">
            {t('wins.redraw_notice')}
          </div>
        )}

        {/* Outcome Card for Non-Winners */}
        {!isWinner && revealed && (
          <Card className="p-5 text-center space-y-3">
            <h3 className="text-lg font-semibold text-textPrimary">
              {t('draw.better_luck_title')}
            </h3>
            <p className="text-sm text-textSecondary">
              {t('draw.better_luck_body')}
            </p>
            <Button variant="primary" fullWidth onClick={() => navigate('/')}>
              {t('draw.browse_more')}
            </Button>
          </Card>
        )}

        {/* Verify Certificate CTA */}
        <Link
          to={`/products/${productId}/verify`}
          className="focus-ring flex min-h-tap w-full items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-3 text-sm font-medium text-textPrimary hover:bg-surfaceMuted"
        >
          <ShieldCheck className="h-5 w-5 text-success" aria-hidden="true" />
          <span>{t('draw.verify_cta')}</span>
        </Link>
      </PageContainer>

      {isWinner && (
        <WinBanner
          open={winBannerOpen}
          productId={productId}
          productTitle={product?.title ?? t('app.name')}
          imageUrl={product?.image_url}
          alreadyClaimed={myWinRecord?.claim_status === 'claimed'}
          onDismiss={() => setWinBannerOpen(false)}
        />
      )}
    </AppShell>
  );
}
