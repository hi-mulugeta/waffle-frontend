import { Ban, Pencil, RotateCcw, ShieldCheck, Trash2, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { ForceWinnerModal } from '@/components/admin/ForceWinnerModal';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { MarkdownEditor } from '@/components/ui/MarkdownEditor';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDelivery, useUpsertDelivery } from '@/hooks/queries/delivery';
import { useCloseProduct, useDraw, useRunDraw } from '@/hooks/queries/draw';
import { useMockConfirm } from '@/hooks/queries/payments';
import {
  useActivateProduct,
  useDeleteProduct,
  useProduct,
  useReactivateProduct,
  useUpdateProduct,
} from '@/hooks/queries/products';
import { useCancelWithRefund } from '@/hooks/queries/wallet';
import { useNotifyWinner, useRedraw } from '@/hooks/queries/wins';
import { formatCurrency, formatDate, statusToBadgeVariant } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { DeliveryStatus, UpdateProductPayload } from '@/types/api';

function toLocalDatetimeValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AdminProductManage() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const addToast = useUiStore((s) => s.addToast);

  const productQuery = useProduct(productId);
  const product = productQuery.data;
  const isDrawnOrDelivered =
    product?.status === 'drawn' || product?.status === 'delivered';

  const drawQuery = useDraw(productId, Boolean(product && isDrawnOrDelivered));
  const deliveryQuery = useDelivery(
    productId,
    Boolean(product && isDrawnOrDelivered)
  );

  const activateProduct = useActivateProduct();
  const deleteProduct = useDeleteProduct();
  const cancelWithRefund = useCancelWithRefund(productId);
  const reactivateProduct = useReactivateProduct();
  const updateProduct = useUpdateProduct(productId);
  const closeProduct = useCloseProduct();
  const runDraw = useRunDraw();
  const notifyWinner = useNotifyWinner();
  const redraw = useRedraw();
  const upsertDelivery = useUpsertDelivery(productId);
  const mockConfirm = useMockConfirm();

  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [confirmDrawOpen, setConfirmDrawOpen] = useState(false);
  const [confirmRedrawOpen, setConfirmRedrawOpen] = useState(false);
  const [confirmCancelRefundOpen, setConfirmCancelRefundOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [forceWinnerOpen, setForceWinnerOpen] = useState(false);
  const [reactivateOpen, setReactivateOpen] = useState(false);
  const [reactivateEndAt, setReactivateEndAt] = useState(() =>
    toLocalDatetimeValue(new Date(Date.now() + 7 * 86400_000).toISOString())
  );

  // Edit details modal (safe mutable fields only)
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editEndAt, setEditEndAt] = useState('');

  const [deliveryStatus, setDeliveryStatus] = useState<DeliveryStatus>('scheduled');
  const [deliveryCity, setDeliveryCity] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPhone, setDeliveryPhone] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');

  const [devPaymentId, setDevPaymentId] = useState('');

  if (productQuery.isLoading) {
    return (
      <AppShell title={t('admin.products.manage')} backTo="/admin">
        <PageContainer>
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-12 w-full rounded-md" />
        </PageContainer>
      </AppShell>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <AppShell title={t('admin.products.manage')} backTo="/admin">
        <ErrorState
          message={(productQuery.error as { message?: string })?.message}
          onRetry={() => productQuery.refetch()}
        />
      </AppShell>
    );
  }

  const editLocked =
    product.status === 'closed' ||
    product.status === 'cancelled' ||
    product.status === 'drawn' ||
    product.status === 'delivered';

  const canCancelRefund =
    product.status === 'closed' && !product.draw && !product.refunded_at;

  const canDelete =
    (product.status === 'draft' || product.status === 'closed') &&
    product.spots_taken === 0;

  const handleCancelRefund = async () => {
    setConfirmCancelRefundOpen(false);
    try {
      const res = await cancelWithRefund.mutateAsync();
      addToast(
        t('admin.products.cancel_refund_success', {
          count: res.refunded_count,
          total: formatCurrency(res.total_refunded, locale),
        }),
        'success'
      );
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleDelete = async () => {
    setConfirmDeleteOpen(false);
    try {
      await deleteProduct.mutateAsync(productId);
      addToast(t('admin.products.delete_success'), 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const openEditModal = () => {
    setEditTitle(product.title);
    setEditDescription(product.description ?? '');
    setEditImageUrl(product.image_url ?? '');
    setEditEndAt(toLocalDatetimeValue(product.end_at));
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: UpdateProductPayload = {};

    if (editTitle.trim() && editTitle.trim() !== product.title) {
      payload.title = editTitle.trim();
    }
    if (editDescription.trim() !== (product.description ?? '').trim()) {
      payload.description = editDescription.trim();
    }
    if (editImageUrl.trim() !== (product.image_url ?? '').trim()) {
      payload.image_url = editImageUrl.trim() || null;
    }
    const originalLocal = toLocalDatetimeValue(product.end_at);
    if (editEndAt && editEndAt !== originalLocal) {
      payload.end_at = new Date(editEndAt).toISOString();
    }

    if (Object.keys(payload).length === 0) {
      setEditOpen(false);
      return;
    }

    try {
      await updateProduct.mutateAsync(payload);
      addToast(t('admin.products.edit_success'), 'success');
      setEditOpen(false);
    } catch (err) {
      addToast(
        (err as { message?: string })?.message || t('errors.generic'),
        'error'
      );
    }
  };

  const handleReactivate = async () => {
    setReactivateOpen(false);
    try {
      const relisted = await reactivateProduct.mutateAsync({
        id: productId,
        payload: {
          end_at: reactivateEndAt
            ? new Date(reactivateEndAt).toISOString()
            : undefined,
          activate: true,
        },
      });
      addToast(t('admin.products.reactivate_success'), 'success');
      navigate(`/admin/products/${relisted.id}`);
    } catch (err) {
      addToast(
        (err as { message?: string })?.message || t('errors.generic'),
        'error'
      );
    }
  };

  const handleActivate = async () => {
    try {
      await activateProduct.mutateAsync(productId);
      addToast(t('admin.products.form.activated'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleClose = async () => {
    setConfirmCloseOpen(false);
    try {
      await closeProduct.mutateAsync(productId);
      addToast(t('admin.products.form.closed'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleRunDraw = async () => {
    setConfirmDrawOpen(false);
    try {
      await runDraw.mutateAsync(productId);
      navigate(`/products/${productId}/draw`);
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const isNotified = Boolean(drawQuery.data?.notified_at);
  const isClaimed = Boolean(drawQuery.data?.claimed_at);

  const handleNotify = async (force: boolean) => {
    try {
      const res = await notifyWinner.mutateAsync({ productId, force });
      const provider = res.sms_provider ?? '';
      if (provider === 'mock') {
        addToast(t('admin.winners.force_mock'), 'info');
      } else if (res.resent && res.sms_sent) {
        addToast(t('admin.winners.resend_success', { provider: provider || 'SMS' }), 'success');
      } else if (res.resent && !res.sms_sent) {
        addToast(t('admin.winners.resend_not_confirmed'), 'warning');
      } else if (!res.resent && res.already_notified) {
        addToast(t('admin.winners.resend_already'), 'info');
      } else if (res.sms_sent) {
        addToast(t('admin.winners.notify_success'), 'success');
      } else {
        addToast(t('admin.winners.notify_failed'), 'warning');
      }
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
      void drawQuery.refetch();
    }
  };

  const handleRedraw = async () => {
    setConfirmRedrawOpen(false);
    try {
      await redraw.mutateAsync(productId);
      addToast(t('admin.winners.redraw_success'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleDeliveryUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await upsertDelivery.mutateAsync({
        status: deliveryStatus,
        city: deliveryCity || undefined,
        address: deliveryAddress || undefined,
        phone: deliveryPhone || undefined,
        notes: deliveryNotes || undefined,
      });
      addToast(t('admin.delivery.updated'), 'success');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  const handleDevMarkPaid = async () => {
    const pid = Number(devPaymentId);
    if (!Number.isFinite(pid) || pid <= 0) return;
    try {
      await mockConfirm.mutateAsync(pid);
      addToast(t('admin.dev.marked_paid'), 'success');
      setDevPaymentId('');
    } catch (err) {
      addToast((err as { message?: string })?.message || t('errors.generic'), 'error');
    }
  };

  return (
    <AppShell title={product.title} backTo="/admin">
      <PageContainer>
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.products'), to: '/admin' },
            { label: product.title },
          ]}
        />
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Badge variant={statusToBadgeVariant(product.status)}>
              {t(`products.status.${product.status}`)}
            </Badge>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-textSecondary">
                {t(`products.rule.${product.draw_rule}`)}
              </span>
              <span title={editLocked ? t('admin.products.edit_locked') : undefined}>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={editLocked}
                  onClick={openEditModal}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('admin.products.edit')}</span>
                </Button>
              </span>
            </div>
          </div>
          {editLocked && (
            <p className="text-xs text-textSecondary">
              {t('admin.products.edit_locked')}
            </p>
          )}
          <h2 className="text-xl font-bold text-textPrimary">{product.title}</h2>
          <dl className="grid grid-cols-2 gap-2 text-sm tabular-nums">
            <div className="rounded-md bg-background p-3">
              <dt className="text-xs text-textSecondary">
                {t('admin.products.form.retail_value')}
              </dt>
              <dd className="font-semibold text-textPrimary">
                {formatCurrency(product.retail_value, locale)}
              </dd>
            </div>
            <div className="rounded-md bg-background p-3">
              <dt className="text-xs text-textSecondary">
                {t('wins.total_entries')}
              </dt>
              <dd className="font-semibold text-textPrimary">
                {product.spots_total
                  ? `${product.spots_taken}/${product.spots_total}`
                  : product.spots_taken}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Contextual Status Actions */}
        <Section title={t('admin.products.manage')}>
          <div className="space-y-2">
            {product.status === 'draft' && (
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={activateProduct.isPending}
                onClick={handleActivate}
              >
                {t('admin.products.activate')}
              </Button>
            )}

            {product.status === 'active' && (
              <Button
                variant="primary"
                size="lg"
                fullWidth
                loading={closeProduct.isPending}
                onClick={() => setConfirmCloseOpen(true)}
              >
                {t('admin.products.close')}
              </Button>
            )}

            {product.status === 'closed' && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={runDraw.isPending}
                    onClick={() => setConfirmDrawOpen(true)}
                  >
                    {t('admin.products.draw')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    fullWidth
                    loading={reactivateProduct.isPending}
                    onClick={() => setReactivateOpen(true)}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>{t('admin.products.reactivate')}</span>
                  </Button>
                </div>

                {canCancelRefund && (
                  <Button
                    variant="secondary"
                    size="md"
                    fullWidth
                    loading={cancelWithRefund.isPending}
                    onClick={() => setConfirmCancelRefundOpen(true)}
                  >
                    <Ban className="h-4 w-4 text-warning" aria-hidden="true" />
                    <span>{t('admin.products.cancel_refund')}</span>
                  </Button>
                )}
              </div>
            )}

            {product.status === 'cancelled' && (
              <div className="space-y-2">
                <div className="rounded-lg border border-border bg-surfaceMuted p-3 text-xs text-textSecondary space-y-1">
                  <p className="font-semibold text-textPrimary">
                    {t('products.cancelled_title')}
                  </p>
                  {product.refunded_at && (
                    <p>
                      {t('products.cancelled_refunded_at', {
                        date: formatDate(product.refunded_at, locale, true),
                      })}
                    </p>
                  )}
                </div>
                <Link
                  to={`/admin/refunds?product_id=${productId}`}
                  className="focus-ring flex min-h-tap w-full items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-semibold text-accent hover:bg-surfaceMuted"
                >
                  {t('admin.products.view_refunds')}
                </Link>
              </div>
            )}

            {canDelete && (
              <Button
                variant="ghost"
                size="sm"
                fullWidth
                className="text-error hover:bg-errorSubtle/60"
                loading={deleteProduct.isPending}
                onClick={() => setConfirmDeleteOpen(true)}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{t('admin.products.delete')}</span>
              </Button>
            )}

            {isDrawnOrDelivered && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {isClaimed && (
                    <Badge variant="success">{t('admin.winners.claimed_badge')}</Badge>
                  )}
                  {isNotified && !isClaimed && (
                    <Badge variant="success">{t('admin.winners.notified_badge')}</Badge>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <span
                    title={isClaimed ? t('admin.winners.resend_claimed') : undefined}
                    className="block"
                  >
                    <Button
                      variant="primary"
                      size="md"
                      fullWidth
                      disabled={isClaimed}
                      loading={notifyWinner.isPending}
                      onClick={() => handleNotify(isNotified)}
                    >
                      {isNotified ? t('admin.winners.resend') : t('admin.winners.notify')}
                    </Button>
                  </span>
                  <Button
                    variant="secondary"
                    size="md"
                    loading={redraw.isPending}
                    onClick={() => setConfirmRedrawOpen(true)}
                  >
                    {t('admin.winners.redraw')}
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    loading={reactivateProduct.isPending}
                    onClick={() => setReactivateOpen(true)}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>{t('admin.products.reactivate')}</span>
                  </Button>
                </div>

                {import.meta.env.DEV && (
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => setForceWinnerOpen(true)}
                  >
                    <UserCheck className="h-4 w-4 text-warning" aria-hidden="true" />
                    <span>{t('admin.winners.force_winner')}</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        </Section>

        {/* Draw Result */}
        {isDrawnOrDelivered && drawQuery.data && (
          <Section title={t('draw.title')}>
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-textSecondary">
                  {t('draw.verify.published_winner')}
                </span>
                <span className="font-bold text-textPrimary tabular-nums">
                  {t('draw.winner_user', { id: drawQuery.data.winner_user_id })}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-textSecondary">
                  {t('draw.verify.drawn_at')}
                </span>
                <span className="text-xs text-textPrimary">
                  {formatDate(drawQuery.data.drawn_at, locale, true)}
                </span>
              </div>
              <Link
                to={`/products/${productId}/verify`}
                className="focus-ring flex min-h-tap w-full items-center justify-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-textPrimary hover:bg-surfaceMuted"
              >
                <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                <span>{t('draw.verify.title')}</span>
              </Link>
            </Card>
          </Section>
        )}

        {/* Delivery Upsert */}
        {isDrawnOrDelivered && (
          <Section title={t('admin.delivery.title')}>
            <Card className="p-4">
              {deliveryQuery.data && (
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="text-textSecondary">{t('delivery.title')}</span>
                  <Badge variant={statusToBadgeVariant(deliveryQuery.data.status)}>
                    {t(`delivery.status.${deliveryQuery.data.status}`)}
                  </Badge>
                </div>
              )}
              <form onSubmit={handleDeliveryUpdate} className="space-y-3">
                <select
                  value={deliveryStatus}
                  onChange={(e) =>
                    setDeliveryStatus(e.target.value as DeliveryStatus)
                  }
                  className="focus-ring w-full min-h-tap rounded-md border border-border bg-surface px-4 py-3 text-base text-textPrimary"
                >
                  <option value="pending">{t('delivery.status.pending')}</option>
                  <option value="scheduled">
                    {t('delivery.status.scheduled')}
                  </option>
                  <option value="delivered">
                    {t('delivery.status.delivered')}
                  </option>
                  <option value="failed">{t('delivery.status.failed')}</option>
                </select>
                <Input
                  placeholder={t('delivery.city')}
                  value={deliveryCity}
                  onChange={(e) => setDeliveryCity(e.target.value)}
                />
                <Input
                  placeholder={t('delivery.address')}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                />
                <Input
                  placeholder={t('delivery.phone')}
                  value={deliveryPhone}
                  onChange={(e) => setDeliveryPhone(e.target.value)}
                />
                <Input
                  placeholder={t('admin.delivery.notes_placeholder')}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="secondary"
                  fullWidth
                  loading={upsertDelivery.isPending}
                >
                  {t('admin.delivery.update_btn')}
                </Button>
              </form>
            </Card>
          </Section>
        )}

        {/* Dev-only Mock Payment Confirm */}
        {import.meta.env.DEV && (
          <Section title={t('admin.dev.title')}>
            <Card className="p-4 space-y-3 border-dashed border-warning/50">
              <Input
                type="number"
                label={t('admin.dev.payment_id_label')}
                value={devPaymentId}
                onChange={(e) => setDevPaymentId(e.target.value)}
                placeholder="9"
              />
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                loading={mockConfirm.isPending}
                disabled={!devPaymentId}
                onClick={handleDevMarkPaid}
              >
                {t('admin.dev.mark_paid')}
              </Button>
            </Card>
          </Section>
        )}
      </PageContainer>

      <Modal
        open={confirmCloseOpen}
        onClose={() => setConfirmCloseOpen(false)}
        title={t('admin.products.close_confirm_title')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmCloseOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleClose}>
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-textSecondary">
          {t('admin.products.close_confirm_body')}
        </p>
      </Modal>

      <Modal
        open={confirmDrawOpen}
        onClose={() => setConfirmDrawOpen(false)}
        title={t('admin.products.draw_confirm_title')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDrawOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleRunDraw}>
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-textSecondary">
          {t('admin.products.draw_confirm_body')}
        </p>
      </Modal>

      <Modal
        open={confirmRedrawOpen}
        onClose={() => setConfirmRedrawOpen(false)}
        title={t('admin.winners.redraw_confirm_title')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmRedrawOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleRedraw}>
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-textSecondary">
          {t('admin.winners.redraw_confirm_body')}
        </p>
      </Modal>

      <Modal
        open={reactivateOpen}
        onClose={() => setReactivateOpen(false)}
        title={t('admin.products.reactivate_title')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setReactivateOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={reactivateProduct.isPending}
              onClick={handleReactivate}
            >
              {t('admin.products.reactivate')}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm text-textSecondary">
            {t('admin.products.reactivate_body')}
          </p>
          <Input
            type="datetime-local"
            label={t('admin.products.edit_end_at')}
            value={reactivateEndAt}
            onChange={(e) => setReactivateEndAt(e.target.value)}
          />
        </div>
      </Modal>

      {/* Edit Safe Fields Modal */}
      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={t('admin.products.edit')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setEditOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              form="edit-product-safe-form"
              variant="primary"
              size="sm"
              loading={updateProduct.isPending}
            >
              {t('admin.products.form.save_edit')}
            </Button>
          </>
        }
      >
        <form
          id="edit-product-safe-form"
          onSubmit={handleSaveEdit}
          className="space-y-4"
        >
          <Input
            label={t('admin.products.edit_title')}
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            required
          />
          <MarkdownEditor
            id="edit-prod-desc"
            label={t('admin.products.markdown_label')}
            value={editDescription}
            onChange={setEditDescription}
            rows={5}
            maxLength={1000}
          />
          <Input
            type="url"
            label={t('admin.products.edit_image')}
            value={editImageUrl}
            onChange={(e) => setEditImageUrl(e.target.value)}
          />
          <Input
            type="datetime-local"
            label={t('admin.products.edit_end_at')}
            value={editEndAt}
            onChange={(e) => setEditEndAt(e.target.value)}
          />
        </form>
      </Modal>

      <Modal
        open={confirmCancelRefundOpen}
        onClose={() => setConfirmCancelRefundOpen(false)}
        title={t('admin.products.cancel_refund_title')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmCancelRefundOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={cancelWithRefund.isPending}
              onClick={handleCancelRefund}
            >
              {t('admin.products.cancel_refund_confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-textSecondary">
          {t('admin.products.cancel_refund_body')}
        </p>
      </Modal>

      <Modal
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={t('admin.products.delete_title')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setConfirmDeleteOpen(false)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={deleteProduct.isPending}
              onClick={handleDelete}
            >
              {t('admin.products.delete_confirm')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-textSecondary">
          {t('admin.products.delete_body')}
        </p>
      </Modal>

      {import.meta.env.DEV && (
        <ForceWinnerModal
          open={forceWinnerOpen}
          onClose={() => setForceWinnerOpen(false)}
          productId={productId}
        />
      )}
    </AppShell>
  );
}
