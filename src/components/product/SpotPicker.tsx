import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  Shuffle,
  Star,
  Ticket,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { formatCurrency, triggerHaptic } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

interface SpotPickerProps {
  totalSpots: number;
  spotPrice: number;
  maxSpots: number;
  /** All spots paid by ANY user (global) */
  paidSpotNumbers: number[];
  /** All spots actively held/reserved in checkout by ANY user (global) */
  reservedSpotNumbers?: number[];
  /** Spots belonging to the currently logged-in user (subset of paid/reserved) */
  mySpotNumbers?: number[];
  selectedSpots: number[];
  onChange: (spots: number[]) => void;
  /** Read-only preview mode (e.g. on ProductDetailScreen before checkout) */
  readOnly?: boolean;
}

const SPOTS_PER_PAGE = 100;

export function SpotPicker({
  totalSpots,
  spotPrice,
  maxSpots,
  paidSpotNumbers,
  reservedSpotNumbers = [],
  mySpotNumbers = [],
  selectedSpots,
  onChange,
  readOnly = false,
}: SpotPickerProps) {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);

  const paidSet = useMemo(() => new Set(paidSpotNumbers), [paidSpotNumbers]);
  const reservedSet = useMemo(
    () => new Set(reservedSpotNumbers),
    [reservedSpotNumbers]
  );
  const mySet = useMemo(() => new Set(mySpotNumbers), [mySpotNumbers]);
  const selectedSet = useMemo(() => new Set(selectedSpots), [selectedSpots]);

  const totalTakenCount = useMemo(
    () => new Set([...paidSpotNumbers, ...reservedSpotNumbers, ...mySpotNumbers]).size,
    [paidSpotNumbers, reservedSpotNumbers, mySpotNumbers]
  );

  const totalPages = Math.max(1, Math.ceil(totalSpots / SPOTS_PER_PAGE));
  const [page, setPage] = useState(0);
  const [jumpValue, setJumpValue] = useState('');

  const pageStart = page * SPOTS_PER_PAGE + 1;
  const pageEnd = Math.min(totalSpots, (page + 1) * SPOTS_PER_PAGE);

  const spotNumbers = useMemo(
    () =>
      Array.from(
        { length: Math.max(0, pageEnd - pageStart + 1) },
        (_, i) => pageStart + i
      ),
    [pageStart, pageEnd]
  );

  const toggleSpot = (num: number) => {
    if (readOnly) return;
    if (paidSet.has(num) || reservedSet.has(num) || mySet.has(num)) return;
    triggerHaptic(8);
    if (selectedSet.has(num)) {
      onChange(selectedSpots.filter((s) => s !== num));
    } else if (selectedSpots.length < maxSpots) {
      onChange([...selectedSpots, num].sort((a, b) => a - b));
    }
  };

  const handleRemoveSpot = (num: number) => {
    triggerHaptic(6);
    onChange(selectedSpots.filter((s) => s !== num));
  };

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(jumpValue.trim());
    if (!Number.isInteger(num) || num < 1 || num > totalSpots) return;
    setPage(Math.floor((num - 1) / SPOTS_PER_PAGE));
    setJumpValue('');
  };

  const handleLuckyPick = () => {
    if (readOnly || selectedSpots.length >= maxSpots) return;
    const unavailable = new Set([
      ...paidSpotNumbers,
      ...reservedSpotNumbers,
      ...mySpotNumbers,
      ...selectedSpots,
    ]);
    if (unavailable.size >= totalSpots) return;

    let pick: number | null = null;
    for (let attempt = 0; attempt < 250; attempt++) {
      const candidate = Math.floor(Math.random() * totalSpots) + 1;
      if (!unavailable.has(candidate)) {
        pick = candidate;
        break;
      }
    }
    if (pick === null) {
      for (let i = 1; i <= totalSpots; i++) {
        if (!unavailable.has(i)) {
          pick = i;
          break;
        }
      }
    }
    if (pick !== null) {
      triggerHaptic(10);
      setPage(Math.floor((pick - 1) / SPOTS_PER_PAGE));
      onChange([...selectedSpots, pick].sort((a, b) => a - b));
    }
  };

  const totalAmount = selectedSpots.length * Number(spotPrice || 0);

  return (
    <div className="space-y-4">
      {/* Global 4-State Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-textSecondary">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-3.5 w-3.5 rounded-sm border border-borderStrong bg-surface"
              aria-hidden="true"
            />
            <span>{t('spot.available_label')}</span>
          </span>

          {!readOnly && (
            <span className="inline-flex items-center gap-1.5 font-medium text-accent">
              <span
                className="inline-block h-3.5 w-3.5 rounded-sm bg-accent"
                aria-hidden="true"
              />
              <span>{t('spot.selected_label')}</span>
            </span>
          )}

          <span className="inline-flex items-center gap-1.5 font-medium text-error">
            <span
              className="spot-taken-pattern inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm border border-error/45"
              aria-hidden="true"
            >
              <Lock className="h-2.5 w-2.5 text-error" />
            </span>
            <span>
              {t('spot.taken_label')} ({paidSet.size})
            </span>
          </span>

          {reservedSet.size > 0 && (
            <span className="inline-flex items-center gap-1.5 font-medium text-warning">
              <span
                className="spot-reserved-pattern inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm border border-warning/45"
                aria-hidden="true"
              >
                <Clock className="h-2.5 w-2.5 text-warning" />
              </span>
              <span>
                {t('spot.reserved_label')} ({reservedSet.size})
              </span>
            </span>
          )}

          {mySet.size > 0 && (
            <span className="inline-flex items-center gap-1.5 font-medium text-success">
              <span
                className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm border border-success/45 bg-successSubtle"
                aria-hidden="true"
              >
                <Star className="h-2.5 w-2.5 text-success fill-success" />
              </span>
              <span>
                {t('spot.mine_label')} ({mySet.size})
              </span>
            </span>
          )}
        </div>

        {!readOnly ? (
          <span className="rounded-full bg-surfaceMuted px-2.5 py-0.5 font-bold text-textPrimary tabular-nums">
            {selectedSpots.length} / {maxSpots}
          </span>
        ) : (
          <span className="rounded-full bg-surfaceMuted px-2.5 py-0.5 font-semibold text-textSecondary tabular-nums">
            {totalTakenCount} / {totalSpots}
          </span>
        )}
      </div>

      {/* Controls: Lucky Pick + Jump to Spot */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {!readOnly ? (
          <button
            type="button"
            disabled={selectedSpots.length >= maxSpots}
            onClick={handleLuckyPick}
            className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-full border border-accent/30 bg-accentSubtle px-4 py-2 text-xs font-semibold text-accent transition-colors hover:bg-accent hover:text-white disabled:opacity-45"
          >
            <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('spot.pick_random')}</span>
          </button>
        ) : (
          <p className="text-xs text-textSecondary">{t('spot.live_map_sub')}</p>
        )}

        {totalPages > 1 && (
          <form onSubmit={handleJump} className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={totalSpots}
              value={jumpValue}
              onChange={(e) => setJumpValue(e.target.value)}
              placeholder={t('spot.jump_placeholder')}
              aria-label={t('spot.jump_placeholder')}
              className="focus-ring min-h-tap w-44 rounded-full border border-border bg-surface px-3.5 text-xs tabular-nums text-textPrimary placeholder:text-textSecondary/70"
            />
            <button
              type="submit"
              className="focus-ring min-h-tap rounded-full bg-ink px-4 text-xs font-semibold text-white hover:bg-inkSoft"
            >
              {t('spot.jump_btn')}
            </button>
          </form>
        )}
      </div>

      {/* Spot Grid */}
      <div
        className="grid grid-cols-5 gap-2 sm:grid-cols-8 lg:grid-cols-10"
        role="group"
        aria-label={t('products.enter_spot')}
      >
        {spotNumbers.map((num) => {
          const isMine = mySet.has(num);
          const isPaidOther = paidSet.has(num) && !isMine;
          const isReservedOther = reservedSet.has(num) && !isMine && !paidSet.has(num);
          const isUnavailable = isMine || isPaidOther || isReservedOther;
          const isSelected = selectedSet.has(num);
          const isAtMax = !isSelected && selectedSpots.length >= maxSpots;

          const ariaLabel = isMine
            ? t('spot.mine_aria', { number: num })
            : isPaidOther
              ? t('spot.taken_aria', { number: num })
              : isReservedOther
                ? t('spot.reserved_aria', { number: num })
                : t('checkout.spot_label', { number: num });

          return (
            <button
              key={num}
              type="button"
              disabled={readOnly || isUnavailable || isAtMax}
              aria-disabled={readOnly || isUnavailable || isAtMax ? 'true' : undefined}
              aria-pressed={!isUnavailable && !readOnly ? isSelected : undefined}
              aria-label={ariaLabel}
              title={isUnavailable ? ariaLabel : undefined}
              onClick={() => toggleSpot(num)}
              className={cn(
                'focus-ring relative flex min-h-tap items-center justify-center rounded-lg border text-sm font-semibold tabular-nums transition-all duration-150',
                isMine &&
                  'cursor-default border-success/50 bg-successSubtle text-success font-bold',
                isPaidOther &&
                  'spot-taken-pattern cursor-not-allowed border-error/40 text-error/80 line-through',
                isReservedOther &&
                  'spot-reserved-pattern cursor-not-allowed border-warning/45 text-warning/90',
                !isUnavailable &&
                  isSelected &&
                  'border-accent bg-accent text-white shadow-xs active:scale-95',
                !isUnavailable &&
                  !isSelected &&
                  !readOnly &&
                  !isAtMax &&
                  'border-border bg-surface text-textPrimary hover:border-accent hover:bg-accentSubtle/50 active:scale-95',
                !isUnavailable &&
                  !isSelected &&
                  readOnly &&
                  'cursor-default border-border bg-surface text-textPrimary',
                !isUnavailable &&
                  isAtMax &&
                  !readOnly &&
                  'cursor-not-allowed border-border bg-surface text-textSecondary opacity-40'
              )}
            >
              <span>{num}</span>
              {isMine && (
                <Star
                  className="absolute right-1 top-1 h-2.5 w-2.5 text-success fill-success"
                  aria-hidden="true"
                />
              )}
              {isPaidOther && (
                <Lock
                  className="absolute right-1 top-1 h-2.5 w-2.5 text-error/80"
                  aria-hidden="true"
                />
              )}
              {isReservedOther && (
                <Clock
                  className="absolute right-1 top-1 h-2.5 w-2.5 text-warning"
                  aria-hidden="true"
                />
              )}
              {isSelected && !isUnavailable && (
                <Check
                  className="absolute right-1 top-1 h-3 w-3"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Pagination for large raffles */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            className="focus-ring inline-flex min-h-tap items-center gap-1 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('spot.prev_page')}</span>
          </button>

          <span className="text-xs font-semibold text-textSecondary tabular-nums">
            {t('spot.range_label', { start: pageStart, end: pageEnd })} /{' '}
            {totalSpots.toLocaleString('en-US')}
          </span>

          <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            className="focus-ring inline-flex min-h-tap items-center gap-1 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
          >
            <span>{t('spot.next_page')}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {!readOnly && (
        <p className="text-xs text-textSecondary">
          {t('products.spots_picker_note')}
        </p>
      )}

      {/* Selected tickets stack */}
      {!readOnly && (
        <AnimatePresence mode="popLayout">
          {selectedSpots.length > 0 && (
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.2 }}
              className="space-y-2.5 rounded-xl border border-accent/25 bg-accentSubtle/40 p-4"
            >
              <div className="flex flex-wrap gap-2">
                {selectedSpots.map((spot) => (
                  <motion.button
                    key={spot}
                    type="button"
                    onClick={() => handleRemoveSpot(spot)}
                    initial={{ opacity: 0, x: 12, scale: 0.92 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    aria-label={`${t('common.close')} #${spot}`}
                    className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1 text-xs font-semibold text-accent shadow-xs tabular-nums hover:bg-errorSubtle hover:text-error"
                  >
                    <Ticket className="h-3 w-3" aria-hidden="true" />
                    <span>#{spot}</span>
                    <X className="h-3 w-3 opacity-70" aria-hidden="true" />
                  </motion.button>
                ))}
              </div>
              <p className="text-sm font-bold text-textPrimary tabular-nums">
                {t('checkout.calc_line', {
                  count: selectedSpots.length,
                  unit: formatCurrency(spotPrice, locale),
                  total: formatCurrency(totalAmount, locale),
                })}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
