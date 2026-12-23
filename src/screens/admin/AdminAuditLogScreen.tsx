import {
  ChevronDown,
  ChevronUp,
  FileSearch,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { NumberedPagination } from '@/components/ui/PaginationBar';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuditLog } from '@/hooks/queries/admin';
import { formatDate, type BadgeVariant } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { AuditAction } from '@/types/api';

const AUDIT_ACTIONS: AuditAction[] = [
  'freeze_wallet',
  'unfreeze_wallet',
  'credit_wallet',
  'debit_wallet',
  'cancel_refund',
  'notify_winner',
  'redraw',
  'delivery_upsert',
  'product_create',
  'product_activate',
  'product_close',
  'product_draw',
  'product_update',
  'testimonial_create',
  'testimonial_update',
  'testimonial_delete',
];

const ENTITY_TYPES = ['wallet', 'product', 'draw', 'refund', 'delivery', 'testimonial'];

function auditActionVariant(action: string): BadgeVariant {
  if (action === 'cancel_refund' || action === 'redraw') return 'warning';
  if (action.includes('wallet')) return 'accent';
  return 'neutral';
}

export function AdminAuditLogScreen() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);

  const [action, setAction] = useState('');
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const query = useAuditLog({
    action: action || undefined,
    entity_type: entityType || undefined,
    page,
    page_size: 30,
  });

  const items = query.data?.items ?? [];
  const totalPages = Math.max(
    1,
    Math.ceil((query.data?.total ?? 0) / (query.data?.page_size ?? 30))
  );

  return (
    <AppShell title={t('admin.audit.title')} backTo="/admin">
      <PageContainer className="mx-auto max-w-4xl">
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.audit_log') },
          ]}
        />
        <Card className="p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <select
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.audit.filter_action')}
              className="focus-ring min-h-tap rounded-md border border-border bg-surface px-3 text-sm text-textPrimary"
            >
              <option value="">{t('admin.audit.all_actions')}</option>
              {AUDIT_ACTIONS.map((a) => (
                <option key={a} value={a}>
                  {t(`admin.audit.action.${a}`)}
                </option>
              ))}
            </select>

            <select
              value={entityType}
              onChange={(e) => {
                setEntityType(e.target.value);
                setPage(1);
              }}
              aria-label={t('admin.audit.filter_entity')}
              className="focus-ring min-h-tap rounded-md border border-border bg-surface px-3 text-sm text-textPrimary"
            >
              <option value="">{t('admin.audit.all_entities')}</option>
              {ENTITY_TYPES.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {query.isLoading && (
          <div className="space-y-3">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        )}

        {query.isError && (
          <ErrorState
            message={(query.error as { message?: string })?.message}
            onRetry={() => query.refetch()}
          />
        )}

        {!query.isLoading && !query.isError && items.length === 0 && (
          <EmptyState
            illustration={
              <FileSearch className="h-10 w-10 text-textSecondary" aria-hidden="true" />
            }
            title={t('admin.audit.empty')}
            body=""
          />
        )}

        {!query.isLoading && !query.isError && items.length > 0 && (
          <div className="space-y-4">
            <Card className="divide-y divide-border overflow-hidden">
              {items.map((item) => {
                const isOpen = expandedId === item.id;
                const hasPayload =
                  item.payload && Object.keys(item.payload).length > 0;
                return (
                  <div key={item.id} className="p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={auditActionVariant(item.action)}>
                            {t(`admin.audit.action.${item.action}`, {
                              defaultValue: item.action,
                            })}
                          </Badge>
                          <span className="text-xs text-textSecondary tabular-nums">
                            {item.entity_type}
                            {item.entity_id !== null ? ` #${item.entity_id}` : ''}
                          </span>
                        </div>
                        <p className="text-xs text-textSecondary">
                          {item.actor_name ||
                            item.actor_phone ||
                            (item.actor_id
                              ? `#${item.actor_id}`
                              : t('admin.audit.system_actor'))}{' '}
                          · {formatDate(item.created_at, locale, true)}
                        </p>
                      </div>

                      {hasPayload && (
                        <button
                          type="button"
                          onClick={() => setExpandedId(isOpen ? null : item.id)}
                          className="focus-ring inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted"
                        >
                          <span>
                            {isOpen
                              ? t('admin.audit.hide_payload')
                              : t('admin.audit.show_payload')}
                          </span>
                          {isOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>

                    {isOpen && hasPayload && (
                      <pre className="max-h-60 overflow-auto rounded-md border border-border bg-background p-3 text-xs font-mono text-textPrimary">
                        {JSON.stringify(item.payload, null, 2)}
                      </pre>
                    )}
                  </div>
                );
              })}
            </Card>

            <NumberedPagination
              page={page}
              totalPages={totalPages}
              totalItems={query.data?.total ?? items.length}
              shownCount={items.length}
              onPageChange={setPage}
            />
          </div>
        )}
      </PageContainer>
    </AppShell>
  );
}
