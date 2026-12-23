import {
  Activity,
  AlertCircle,
  Calendar,
  Heart,
  LogIn,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { ProductCard } from '@/components/product/ProductCard';
import { ProductProgress } from '@/components/product/ProductProgress';
import { RuleBadge } from '@/components/product/RuleBadge';
import { ShareButton, ShareRow } from '@/components/product/ShareButtons';
import { SpotPicker } from '@/components/product/SpotPicker';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Countdown } from '@/components/ui/Countdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MarkdownContent } from '@/components/ui/MarkdownContent';
import { Skeleton } from '@/components/ui/Skeleton';
import { VerifiedBadge } from '@/components/verify/VerifiedBadge';
import { WinBanner } from '@/components/win/WinBanner';
import { useVerifyDraw } from '@/hooks/queries/draw';
import { useMyEntriesForProduct } from '@/hooks/queries/entries';
import {
  useProduct,
  useProductActivity,
  useProducts,
  useSimilarProducts,
  useTakenSpots,
} from '@/hooks/queries/products';
import { useMyWins } from '@/hooks/queries/wins';
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  statusToBadgeVariant,
  triggerHaptic,
} from '@/lib/format';
import { useAuthStore } from '@/stores/auth';
import { useFavoritesStore } from '@/stores/favorites';
import { useUiStore } from '@/stores/ui';
import type {
  RandomGameConfig,
  SkillGameConfig,
  WeightedGameConfig,
} from '@/types/api';

export function ProductDetailScreen() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const isSaved = useFavoritesStore((s) => s.ids.includes(productId));
  const toggleSaved = useFavoritesStore((s) => s.toggle);

  const productQuery = useProduct(productId);
  const publicListQuery = useProducts({ status: 'all', page_size: 100 });
  const fallbackItem = publicListQuery.data?.items.find(
    (item) => item.id === productId
  );

  // If GET /products/{id} returns 401 when logged out (backend auth not yet optional),
  // gracefully render the public list item so marketing discovery never breaks.
  const isAuthLocked =
    productQuery.isError &&
    (productQuery.error as { status?: number })?.status === 401;
  const product =
    productQuery.data ??
    (fallbackItem && (!token || isAuthLocked)
      ? {
          ...fallbackItem,
          description: null,
          game_config: {} as RandomGameConfig,
          my_entries: undefined,
          draw: null,
        }
      : undefined);

  const isDrawn =
    product?.status === 'drawn' || product?.status === 'delivered';

  const verifyQuery = useVerifyDraw(productId, Boolean(product && isDrawn));
  const winsQuery = useMyWins(Boolean(product && isDrawn && token));
  const myEntriesQuery = useMyEntriesForProduct(
    productId,
    Boolean(product && token)
  );
  const takenSpotsQuery = useTakenSpots(
    productId,
    Boolean(product && product.draw_rule === 'random')
  );
  const similarQuery = useSimilarProducts(productId, 4, Boolean(product));
  const activityQuery = useProductActivity(productId, 5, Boolean(product));

  const isWinner = Boolean(
    user && product?.draw && product.draw.winner_user_id === user.id
  );
  const myWinRecord = winsQuery.data?.find((w) => w.product_id === productId);

  const [winBannerOpen, setWinBannerOpen] = useState(false);

  useEffect(() => {
    if (isWinner) {
      setWinBannerOpen(true);
    }
  }, [isWinner]);

  if (productQuery.isLoading && !product) {
    return (
      <AppShell title={t('products.title')} backTo="/" showFooter>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
          <div className="lg:col-span-5 space-y-4">
            <Skeleton className="h-80 w-full rounded-2xl" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (productQuery.isError && !product) {
    const status = (productQuery.error as { status?: number })?.status;
    return (
      <AppShell title={t('products.title')} backTo="/" showFooter>
        {status === 404 ? (
          <EmptyState
            title={t('products.not_found_title')}
            body={t('products.not_found_body')}
            ctaLabel={t('nav.home')}
            onCta={() => navigate('/')}
          />
        ) : (
          <ErrorState
            message={(productQuery.error as { message?: string })?.message}
            onRetry={() => productQuery.refetch()}
          />
        )}
      </AppShell>
    );
  }

  if (!product) return null;

  const myEntriesCount =
    myEntriesQuery.data?.total_tickets ?? product.my_entries?.length ?? 0;
  const myTotalPaid = myEntriesQuery.data?.total_paid ?? 0;

  const cityRestricted = Boolean(product.city_scope);
  const cityMatches =
    !token || !cityRestricted || (user?.city && user.city === product.city_scope);
  const canEnter = product.status === 'active' && cityMatches;

  const hasGameConfig =
    product.game_config && Object.keys(product.game_config).length > 0;
  let priceLabel = '';
  if (hasGameConfig && product.draw_rule === 'random') {
    const cfg = product.game_config as RandomGameConfig;
    if (cfg.spot_price !== undefined) {
      priceLabel = t('products.per_spot', {
        price: formatCurrency(cfg.spot_price, locale),
      });
    }
  } else if (hasGameConfig && product.draw_rule === 'weighted') {
    const cfg = product.game_config as WeightedGameConfig;
    if (cfg.ticket_price !== undefined) {
      priceLabel = t('products.per_ticket', {
        price: formatCurrency(cfg.ticket_price, locale),
      });
    }
  } else if (hasGameConfig && product.draw_rule === 'skill') {
    const cfg = product.game_config as SkillGameConfig;
    priceLabel =
      cfg.entry_fee > 0
        ? t('products.entry_fee', {
            price: formatCurrency(cfg.entry_fee, locale),
          })
        : t('products.free_entry');
  }

  return (
    <AppShell
      title={product.title}
      backTo="/"
      showFooter
      rightAction={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(8);
              toggleSaved(product.id);
            }}
            aria-pressed={isSaved}
            aria-label={
              isSaved ? t('features.unsave_waffle') : t('features.save_waffle')
            }
            className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-textPrimary transition-colors hover:bg-surfaceMuted active:scale-95"
          >
            <Heart
              className={isSaved ? 'h-4 w-4 text-error' : 'h-4 w-4 text-textSecondary'}
              fill={isSaved ? 'currentColor' : 'none'}
              aria-hidden="true"
            />
          </button>
          <ShareButton productId={product.id} title={product.title} />
        </div>
      }
    >
      <PageContainer>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Media + Description + Entries + Drawn Proof */}
          <div className="space-y-6 lg:col-span-7">
            <Card className="rounded-2xl overflow-hidden shadow-md">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-surfaceMuted">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-accentSubtle via-surfaceTint to-goldSubtle text-accent">
                    <Sparkles className="h-12 w-12" aria-hidden="true" />
                    <span className="text-sm font-semibold uppercase tracking-wider text-textSecondary">
                      {product.category}
                    </span>
                  </div>
                )}
                <div className="absolute left-4 top-4 flex items-center gap-2">
                  <Badge variant={statusToBadgeVariant(product.status)}>
                    {t(`products.status.${product.status}`)}
                  </Badge>
                </div>
              </div>
            </Card>

            {product.status === 'cancelled' && (
              <Card className="border-borderStrong bg-surfaceMuted p-5 space-y-2">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-textSecondary" aria-hidden="true" />
                  <div className="space-y-1">
                    <h3 className="font-display text-base font-bold text-textPrimary">
                      {t('products.cancelled_title')}
                    </h3>
                    <p className="text-sm text-textSecondary">
                      {t('products.cancelled_body')}
                    </p>
                    {product.refunded_at && (
                      <p className="text-xs font-medium text-textSecondary">
                        {t('products.cancelled_refunded_at', {
                          date: formatDate(product.refunded_at, locale, true),
                        })}
                      </p>
                    )}
                    {product.refund_reason && (
                      <p className="text-xs text-textSecondary">
                        {t('products.cancelled_reason', {
                          reason: product.refund_reason,
                        })}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            )}

            {product.description && (
              <Section title={t('products.description_title')}>
                <Card className="p-5 sm:p-6">
                  <MarkdownContent content={product.description} />
                </Card>
              </Section>
            )}

            {/* Live Global Spot Board Preview (Random rule — visible to EVERYONE) */}
            {product.draw_rule === 'random' &&
              product.spots_total !== null &&
              product.spots_total > 0 && (
                <Section title={t('spot.live_map_title')}>
                  <Card className="p-5 rounded-2xl">
                    <SpotPicker
                      totalSpots={product.spots_total}
                      spotPrice={Number(
                        (product.game_config as RandomGameConfig)?.spot_price || 0
                      )}
                      maxSpots={
                        (product.game_config as RandomGameConfig)
                          ?.max_spots_per_user || 1
                      }
                      paidSpotNumbers={takenSpotsQuery.data?.paid ?? []}
                      reservedSpotNumbers={takenSpotsQuery.data?.reserved ?? []}
                      mySpotNumbers={(product.my_entries ?? []).map(
                        (e) => e.spot_number
                      )}
                      selectedSpots={[]}
                      onChange={() => {}}
                      readOnly
                    />
                  </Card>
                </Section>
              )}

            {/* Social Sharing Row */}
            <Section title={t('share.title')}>
              <ShareRow productId={product.id} title={product.title} />
            </Section>

            {/* Authenticated user's entries for this product */}
            {token && myEntriesCount > 0 && (
              <Card className="p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-accent/25 bg-accentSubtle/30">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface text-accent shadow-xs">
                    <Ticket className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-textPrimary">
                      {t('products.your_entries_count', {
                        count: myEntriesCount,
                      })}
                    </p>
                    {myTotalPaid > 0 && (
                      <p className="text-xs text-textSecondary tabular-nums">
                        {t('products.total_paid_label', {
                          amount: formatCurrency(myTotalPaid, locale),
                        })}
                      </p>
                    )}
                  </div>
                </div>
                <Link
                  to="/me/entries"
                  className="focus-ring inline-flex min-h-tap items-center justify-center rounded-full border border-border bg-surface px-4 text-xs font-semibold text-accent hover:bg-surfaceMuted"
                >
                  {t('products.view_my_entries')}
                </Link>
              </Card>
            )}

            {/* Drawn Result */}
            {isDrawn && product.draw && (
              <Section title={t('products.winner_announced')}>
                <Card className="p-5 sm:p-6 space-y-5 border-gold/50 bg-goldSubtle/25">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-goldSubtle border border-gold/40 text-gold">
                        <Trophy className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-display text-lg font-bold text-textPrimary">
                          {t('draw.winner_user', {
                            id: product.draw.winner_user_id,
                          })}
                        </p>
                        <p className="text-xs text-textSecondary font-mono">
                          {product.draw.algorithm}
                        </p>
                      </div>
                    </div>
                    {verifyQuery.data && (
                      <VerifiedBadge
                        productId={product.id}
                        verified={verifyQuery.data.verified}
                      />
                    )}
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Link
                      to={`/products/${product.id}/draw`}
                      className="focus-ring inline-flex min-h-tap items-center justify-center rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white hover:bg-inkSoft"
                    >
                      {t('products.view_draw')}
                    </Link>
                    <Link
                      to={`/verify/${product.id}`}
                      className="focus-ring inline-flex min-h-tap items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-5 py-3 text-sm font-semibold text-textPrimary hover:bg-surfaceMuted"
                    >
                      <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                      <span>{t('products.view_public_verify')}</span>
                    </Link>
                  </div>
                </Card>
              </Section>
            )}
          </div>

          {/* Right Column: Sticky Entry & Summary Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <Card className="rounded-2xl p-5 sm:p-6 shadow-md space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <RuleBadge rule={product.draw_rule} />
                {product.status === 'active' && (
                  <Countdown target={product.end_at} />
                )}
              </div>

              <div className="space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-textPrimary">
                  {product.title}
                </h2>
                <div className="flex flex-wrap items-baseline gap-2 tabular-nums">
                  <span className="text-lg font-bold text-textPrimary">
                    {t('products.retail_value', {
                      amount: formatCurrency(product.retail_value, locale),
                    })}
                  </span>
                  {priceLabel && (
                    <span className="text-sm font-medium text-accent">
                      · {priceLabel}
                    </span>
                  )}
                </div>
              </div>

              <ProductProgress
                spotsTotal={product.spots_total}
                spotsTaken={product.spots_taken}
                spotsRemaining={product.spots_remaining}
              />

              {/* Raffle at a Glance — Key Buyer Facts */}
              <div className="space-y-2.5 border-t border-border/70 pt-4">
                <p className="text-xs font-bold uppercase tracking-wide text-textSecondary">
                  {t('products.snapshot_title')}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-surfaceMuted/65 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-textSecondary">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                      <span>{t('products.snapshot_draw_date')}</span>
                    </div>
                    <p className="text-xs font-bold text-textPrimary leading-snug">
                      {formatDate(product.end_at, locale)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-surfaceMuted/65 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-textSecondary">
                      <Ticket className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                      <span>{t('products.snapshot_limit_label')}</span>
                    </div>
                    <p className="text-xs font-bold text-textPrimary leading-snug tabular-nums">
                      {hasGameConfig && product.draw_rule === 'random'
                        ? (product.game_config as RandomGameConfig).one_spot_per_user
                          ? t('products.snapshot_limit_one')
                          : t('products.snapshot_limit_spots', {
                              max: (product.game_config as RandomGameConfig).max_spots_per_user,
                            })
                        : hasGameConfig && product.draw_rule === 'weighted'
                          ? t('products.snapshot_limit_tickets', {
                              min: (product.game_config as WeightedGameConfig).min_tickets_to_enter,
                              max: (product.game_config as WeightedGameConfig).max_tickets_per_user,
                            })
                          : t(`products.rule.${product.draw_rule}`)}
                    </p>
                  </div>

                  <div className="rounded-xl bg-surfaceMuted/65 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-textSecondary">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                      <span>{t('products.snapshot_eligibility_label')}</span>
                    </div>
                    <p className="text-xs font-bold text-textPrimary leading-snug truncate">
                      {product.city_scope || t('products.snapshot_all_ethiopia')}
                    </p>
                  </div>

                  <div className="rounded-xl bg-surfaceMuted/65 p-3 space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-textSecondary">
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
                      <span>{t('products.snapshot_protection_label')}</span>
                    </div>
                    <p className="text-xs font-bold text-textPrimary leading-snug">
                      {t('products.snapshot_protection_value')}
                    </p>
                  </div>
                </div>
              </div>

              {/* City scope banner */}
              {cityRestricted && (!token || !cityMatches) && (
                <div className="flex items-start gap-3 rounded-xl border border-warning/25 bg-warningSubtle p-4 text-sm">
                  <MapPin
                    className="mt-0.5 h-5 w-5 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  <div className="space-y-1">
                    <p className="font-semibold text-textPrimary">
                      {t('products.city_only', { city: product.city_scope })}
                    </p>
                    {token && (
                      <p className="text-xs text-textSecondary">
                        {user?.city
                          ? t('products.city_ineligible_body', {
                              userCity: user.city,
                            })
                          : t('products.city_missing_body', {
                              city: product.city_scope,
                            })}
                      </p>
                    )}
                    {token && !user?.city && (
                      <Link
                        to="/me"
                        className="focus-ring inline-block pt-1 text-xs font-semibold text-accent underline"
                      >
                        {t('nav.profile')}
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {!hasGameConfig && !token && (
                <p className="rounded-lg bg-surfaceMuted px-3.5 py-2.5 text-xs text-textSecondary">
                  {t('marketing.public_detail_hint')}
                </p>
              )}

              {/* Primary Action */}
              {product.status === 'active' && (
                <div className="space-y-3">
                  {token ? (
                    <Button
                      variant="primary"
                      size="lg"
                      fullWidth
                      disabled={!canEnter}
                      className={
                        canEnter
                          ? 'rounded-full shadow-glow animate-gentle-cta'
                          : 'rounded-full'
                      }
                      onClick={() => navigate(`/products/${product.id}/checkout`)}
                    >
                      {t('products.enter_cta')}
                    </Button>
                  ) : (
                    <Link
                      to="/login"
                      state={{ returnTo: `/products/${product.id}` }}
                      className="focus-ring inline-flex min-h-tap w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-4 text-base font-semibold text-white shadow-glow transition-all hover:bg-accentHover active:scale-[0.98]"
                    >
                      <LogIn className="h-5 w-5" aria-hidden="true" />
                      <span>{t('marketing.sign_in_to_enter')}</span>
                    </Link>
                  )}

                  <div className="flex items-center justify-center gap-4 pt-1 text-xs text-textSecondary">
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck
                        className="h-4 w-4 text-success"
                        aria-hidden="true"
                      />
                      <span>{t('marketing.stats_verified')}</span>
                    </span>
                    <span>·</span>
                    <span>{t('checkout.security_note')}</span>
                  </div>
                </div>
              )}
            </Card>
            {/* Subtle Anonymized Live Activity Ticker (hidden when empty) */}
            {(activityQuery.data?.activity.length ?? 0) > 0 && (
              <Section title={t('products.activity_title')}>
                <Card className="divide-y divide-border overflow-hidden">
                  {activityQuery.data!.activity.map((item, idx) => (
                    <div
                      key={`${item.display_name}-${item.entered_at}-${idx}`}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Activity
                          className="h-3.5 w-3.5 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                        <span className="truncate font-semibold text-textPrimary">
                          {item.display_name}
                        </span>
                        {item.city && (
                          <span className="hidden sm:inline text-textSecondary">
                            · {item.city}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2 text-textSecondary tabular-nums">
                        <span className="font-medium text-textPrimary">
                          {item.spot_number !== null
                            ? t('products.activity_spot', { spot: item.spot_number })
                            : t('products.activity_ticket')}
                        </span>
                        <span>{formatRelativeTime(item.entered_at, locale)}</span>
                      </div>
                    </div>
                  ))}
                </Card>
              </Section>
            )}
          </div>
        </div>

        {/* Similar Raffles (hidden when empty) */}
        {(similarQuery.data?.items.length ?? 0) > 0 && (
          <div className="mt-10 border-t border-border pt-8">
            <Section title={t('products.similar_title')}>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {similarQuery.data!.items.map((item, idx) => (
                  <ProductCard key={item.id} product={item} index={idx} />
                ))}
              </div>
            </Section>
          </div>
        )}
      </PageContainer>

      {isWinner && (
        <WinBanner
          open={winBannerOpen}
          productId={product.id}
          productTitle={product.title}
          imageUrl={product.image_url}
          alreadyClaimed={myWinRecord?.claim_status === 'claimed'}
          onDismiss={() => setWinBannerOpen(false)}
        />
      )}
    </AppShell>
  );
}
