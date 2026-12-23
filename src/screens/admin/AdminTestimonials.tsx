import {
  ChevronLeft,
  ChevronRight,
  MessageSquareQuote,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { TestimonialCard } from '@/components/testimonial/TestimonialCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/Skeleton';
import { useDraw } from '@/hooks/queries/draw';
import { useProducts } from '@/hooks/queries/products';
import {
  useCreateTestimonial,
  useDeleteTestimonial,
  useTestimonials,
  useUpdateTestimonial,
} from '@/hooks/queries/testimonials';
import { useUiStore } from '@/stores/ui';
import type { Testimonial } from '@/types/api';

export function AdminTestimonials() {
  const { t } = useTranslation();
  const addToast = useUiStore((s) => s.addToast);

  const testimonialsQuery = useTestimonials();
  const drawnQuery = useProducts({ status: 'drawn', page_size: 100 });
  const deliveredQuery = useProducts({ status: 'delivered', page_size: 100 });

  const eligibleProducts = [
    ...(drawnQuery.data?.items ?? []),
    ...(deliveredQuery.data?.items ?? []),
  ];

  const createMutation = useCreateTestimonial();
  const updateMutation = useUpdateTestimonial();
  const deleteMutation = useDeleteTestimonial();

  const [editing, setEditing] = useState<Testimonial | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Testimonial | null>(null);

  const [productId, setProductId] = useState<string>('');
  const [winnerUserId, setWinnerUserId] = useState<string>('');
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [quote, setQuote] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [productImageUrl, setProductImageUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const selectedProductIdNum = Number(productId) || 0;
  const drawQuery = useDraw(selectedProductIdNum, Boolean(selectedProductIdNum && !editing));

  useEffect(() => {
    if (!editing && drawQuery.data?.winner_user_id) {
      setWinnerUserId(String(drawQuery.data.winner_user_id));
    }
  }, [drawQuery.data?.winner_user_id, editing]);

  const resetForm = () => {
    setEditing(null);
    setProductId('');
    setWinnerUserId('');
    setDisplayName('');
    setCity('');
    setQuote('');
    setPhotoUrl('');
    setProductImageUrl('');
    setIsPublished(true);
  };

  const startEdit = (item: Testimonial) => {
    setEditing(item);
    setProductId(String(item.product_id));
    setWinnerUserId(String(item.winner_user_id));
    setDisplayName(item.display_name);
    setCity(item.city ?? '');
    setQuote(item.quote);
    setPhotoUrl(item.photo_url ?? '');
    setProductImageUrl(item.product_image_url ?? '');
    setIsPublished(item.is_published);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim() || !quote.trim()) return;

    try {
      if (editing) {
        await updateMutation.mutateAsync({
          id: editing.id,
          payload: {
            display_name: displayName.trim(),
            city: city.trim() || null,
            quote: quote.trim(),
            photo_url: photoUrl.trim() || null,
            product_image_url: productImageUrl.trim() || null,
            is_published: isPublished,
          },
        });
        addToast(t('testimonials.admin.updated'), 'success');
      } else {
        const pid = Number(productId);
        const wid = Number(winnerUserId);
        if (!pid || !wid) return;
        await createMutation.mutateAsync({
          product_id: pid,
          winner_user_id: wid,
          display_name: displayName.trim(),
          city: city.trim() || null,
          quote: quote.trim(),
          photo_url: photoUrl.trim() || null,
          product_image_url: productImageUrl.trim() || null,
          is_published: isPublished,
        });
        addToast(t('testimonials.admin.created'), 'success');
      }
      resetForm();
    } catch (err) {
      addToast(
        (err as { message?: string })?.message || t('errors.generic'),
        'error'
      );
    }
  };

  const handleTogglePublished = async (item: Testimonial) => {
    try {
      await updateMutation.mutateAsync({
        id: item.id,
        payload: { is_published: !item.is_published },
      });
      addToast(t('testimonials.admin.updated'), 'success');
    } catch (err) {
      addToast(
        (err as { message?: string })?.message || t('errors.generic'),
        'error'
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      addToast(t('testimonials.admin.deleted'), 'success');
      setDeleteTarget(null);
      if (editing?.id === deleteTarget.id) resetForm();
    } catch (err) {
      addToast(
        (err as { message?: string })?.message || t('errors.generic'),
        'error'
      );
    }
  };

  const previewTestimonial: Testimonial = {
    id: editing?.id ?? 0,
    product_id: Number(productId) || 0,
    winner_user_id: Number(winnerUserId) || 0,
    display_name: displayName || 'Abebe K.',
    city: city || 'Addis Ababa',
    quote: quote || 'Waffle made the whole raffle experience transparent and exciting!',
    photo_url: photoUrl || null,
    product_image_url: productImageUrl || null,
    is_published: isPublished,
  };

  const list = testimonialsQuery.data ?? [];
  const [page, setPage] = useState(0);
  const PER_PAGE = 6;
  const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const pagedList = list.slice(safePage * PER_PAGE, (safePage + 1) * PER_PAGE);

  return (
    <AppShell title={t('testimonials.admin.title')} backTo="/admin">
      <PageContainer>
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.testimonials') },
          ]}
        />
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Create / Edit Form */}
          <div className="lg:col-span-6 space-y-4">
            <Section
              title={
                editing
                  ? t('testimonials.admin.edit')
                  : t('testimonials.admin.create')
              }
            >
              <Card className="p-5">
                <form onSubmit={handleSubmit} className="space-y-4">
                  {!editing && (
                    <>
                      <div className="space-y-1">
                        <label
                          htmlFor="test-product"
                          className="block text-sm font-medium text-textPrimary"
                        >
                          {t('testimonials.admin.fields.product')}
                        </label>
                        <select
                          id="test-product"
                          value={productId}
                          required
                          onChange={(e) => {
                            const val = e.target.value;
                            setProductId(val);
                            const chosen = eligibleProducts.find(
                              (p) => String(p.id) === val
                            );
                            if (chosen?.image_url && !productImageUrl) {
                              setProductImageUrl(chosen.image_url);
                            }
                          }}
                          className="focus-ring w-full min-h-tap rounded-md border border-border bg-surface px-4 py-3 text-base text-textPrimary"
                        >
                          <option value="">
                            {t('testimonials.admin.select_product')}
                          </option>
                          {eligibleProducts.map((p) => (
                            <option key={p.id} value={p.id}>
                              #{p.id} — {p.title}
                            </option>
                          ))}
                        </select>
                        {eligibleProducts.length === 0 && (
                          <p className="text-xs text-textSecondary">
                            {t('testimonials.admin.no_drawn_products')}
                          </p>
                        )}
                      </div>

                      <Input
                        type="number"
                        label={t('testimonials.admin.fields.winner_user_id')}
                        value={winnerUserId}
                        onChange={(e) => setWinnerUserId(e.target.value)}
                        required
                      />
                    </>
                  )}

                  <Input
                    label={t('testimonials.admin.fields.display_name')}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Abebe K."
                    required
                  />

                  <Input
                    label={t('testimonials.admin.fields.city')}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Addis Ababa"
                  />

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="test-quote"
                        className="block text-sm font-medium text-textPrimary"
                      >
                        {t('testimonials.admin.fields.quote')}
                      </label>
                      <span className="text-xs text-textSecondary tabular-nums">
                        {quote.length}/1000
                      </span>
                    </div>
                    <textarea
                      id="test-quote"
                      rows={4}
                      maxLength={1000}
                      required
                      value={quote}
                      onChange={(e) => setQuote(e.target.value)}
                      className="focus-ring w-full rounded-md border border-border bg-surface px-4 py-3 text-base text-textPrimary"
                    />
                  </div>

                  <Input
                    type="url"
                    label={t('testimonials.admin.fields.photo')}
                    value={photoUrl}
                    onChange={(e) => setPhotoUrl(e.target.value)}
                  />

                  <Input
                    type="url"
                    label={t('testimonials.admin.fields.product_image')}
                    value={productImageUrl}
                    onChange={(e) => setProductImageUrl(e.target.value)}
                  />

                  <label className="flex min-h-tap cursor-pointer items-center gap-3 text-sm font-medium text-textPrimary">
                    <input
                      type="checkbox"
                      checked={isPublished}
                      onChange={(e) => setIsPublished(e.target.checked)}
                      className="h-5 w-5 rounded-sm border-border accent-accent"
                    />
                    <span>{t('testimonials.admin.fields.published')}</span>
                  </label>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      fullWidth
                      loading={createMutation.isPending || updateMutation.isPending}
                    >
                      {editing
                        ? t('admin.products.form.save_edit')
                        : t('testimonials.admin.create')}
                    </Button>
                    {editing && (
                      <Button variant="secondary" size="md" onClick={resetForm}>
                        {t('common.cancel')}
                      </Button>
                    )}
                  </div>
                </form>
              </Card>
            </Section>

            {/* Live Preview */}
            <Section title={t('admin.products.form.preview')}>
              <TestimonialCard testimonial={previewTestimonial} />
            </Section>
          </div>

          {/* Existing Testimonials List */}
          <div className="lg:col-span-6">
            <Section title={`${t('testimonials.admin.title')} (${list.length})`}>
              {testimonialsQuery.isLoading && (
                <div className="space-y-3">
                  <Skeleton className="h-32 w-full rounded-lg" />
                  <Skeleton className="h-32 w-full rounded-lg" />
                </div>
              )}

              {testimonialsQuery.isError && (
                <ErrorState
                  message={
                    (testimonialsQuery.error as { message?: string })?.message
                  }
                  onRetry={() => testimonialsQuery.refetch()}
                />
              )}

              {!testimonialsQuery.isLoading &&
                !testimonialsQuery.isError &&
                list.length === 0 && (
                  <EmptyState
                    illustration={
                      <MessageSquareQuote
                        className="h-12 w-12 text-accent"
                        aria-hidden="true"
                      />
                    }
                    title={t('testimonials.admin.title')}
                    body={t('testimonials.empty')}
                  />
                )}

              {!testimonialsQuery.isLoading &&
                !testimonialsQuery.isError &&
                list.length > 0 && (
                  <div className="space-y-4">
                    {pagedList.map((item) => (
                      <div key={item.id} className="space-y-2">
                        <TestimonialCard testimonial={item} />
                        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                          <button
                            type="button"
                            onClick={() => handleTogglePublished(item)}
                            className="focus-ring rounded-full"
                          >
                            <Badge
                              variant={item.is_published ? 'success' : 'neutral'}
                            >
                              {item.is_published
                                ? t('testimonials.admin.status_published')
                                : t('testimonials.admin.status_hidden')}
                            </Badge>
                          </button>

                          <div className="flex items-center gap-2">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => startEdit(item)}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{t('common.edit')}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setDeleteTarget(item)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-error" aria-hidden="true" />
                              <span className="text-error">{t('common.delete')}</span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {totalPages > 1 && (
                      <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
                        <button
                          type="button"
                          disabled={safePage === 0}
                          onClick={() => setPage((p) => Math.max(0, p - 1))}
                          className="focus-ring inline-flex min-h-tap items-center gap-1 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                          <span>{t('spot.prev_page')}</span>
                        </button>
                        <span className="text-xs font-semibold text-textSecondary tabular-nums">
                          {t('features.page_indicator', {
                            page: safePage + 1,
                            total: totalPages,
                          })}
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages - 1}
                          onClick={() =>
                            setPage((p) => Math.min(totalPages - 1, p + 1))
                          }
                          className="focus-ring inline-flex min-h-tap items-center gap-1 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                        >
                          <span>{t('spot.next_page')}</span>
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
            </Section>
          </div>
        </div>
      </PageContainer>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title={t('testimonials.admin.delete_confirm')}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setDeleteTarget(null)}
            >
              {t('common.cancel')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              loading={deleteMutation.isPending}
              onClick={handleConfirmDelete}
            >
              {t('common.delete')}
            </Button>
          </>
        }
      >
        <p className="text-sm text-textSecondary">
          {deleteTarget?.display_name} — &ldquo;{deleteTarget?.quote.slice(0, 120)}&rdquo;
        </p>
      </Modal>
    </AppShell>
  );
}
