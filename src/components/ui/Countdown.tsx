import { Clock } from 'lucide-react';
import { useHumanizedCountdown } from '@/hooks/useHumanizedCountdown';
import { cn } from '@/lib/cn';

interface CountdownProps {
  target: string | number | null | undefined;
  showIcon?: boolean;
  className?: string;
}

export function Countdown({
  target,
  showIcon = true,
  className,
}: CountdownProps) {
  const { text, urgency } = useHumanizedCountdown(target);

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-semibold tabular-nums',
        urgency === 'expired' && 'text-textSecondary',
        urgency === 'calm' && 'text-textSecondary',
        urgency === 'soon' && 'text-warning',
        urgency === 'urgent' && 'text-warning animate-spot-pulse',
        className
      )}
    >
      {showIcon && <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{text}</span>
    </span>
  );
}
