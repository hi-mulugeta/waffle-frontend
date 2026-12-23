import { motion } from 'framer-motion';
import { Flame, Heart, MapPin, ShieldCheck, Sparkles, Trophy, Zap } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Countdown } from '@/components/ui/Countdown';
import { cn } from '@/lib/cn';
import { formatCurrency, statusToBadgeVariant, triggerHaptic } from '@/lib/format';
import { useFavoritesStore } from '@/stores/favorites';
import { useUiStore } from '@/stores/ui';
import type { ProductListItem } from '@/types/api';
import { ProductProgress } from './ProductProgress';
import { RuleBadge } from './RuleBadge';
import { ShareButton } from './ShareButtons';

interface ProductCardProps {
  product: ProductListItem;
  index?: number;
  to?: string;
  compact?: boolean;
}

export function ProductCard({
  product,
  index = 0,
  to,
  compact = false,
}: ProductCardProps) {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const isSaved = useFavoritesStore((s) => s.ids.includes(product.id));
  const toggleSaved = useFavoritesStore((s) => s.toggle);

  const href = to ?? `/products/${product.id}`;
  const isDrawn = product.status === 'drawn' || product.status === 'delivered';
  const isCancelled = product.status === 'cancelled';
  const isLive = product.status === 'active';

  const fillPct =
    product.spots_total && product.spots_total > 0
      ? (product.spots_taken / product.spots_total) * 100
      : 0;
  const isAlmostGone = isLive && fillPct >= 70;
  const isFlashEnding =
    isLive &&
    product.time_remaining_seconds > 0 &&
    product.time_remaining_seconds < 86400;

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    triggerHaptic(8);
    toggleSaved(product.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.22,
        delay: Math.min(index * 0.03, 0.22),
        ease: 'easeOut',
      }}
      className="h-full"
    >
      <Link
        to={href}
        className="focus-ring group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-borderStrong hover:shadow-md"
      >
        {/* Crisp 4:3 Marketplace Photo */}
        <div
          className={
            compact
              ? 'relative aspect-[16/10] w-full overflow-hidden bg-surfaceMuted'
              : 'relative aspect-[4/3] w-full overflow-hidden bg-surfaceMuted'
          }
        >
          {product.image_url ? (
            <img
              src={product.image_url}
              alt={product.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-accentSubtle/70 via-surfaceTint to-goldSubtle/70 text-accent">
              <Sparkles className="h-8 w-8 opacity-75" aria-hidden="true" />
              <span className="rounded-full bg-surface/85 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-textSecondary">
                {product.category}
              </span>
            </div>
          )}

          {/* Soft scrim for floating badges */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-ink/40 to-transparent"
          />

          <div className="absolute left-2.5 top-2.5 flex flex-wrap items-center gap-1.5 max-w-[68%]">
            <Badge
              variant={statusToBadgeVariant(product.status)}
              className="bg-surface/95 shadow-xs backdrop-blur-sm"
            >
              {isLive && (
                <span
                  className="h-1.5 w-1.5 rounded-full bg-accent animate-spot-pulse"
                  aria-hidden="true"
                />
              )}
              {isDrawn && <Trophy className="h-3 w-3" aria-hidden="true" />}
              <span>{t(`products.status.${product.status}`)}</span>
            </Badge>

            {isAlmostGone ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-ink shadow-xs">
                <Flame className="h-3 w-3" aria-hidden="true" />
                <span>{t('features.almost_sold_out')}</span>
              </span>
            ) : isFlashEnding ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-goldSubtle/95 px-2 py-0.5 text-[11px] font-bold text-ink shadow-xs">
                <Zap className="h-3 w-3 text-gold" aria-hidden="true" />
                <span>{t('features.ending_flash')}</span>
              </span>
            ) : null}
          </div>

          <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleFavorite}
              aria-pressed={isSaved}
              aria-label={
                isSaved ? t('features.unsave_waffle') : t('features.save_waffle')
              }
              className={cn(
                'focus-ring inline-flex h-8 w-8 items-center justify-center rounded-full border bg-surface/90 shadow-xs backdrop-blur-sm transition-transform active:scale-90',
                isSaved
                  ? 'border-error/30 text-error'
                  : 'border-white/50 text-textSecondary hover:text-error'
              )}
            >
              <Heart
                className="h-4 w-4"
                fill={isSaved ? 'currentColor' : 'none'}
                aria-hidden="true"
              />
            </button>
            <ShareButton
              productId={product.id}
              title={product.title}
              className="h-8 w-8 border-white/50 bg-surface/90 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            />
          </div>

          {product.city_scope && (
            <div className="absolute bottom-2.5 left-2.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-ink/75 px-2.5 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
                <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{product.city_scope}</span>
              </span>
            </div>
          )}
        </div>

        {/* Scannable Marketplace Body */}
        <div className="flex flex-1 flex-col justify-between gap-3 p-3.5 sm:p-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <RuleBadge rule={product.draw_rule} />
              {isLive && <Countdown target={product.end_at} />}
            </div>

            <h3 className="font-display text-base font-bold leading-snug text-ink line-clamp-2 group-hover:text-accent transition-colors">
              {product.title}
            </h3>

            <p className="font-display text-base font-extrabold tabular-nums text-accent">
              {formatCurrency(product.retail_value, locale)}
            </p>
          </div>

          <div className="pt-1 border-t border-border/60">
            {isDrawn ? (
              <span className="inline-flex items-center gap-1.5 pt-2 text-xs font-semibold text-success">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                <span>{t('marketing.view_certificate')}</span>
              </span>
            ) : isCancelled ? (
              <span className="inline-flex items-center gap-1.5 pt-2 text-xs font-medium text-textSecondary">
                {t('products.cancelled_title')}
              </span>
            ) : (
              <div className="pt-2">
                <ProductProgress
                  spotsTotal={product.spots_total}
                  spotsTaken={product.spots_taken}
                  spotsRemaining={product.spots_remaining}
                />
              </div>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
