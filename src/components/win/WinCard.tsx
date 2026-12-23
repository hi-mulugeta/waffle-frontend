import { AlertTriangle, ChevronRight, Trophy } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Countdown } from '@/components/ui/Countdown';
import { useCountdown } from '@/hooks/useCountdown';
import { formatDate, statusToBadgeVariant } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { MyWinItem } from '@/types/api';
import { ClaimButton } from './ClaimButton';

interface WinCardProps {
  win: MyWinItem;
}

export function WinCard({ win }: WinCardProps) {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const { isUnderTwoDays } = useCountdown(win.claim_deadline);

  const isUnclaimed = win.claim_status === 'unclaimed';
  const showExpiryBanner = isUnclaimed && isUnderTwoDays;

  return (
    <Card className="border-gold/50">
      <div className="relative bg-goldSubtle px-4 py-2 flex items-center justify-between gap-2 border-b border-gold/25">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold">
          <Trophy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('wins.winner_ribbon')}</span>
        </span>
        <Badge
          variant={statusToBadgeVariant(win.claim_status)}
          className={isUnclaimed ? 'animate-spot-pulse' : undefined}
        >
          {t(`wins.claim_status.${win.claim_status}`)}
        </Badge>
      </div>

      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h3 className="text-lg font-semibold text-textPrimary truncate">
              {win.product_title}
            </h3>
            <p className="text-xs text-textSecondary tabular-nums">
              {t('draw.winner_spot', { id: win.winning_spot_id })} ·{' '}
              {formatDate(win.drawn_at, locale)}
            </p>
          </div>
          <Link
            to={`/me/wins/${win.product_id}`}
            aria-label={t('wins.view_details')}
            className="focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-textSecondary hover:bg-surfaceMuted"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        </div>

        {showExpiryBanner && (
          <div className="flex items-center gap-2 rounded-md bg-warning/10 px-3 py-2 text-xs font-medium text-warning">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('wins.expiry_warning')}</span>
          </div>
        )}

        {isUnclaimed && (
          <div className="flex items-center justify-between text-xs text-textSecondary">
            <span>{t('wins.claim_deadline')}</span>
            <Countdown target={win.claim_deadline} />
          </div>
        )}

        {win.delivery_status && win.claim_status === 'claimed' && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-textSecondary">{t('delivery.title')}</span>
            <Badge variant={statusToBadgeVariant(win.delivery_status)}>
              {t(`delivery.status.${win.delivery_status}`)}
            </Badge>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          {isUnclaimed ? (
            <ClaimButton productId={win.product_id} size="md" pulse />
          ) : (
            <Link
              to={`/me/wins/${win.product_id}`}
              className="focus-ring inline-flex w-full min-h-tap items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium text-textPrimary hover:bg-surfaceMuted"
            >
              {t('wins.view_details')}
            </Link>
          )}
        </div>
      </div>
    </Card>
  );
}
