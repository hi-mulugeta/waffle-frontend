import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { JebenaIcon } from './Spinner';

interface PullToRefreshProps {
  onRefresh: () => Promise<unknown>;
  children: ReactNode;
}

const THRESHOLD = 64;

export function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const { t } = useTranslation();
  const startYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY <= 0 && !refreshing) {
      startYRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startYRef.current === null || refreshing) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) {
      setPullDistance(Math.min(delta * 0.55, 88));
    }
  };

  const handleTouchEnd = async () => {
    if (startYRef.current === null) return;
    startYRef.current = null;
    if (pullDistance >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPullDistance(THRESHOLD);
      try {
        await onRefresh();
      } finally {
        setRefreshing(false);
        setPullDistance(0);
      }
    } else {
      setPullDistance(0);
    }
  };

  const showIndicator = pullDistance > 8 || refreshing;

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {showIndicator && (
        <div
          className="flex flex-col items-center justify-center overflow-hidden transition-all duration-150"
          style={{ height: `${refreshing ? 56 : pullDistance}px` }}
          aria-live="polite"
        >
          <JebenaIcon steaming={refreshing} className="h-8 w-8" />
          <span className="text-xs text-textSecondary">
            {refreshing
              ? t('products.refreshing')
              : t('products.pull_to_refresh')}
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
