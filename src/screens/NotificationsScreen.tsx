import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadMoreFooter } from '@/components/ui/PaginationBar';
import { PullToRefresh } from '@/components/ui/PullToRefresh';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useDeleteNotification,
  useInfiniteNotifications,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
} from '@/hooks/queries/notifications';
import { cn } from '@/lib/cn';
import { formatRelativeTime } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { NotificationItem } from '@/types/api';

function resolveNotificationLink(item: NotificationItem): string | null {
  if (!item.ref_type) return null;
  switch (item.ref_type) {
    case 'wallet':
      return '/me/wallet';
    case 'refund':
      return '/me/entries?tab=refunds';
    case 'product':
      return item.ref_id ? `/products/${item.ref_id}` : '/';
    case 'draw':
      return item.ref_id ? `/verify/${item.ref_id}` : '/verify';
    case 'delivery':
      return item.ref_id ? `/me/wins/${item.ref_id}` : '/me/entries?tab=wins';
    default:
      return null;
  }
}

export function NotificationsScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const locale = useUiStore((s) => s.locale);
  const addToast = useUiStore((s) => s.addToast);

  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const listQuery = useInfiniteNotifications(filter === 'unread', 20);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();
  const deleteNotif = useDeleteNotification();

  const items = listQuery.data?.pages.flatMap((p) => p.items) ?? [];
  const totalCount = listQuery.data?.pages[0]?.total ?? items.length;
  const hasUnread = items.some((n) => !n.is_read);

  const handleOpen = async (item: NotificationItem) => {
    if (!item.is_read) {
      try {
        await markRead.mutateAsync(item.id);
      } catch {
        // Still allow navigation even if marking read transiently fails
      }
    }
    const target = resolveNotificationLink(item);
    if (target) {
      navigate(target);
    }
  };

  const handleMarkAll = async () => {
    try {
      const res = await markAllRead.mutateAsync();
      addToast(
        t('notifications.mark_all_done', { count: res.marked_read }),
        'success'
      );
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    try {
      await deleteNotif.mutateAsync(id);
      addToast(t('notifications.deleted'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  return (
    <AppShell
      title={t('notifications.title')}
      backTo="/me"
      rightAction={
        hasUnread ? (
          <Button
            variant="ghost"
            size="sm"
            loading={markAllRead.isPending}
            onClick={handleMarkAll}
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">
              {t('notifications.mark_all_read')}
            </span>
          </Button>
        ) : undefined
      }
    >
      <PullToRefresh onRefresh={async () => { await listQuery.refetch(); }}>
        <PageContainer className="mx-auto max-w-2xl">
          {/* Filter Tabs */}
          <div className="flex items-center justify-between gap-2">
            <div
              role="tablist"
              className="inline-grid grid-cols-2 gap-1 rounded-lg border border-border bg-surfaceMuted p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'all'}
                onClick={() => setFilter('all')}
                className={cn(
                  'focus-ring min-h-tap rounded-md px-4 py-1.5 text-sm font-medium transition-colors',
                  filter === 'all'
                    ? 'bg-surface text-textPrimary shadow-xs'
                    : 'text-textSecondary hover:text-textPrimary'
                )}
              >
                {t('notifications.filter_all')}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filter === 'unread'}
                onClick={() => setFilter('unread')}
                className={cn(
                  'focus-ring min-h-tap rounded-md px-4 py-1.5 text-sm font-medium transition-colors',
                  filter === 'unread'
                    ? 'bg-surface text-textPrimary shadow-xs'
                    : 'text-textSecondary hover:text-textPrimary'
                )}
              >
                {t('notifications.filter_unread')}
              </button>
            </div>

            {hasUnread && (
              <Button
                variant="ghost"
                size="sm"
                className="sm:hidden"
                loading={markAllRead.isPending}
                onClick={handleMarkAll}
              >
                {t('notifications.mark_all_read')}
              </Button>
            )}
          </div>

          {listQuery.isLoading && (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
              <Skeleton className="h-24 w-full rounded-lg" />
            </div>
          )}

          {listQuery.isError && (
            <ErrorState
              message={(listQuery.error as { message?: string })?.message}
              onRetry={() => listQuery.refetch()}
            />
          )}

          {!listQuery.isLoading && !listQuery.isError && items.length === 0 && (
            <EmptyState
              illustration={
                <Bell className="h-10 w-10 text-textSecondary" aria-hidden="true" />
              }
              title={t('notifications.empty_title')}
              body={t('notifications.empty_body')}
            />
          )}

          {!listQuery.isLoading && !listQuery.isError && items.length > 0 && (
            <div className="space-y-3">
              <div className="space-y-2.5">
                {items.map((item) => (
                  <Card
                    key={item.id}
                    className={cn(
                      'transition-shadow hover:shadow-md',
                      !item.is_read && 'border-accent/40 bg-accentSubtle/25'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2 p-4">
                      <button
                        type="button"
                        onClick={() => handleOpen(item)}
                        className="focus-ring min-w-0 flex-1 space-y-1 rounded-md text-left"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {!item.is_read && (
                            <Badge variant="accent">
                              {t('notifications.unread_badge')}
                            </Badge>
                          )}
                          <h3 className="text-sm font-bold text-textPrimary">
                            {item.title}
                          </h3>
                        </div>
                        <p className="text-sm text-textSecondary break-words">
                          {item.body}
                        </p>
                        <p className="text-xs text-textSecondary">
                          {formatRelativeTime(item.created_at, locale)}
                        </p>
                      </button>

                      <button
                        type="button"
                        aria-label={t('notifications.delete')}
                        onClick={(e) => handleDelete(e, item.id)}
                        className="focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-textSecondary hover:bg-errorSubtle hover:text-error"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </Card>
                ))}
              </div>

              <LoadMoreFooter
                hasMore={Boolean(listQuery.hasNextPage)}
                loading={listQuery.isFetchingNextPage}
                error={listQuery.isFetchNextPageError}
                shownCount={items.length}
                totalCount={totalCount}
                onLoadMore={() => void listQuery.fetchNextPage()}
                onRetry={() => void listQuery.fetchNextPage()}
              />
            </div>
          )}
        </PageContainer>
      </PullToRefresh>
    </AppShell>
  );
}
