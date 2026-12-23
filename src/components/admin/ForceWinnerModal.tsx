import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAdminUsers } from '@/hooks/queries/admin';
import { useForceWinner } from '@/hooks/queries/wins';
import { cn } from '@/lib/cn';
import { formatDisplayPhone } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

interface ForceWinnerModalProps {
  open: boolean;
  onClose: () => void;
  productId: number;
}

export function ForceWinnerModal({
  open,
  onClose,
  productId,
}: ForceWinnerModalProps) {
  const { t } = useTranslation();
  const addToast = useUiStore((s) => s.addToast);
  const usersQuery = useAdminUsers({ page: 1, page_size: 100 });
  const forceWinner = useForceWinner();

  const [query, setQuery] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);

  const users = useMemo(() => {
    const list = usersQuery.data?.items ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        (u.name ?? '').toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        String(u.id).includes(q)
    );
  }, [usersQuery.data, query]);

  const selectedUser = users.find((u) => u.id === selectedUserId);

  const handleSubmit = async () => {
    if (!selectedUserId) return;
    try {
      const res = await forceWinner.mutateAsync({
        productId,
        userId: selectedUserId,
      });
      const provider = res.notify_result?.sms_provider ?? 'unknown';
      if (provider === 'mock') {
        addToast(t('admin.winners.force_mock'), 'info');
      } else {
        const displayName =
          selectedUser?.name ||
          (selectedUser?.phone ? formatDisplayPhone(selectedUser.phone) : `#${selectedUserId}`);
        addToast(
          t('admin.winners.force_success', { name: displayName, provider }),
          'success'
        );
      }
      setSelectedUserId(null);
      setQuery('');
      onClose();
    } catch (err) {
      const apiErr = err as { status?: number; message?: string };
      addToast(apiErr?.message || t('errors.generic'), 'error');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('admin.winners.force_winner_title')}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={forceWinner.isPending}
            disabled={!selectedUserId}
            onClick={handleSubmit}
          >
            {t('admin.winners.force_winner_submit')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <p className="text-xs text-textSecondary">
          {t('admin.winners.force_winner_desc')}
        </p>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-textSecondary"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('admin.winners.force_winner_search')}
            aria-label={t('admin.winners.force_winner_search')}
            className="focus-ring min-h-tap w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-textPrimary placeholder:text-textSecondary/70"
          />
        </div>

        <div className="max-h-64 overflow-y-auto rounded-md border border-border divide-y divide-border">
          {usersQuery.isLoading && (
            <div className="p-3 space-y-2">
              <Skeleton className="h-10 w-full rounded" />
              <Skeleton className="h-10 w-full rounded" />
            </div>
          )}

          {!usersQuery.isLoading && users.length === 0 && (
            <p className="p-4 text-center text-xs text-textSecondary">
              {t('admin.winners.no_users_found')}
            </p>
          )}

          {!usersQuery.isLoading &&
            users.map((u) => {
              const active = selectedUserId === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setSelectedUserId(u.id)}
                  className={cn(
                    'focus-ring flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors',
                    active ? 'bg-accentSubtle/60' : 'hover:bg-surfaceMuted/60'
                  )}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-textPrimary">
                      {u.name || `User #${u.id}`}
                    </p>
                    <p className="text-xs text-textSecondary tabular-nums">
                      #{u.id} · {formatDisplayPhone(u.phone)}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-textSecondary tabular-nums">
                    {t('admin.users.entries_count', { count: u.paid_entries })}
                  </span>
                </button>
              );
            })}
        </div>
      </div>
    </Modal>
  );
}
