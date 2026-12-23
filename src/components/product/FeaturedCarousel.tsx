import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Countdown } from '@/components/ui/Countdown';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { ProductListItem } from '@/types/api';
import { ShareButton } from './ShareButtons';

interface FeaturedCarouselProps {
  products: ProductListItem[];
}

/**
 * Device-Responsive Marketplace Spotlight:
 * - Desktop (lg+): 12-col editorial bento row (7-col hero spotlight + 5-col "Trending now" stack)
 * - Tablet & Mobile (<lg): Clean full-width, zero-bleed snap-scroll slider with safe padding,
 *   tablet prev/next controls, dot indicators, and 6s auto-advance.
 * Automatically hidden when fewer than 2 active products exist.
 */
export function FeaturedCarousel({ products }: FeaturedCarouselProps) {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);

  const featured = useMemo(() => {
    return products
      .filter((p) => p.status === 'active')
      .sort((a, b) => (b.spots_taken ?? 0) - (a.spots_taken ?? 0))
      .slice(0, 5);
  }, [products]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const pauseRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const pauseTemporarily = () => {
    setIsPaused(true);
    if (pauseRef.current !== null) window.clearTimeout(pauseRef.current);
    pauseRef.current = window.setTimeout(() => setIsPaused(false), 3000);
  };

  useEffect(() => {
    return () => {
      if (pauseRef.current !== null) window.clearTimeout(pauseRef.current);
    };
  }, []);

  const goToSlide = (idx: number, pause = false) => {
    if (pause) pauseTemporarily();
    const clamped = ((idx % featured.length) + featured.length) % featured.length;
    setActiveIndex(clamped);
    const container = scrollRef.current;
    if (container) {
      container.scrollTo({
        left: clamped * container.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    if (featured.length < 2 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % featured.length;
        const container = scrollRef.current;
        if (container && container.clientWidth > 0) {
          container.scrollTo({
            left: next * container.clientWidth,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 6000);

    return () => window.clearInterval(timer);
  }, [featured.length, isPaused]);

  if (featured.length < 2) {
    return null;
  }

  const safeActiveIdx = activeIndex < featured.length ? activeIndex : 0;
  const heroItem = featured[safeActiveIdx];
  const sideItems = featured.filter((_, i) => i !== safeActiveIdx).slice(0, 3);

  const handleMobileScroll = () => {
    const container = scrollRef.current;
    if (!container || container.clientWidth === 0) return;
    const nextIdx = Math.round(container.scrollLeft / container.clientWidth);
    const bounded = Math.max(0, Math.min(featured.length - 1, nextIdx));
    if (bounded !== activeIndex) {
      setActiveIndex(bounded);
    }
  };

  const renderSpotlightOverlay = (item: ProductListItem, isDesktopHero: boolean) => {
    const pct =
      item.spots_total && item.spots_total > 0
        ? Math.min(100, Math.round((item.spots_taken / item.spots_total) * 100))
        : null;

    return (
      <Link
        to={`/products/${item.id}`}
        className={cn(
          'focus-ring group relative flex w-full flex-col justify-between overflow-hidden rounded-2xl bg-ink shadow-md',
          isDesktopHero
            ? 'min-h-[380px] h-full'
            : 'min-h-[290px] sm:min-h-[340px]'
        )}
      >
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            loading="eager"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-accent/90 via-inkSoft to-ink flex items-center justify-center">
            <Sparkles className="h-16 w-16 text-white/20" aria-hidden="true" />
          </div>
        )}

        {/* Editorial gradient scrim */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/45 to-ink/20"
        />

        {/* Top Bar Inside Card (safe spacing on mobile) */}
        <div className="relative z-10 flex items-start justify-between gap-2 p-3.5 sm:p-5">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[11px] sm:text-xs font-bold text-white shadow-xs shrink-0">
              <span
                className="h-1.5 w-1.5 rounded-full bg-white animate-spot-pulse"
                aria-hidden="true"
              />
              <span>{t('products.status.active')}</span>
            </span>
            <Countdown
              target={item.end_at}
              className="rounded-full bg-ink/70 px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-white backdrop-blur-sm shrink-0"
            />
            {item.city_scope && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-ink/70 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm shrink-0">
                <MapPin className="h-3 w-3" aria-hidden="true" />
                <span>{item.city_scope}</span>
              </span>
            )}
          </div>

          <ShareButton
            productId={item.id}
            title={item.title}
            className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 border-white/25 bg-ink/60 text-white hover:bg-ink/80"
          />
        </div>

        {/* Bottom Content */}
        <div className="relative z-10 space-y-2.5 sm:space-y-3 p-4 sm:p-6">
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-white/80">
            <span>{t(`products.rule.${item.draw_rule}`)}</span>
            <span>·</span>
            <span className="truncate">{item.category}</span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl lg:text-3xl font-extrabold leading-tight text-white line-clamp-2">
            {item.title}
          </h2>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between pt-0.5">
            <div className="space-y-1.5 min-w-0 flex-1">
              <p className="font-display text-lg sm:text-xl font-extrabold text-goldSubtle tabular-nums">
                {formatCurrency(item.retail_value, locale)}
              </p>

              {pct !== null ? (
                <div className="space-y-1 max-w-xs">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{
                        width: `${Math.max(pct, item.spots_taken > 0 ? 3 : 0)}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] sm:text-xs font-medium text-white/85 tabular-nums">
                    {t('products.spots_taken', {
                      taken: item.spots_taken,
                      total: item.spots_total,
                    })}
                  </p>
                </div>
              ) : (
                <p className="text-[11px] sm:text-xs font-medium text-white/85 tabular-nums">
                  {t('products.tickets_sold_progress', {
                    count: item.spots_taken,
                  })}
                </p>
              )}
            </div>

            <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full bg-white px-4 py-2 sm:px-5 sm:py-2.5 text-xs sm:text-sm font-bold text-ink shadow-md transition-transform duration-150 group-hover:scale-105">
              <span>{t('products.enter_cta')}</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-accent" aria-hidden="true" />
            </span>
          </div>
        </div>
      </Link>
    );
  };

  return (
    <section
      aria-label={t('home.featured.title')}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="space-y-3"
    >
      {/* DESKTOP (lg+): Cohesive 12-Col Bento Showcase */}
      <div className="hidden lg:grid lg:grid-cols-12 lg:gap-5">
        <div className="lg:col-span-7 flex flex-col gap-3">
          {renderSpotlightOverlay(heroItem, true)}
          <div className="flex items-center justify-center gap-2">
            {featured.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                aria-label={`${idx + 1} / ${featured.length}`}
                aria-pressed={idx === safeActiveIdx}
                onClick={() => goToSlide(idx, true)}
                className={cn(
                  'focus-ring h-2 rounded-full transition-all duration-200',
                  idx === safeActiveIdx
                    ? 'w-7 bg-accent'
                    : 'w-2 bg-borderStrong hover:bg-textSecondary'
                )}
              />
            ))}
          </div>
        </div>

        {/* Right: Sleek "Trending now" horizontal cards */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center justify-between px-1 pb-2">
            <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-ink">
              <Flame className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>{t('marketing.trending_label')}</span>
            </span>
            <span className="text-xs font-medium text-textSecondary">
              {t('home.featured.title')}
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-center divide-y divide-border/70">
            {sideItems.map((item) => {
              const pct =
                item.spots_total && item.spots_total > 0
                  ? Math.min(100, Math.round((item.spots_taken / item.spots_total) * 100))
                  : null;

              return (
                <Link
                  key={item.id}
                  to={`/products/${item.id}`}
                  className="focus-ring group flex items-center gap-3.5 rounded-xl px-1.5 py-3 transition-colors hover:bg-background"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-surfaceMuted border border-border/60">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-accentSubtle/50 text-accent">
                        <Sparkles className="h-6 w-6" aria-hidden="true" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-textSecondary truncate">
                        {t(`products.rule.${item.draw_rule}`)}
                      </span>
                      <Countdown target={item.end_at} />
                    </div>
                    <h3 className="truncate font-display text-sm font-bold text-ink group-hover:text-accent transition-colors">
                      {item.title}
                    </h3>
                    <div className="flex items-center justify-between gap-2 tabular-nums">
                      <span className="text-sm font-extrabold text-ink">
                        {formatCurrency(item.retail_value, locale)}
                      </span>
                      <span className="text-xs text-textSecondary shrink-0">
                        {pct !== null
                          ? t('products.spots_remaining', {
                              count: item.spots_remaining ?? 0,
                            })
                          : t('products.tickets_sold_progress', {
                              count: item.spots_taken,
                            })}
                      </span>
                    </div>
                    {pct !== null && (
                      <div className="h-1 w-full overflow-hidden rounded-full bg-surfaceMuted">
                        <div
                          className="h-full rounded-full bg-accent"
                          style={{
                            width: `${Math.max(pct, item.spots_taken > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* MOBILE / TABLET (<lg): Zero-bleed full-width contained slider */}
      <div className="lg:hidden space-y-3">
        <div className="relative overflow-hidden rounded-2xl">
          <div
            ref={scrollRef}
            onScroll={handleMobileScroll}
            onTouchStart={pauseTemporarily}
            onPointerDown={pauseTemporarily}
            className="flex w-full snap-x snap-mandatory overflow-x-auto no-scrollbar scroll-smooth"
          >
            {featured.map((item) => (
              <div key={item.id} className="w-full shrink-0 snap-start">
                {renderSpotlightOverlay(item, false)}
              </div>
            ))}
          </div>

          {/* Subtle tablet/mobile chevron buttons */}
          <button
            type="button"
            aria-label={t('spot.prev_page')}
            onClick={(e) => {
              e.preventDefault();
              goToSlide(safeActiveIdx - 1, true);
            }}
            className="focus-ring hidden sm:inline-flex absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-ink/55 text-white backdrop-blur-sm transition-colors hover:bg-ink/80"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('spot.next_page')}
            onClick={(e) => {
              e.preventDefault();
              goToSlide(safeActiveIdx + 1, true);
            }}
            className="focus-ring hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-ink/55 text-white backdrop-blur-sm transition-colors hover:bg-ink/80"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tablet quick-trending row (2-up below slider on md) */}
        <div className="hidden md:grid md:grid-cols-3 md:gap-3 pt-1">
          {sideItems.map((item) => (
            <Link
              key={item.id}
              to={`/products/${item.id}`}
              className="focus-ring group flex items-center gap-3 rounded-xl border border-border bg-surface p-2.5 shadow-xs transition-colors hover:border-borderStrong"
            >
              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-surfaceMuted">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-accentSubtle/50 text-accent">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="truncate text-xs font-bold text-ink group-hover:text-accent">
                  {item.title}
                </p>
                <p className="text-xs font-extrabold text-accent tabular-nums">
                  {formatCurrency(item.retail_value, locale)}
                </p>
              </div>
            </Link>
          ))}
        </div>

        {/* Clean dot indicators */}
        <div className="flex items-center justify-center gap-2">
          {featured.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              aria-label={`${idx + 1} / ${featured.length}`}
              aria-pressed={idx === safeActiveIdx}
              onClick={() => goToSlide(idx, true)}
              className={cn(
                'focus-ring h-2 rounded-full transition-all duration-200',
                idx === safeActiveIdx
                  ? 'w-7 bg-accent'
                  : 'w-2 bg-borderStrong hover:bg-textSecondary'
              )}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
