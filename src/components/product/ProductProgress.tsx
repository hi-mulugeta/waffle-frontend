import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/lib/cn';

interface ProductProgressProps {
  spotsTotal: number | null;
  spotsTaken: number;
  spotsRemaining: number | null;
}

/**
 * Computes a clean next-milestone target for ticket-based (weighted/skill) raffles
 * where spots_total is null, so cards maintain consistent visual momentum.
 */
function getNextTicketMilestone(sold: number): number {
  const milestones = [50, 100, 250, 500, 1000, 2500, 5000];
  for (const m of milestones) {
    if (sold < m) return m;
  }
  return Math.ceil((sold + 1) / 1000) * 1000;
}

export function ProductProgress({
  spotsTotal,
  spotsTaken,
  spotsRemaining,
}: ProductProgressProps) {
  const { t } = useTranslation();
  const prevRemainingRef = useRef<number | null>(spotsRemaining);
  const [pulseKey, setPulseKey] = useState(0);

  useEffect(() => {
    if (
      prevRemainingRef.current !== null &&
      spotsRemaining !== null &&
      prevRemainingRef.current !== spotsRemaining
    ) {
      setPulseKey((k) => k + 1);
    }
    prevRemainingRef.current = spotsRemaining;
  }, [spotsRemaining]);

  if (spotsTotal === null) {
    const milestone = getNextTicketMilestone(spotsTaken);
    return (
      <div className="space-y-1.5">
        <ProgressBar value={spotsTaken} max={milestone} />
        <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
          <span className="font-medium text-textPrimary">
            {t('products.tickets_sold_progress', { count: spotsTaken })}
          </span>
          <span className="text-textSecondary">
            {t('products.tickets_milestone_hint', { target: milestone })}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <ProgressBar value={spotsTaken} max={spotsTotal} />
      <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
        <span className="text-textSecondary">
          {t('products.spots_taken', { taken: spotsTaken, total: spotsTotal })}
        </span>
        <span
          key={pulseKey}
          className={cn(
            'rounded-sm px-1 font-semibold text-accent transition-colors',
            pulseKey > 0 && 'bg-accentSubtle animate-spot-pulse'
          )}
        >
          {t('products.spots_remaining', { count: spotsRemaining ?? 0 })}
        </span>
      </div>
    </div>
  );
}
