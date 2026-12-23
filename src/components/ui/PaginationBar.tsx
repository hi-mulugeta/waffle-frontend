import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';

interface NumberedPaginationProps {
  page: number;
  totalPages: number;
  totalItems?: number;
  shownCount?: number;
  onPageChange: (page: number) => void;
}

/**
 * Option B — Numbered pagination for admin tables.
 */
export function NumberedPagination({
  page,
  totalPages,
  totalItems,
  shownCount,
  onPageChange,
}: NumberedPaginationProps) {
  const { t } = useTranslation();

  if (totalPages <= 1 && !totalItems) return null;

  return (
    <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-xs font-medium text-textSecondary tabular-nums">
        {totalItems !== undefined && shownCount !== undefined
          ? t('pagination.showing', { shown: shownCount, total: totalItems })
          : t('pagination.page_of', { page, total: totalPages })}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t('pagination.prev')}</span>
          </Button>
          <span className="px-2 text-xs font-semibold text-textSecondary tabular-nums">
            {t('pagination.page_of', { page, total: totalPages })}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          >
            <span>{t('pagination.next')}</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      )}
    </div>
  );
}

interface LoadMoreFooterProps {
  hasMore: boolean;
  loading?: boolean;
  error?: boolean;
  shownCount: number;
  totalCount?: number;
  onLoadMore: () => void;
  onRetry?: () => void;
}

/**
 * Option A — "Load more" button footer for user-facing lists.
 */
export function LoadMoreFooter({
  hasMore,
  loading = false,
  error = false,
  shownCount,
  totalCount,
  onLoadMore,
  onRetry,
}: LoadMoreFooterProps) {
  const { t } = useTranslation();

  if (!hasMore && !error && totalCount === undefined) return null;

  return (
    <div className="flex flex-col items-center gap-2 pt-3">
      {totalCount !== undefined && totalCount > 0 && (
        <p className="text-xs font-medium text-textSecondary tabular-nums">
          {t('pagination.showing', { shown: shownCount, total: totalCount })}
        </p>
      )}
      {error && onRetry ? (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t('pagination.retry')}
        </Button>
      ) : hasMore ? (
        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          onClick={onLoadMore}
        >
          {loading ? t('pagination.loading_more') : t('pagination.load_more')}
        </Button>
      ) : null}
    </div>
  );
}

export function SearchIconDecor() {
  return <Search className="h-4 w-4" aria-hidden="true" />;
}
