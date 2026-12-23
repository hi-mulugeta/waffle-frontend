import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { ProductCard } from '@/components/product/ProductCard';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { MarkdownEditor } from '@/components/ui/MarkdownEditor';
import { useCreateProduct } from '@/hooks/queries/products';
import { useUiStore } from '@/stores/ui';
import {
  VALID_CITIES,
  type DrawRule,
  type GameConfig,
  type ProductListItem,
} from '@/types/api';

const baseSchema = z
  .object({
    title: z.string().min(2),
    description: z.string().optional(),
    category: z.string().min(2),
    retail_value: z.coerce.number().positive(),
    image_url: z.string().url().or(z.literal('')).optional(),
    city_scope: z.string().optional(),
    start_at: z.string().min(1),
    end_at: z.string().min(1),
    draw_rule: z.enum(['random', 'weighted', 'skill']),
    // random
    total_spots: z.coerce.number().int().positive().optional(),
    spot_price: z.coerce.number().nonnegative().optional(),
    max_spots_per_user: z.coerce.number().int().positive().optional(),
    one_spot_per_user: z.boolean().optional(),
    // weighted
    ticket_price: z.coerce.number().nonnegative().optional(),
    max_tickets_per_user: z.coerce.number().int().positive().optional(),
    min_tickets_to_enter: z.coerce.number().int().positive().optional(),
    // skill
    question: z.string().optional(),
    answer: z.string().optional(),
    max_attempts: z.coerce.number().int().positive().optional(),
    entry_fee: z.coerce.number().nonnegative().optional(),
    max_entries_per_user: z.coerce.number().int().positive().optional(),
  })
  .refine(
    (data) => new Date(data.end_at).getTime() > new Date(data.start_at).getTime(),
    {
      path: ['end_at'],
      message: 'End time must be after start time',
    }
  );

type FormValues = z.infer<typeof baseSchema>;

function toLocalInputDefault(offsetHours: number): string {
  const d = new Date(Date.now() + offsetHours * 3600_000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function AdminProductCreate() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const addToast = useUiStore((s) => s.addToast);
  const createProduct = useCreateProduct();

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(baseSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'Electronics',
      retail_value: 25000,
      image_url: '',
      city_scope: '',
      start_at: toLocalInputDefault(0),
      end_at: toLocalInputDefault(72),
      draw_rule: 'random',
      total_spots: 50,
      spot_price: 50,
      max_spots_per_user: 5,
      one_spot_per_user: false,
      ticket_price: 100,
      max_tickets_per_user: 20,
      min_tickets_to_enter: 1,
      question: '',
      answer: '',
      max_attempts: 3,
      entry_fee: 0,
      max_entries_per_user: 1,
    },
  });

  const watched = watch();
  const drawRule = watched.draw_rule;

  const previewProduct: ProductListItem = {
    id: 0,
    title: watched.title || t('admin.products.form.title'),
    category: watched.category || 'Category',
    retail_value: Number(watched.retail_value) || 0,
    image_url: watched.image_url || null,
    status: 'active',
    city_scope: watched.city_scope || null,
    draw_rule: drawRule,
    start_at: watched.start_at
      ? new Date(watched.start_at).toISOString()
      : new Date().toISOString(),
    end_at: watched.end_at
      ? new Date(watched.end_at).toISOString()
      : new Date(Date.now() + 86400_000).toISOString(),
    spots_total:
      drawRule === 'random' ? Number(watched.total_spots) || 50 : null,
    spots_taken: drawRule === 'random' ? 12 : 8,
    spots_remaining:
      drawRule === 'random'
        ? Math.max(0, (Number(watched.total_spots) || 50) - 12)
        : null,
    time_remaining_seconds: 86400,
  };

  const onSubmit = async (values: FormValues) => {
    let game_config: GameConfig;
    if (values.draw_rule === 'random') {
      game_config = {
        total_spots: Number(values.total_spots ?? 50),
        spot_price: Number(values.spot_price ?? 50),
        max_spots_per_user: Number(values.max_spots_per_user ?? 5),
        one_spot_per_user: Boolean(values.one_spot_per_user),
      };
    } else if (values.draw_rule === 'weighted') {
      game_config = {
        ticket_price: Number(values.ticket_price ?? 100),
        max_tickets_per_user: Number(values.max_tickets_per_user ?? 20),
        min_tickets_to_enter: Number(values.min_tickets_to_enter ?? 1),
      };
    } else {
      game_config = {
        question: values.question ?? '',
        answer: values.answer ?? '',
        max_attempts: Number(values.max_attempts ?? 3),
        entry_fee: Number(values.entry_fee ?? 0),
        max_entries_per_user: Number(values.max_entries_per_user ?? 1),
      };
    }

    try {
      const created = await createProduct.mutateAsync({
        title: values.title,
        description: values.description || undefined,
        category: values.category,
        retail_value: Number(values.retail_value),
        image_url: values.image_url || undefined,
        city_scope: values.city_scope || null,
        start_at: new Date(values.start_at).toISOString(),
        end_at: new Date(values.end_at).toISOString(),
        draw_rule: values.draw_rule,
        game_config,
      });
      addToast(t('admin.products.form.created'), 'success');
      navigate(`/admin/products/${created.id}`);
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('errors.generic');
      addToast(msg, 'error');
    }
  };

  return (
    <AppShell title={t('admin.products.create')} backTo="/admin">
      <PageContainer>
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.products'), to: '/admin' },
            { label: t('admin.products.create') },
          ]}
        />
        <Section title={t('admin.products.form.preview')}>
          <div className="pointer-events-none">
            <ProductCard product={previewProduct} />
          </div>
        </Section>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Section title={t('admin.products.form.draw_rule')}>
            <div className="grid grid-cols-3 gap-2">
              {(['random', 'weighted', 'skill'] as DrawRule[]).map((rule) => (
                <button
                  key={rule}
                  type="button"
                  aria-pressed={drawRule === rule}
                  onClick={() => setValue('draw_rule', rule)}
                  className={`focus-ring min-h-tap rounded-md border px-2 py-2 text-xs font-semibold transition-colors ${
                    drawRule === rule
                      ? 'border-accent bg-accent text-white'
                      : 'border-border bg-surface text-textSecondary hover:bg-surfaceMuted'
                  }`}
                >
                  {t(`products.rule.${rule}`)}
                </button>
              ))}
            </div>
          </Section>

          <Card className="p-4 space-y-4">
            <Input
              label={t('admin.products.form.title')}
              {...register('title')}
              error={errors.title?.message}
            />
            <MarkdownEditor
              id="prod-desc"
              label={t('admin.products.markdown_label')}
              value={watched.description ?? ''}
              onChange={(val) => setValue('description', val)}
              rows={5}
              maxLength={1000}
              error={errors.description?.message}
            />
            <Input
              label={t('admin.products.form.category')}
              {...register('category')}
              error={errors.category?.message}
            />
            <Input
              type="number"
              label={t('admin.products.form.retail_value')}
              {...register('retail_value')}
              error={errors.retail_value?.message}
            />
            <Input
              type="url"
              label={t('admin.products.form.image_url')}
              {...register('image_url')}
              error={errors.image_url?.message}
            />
            <div className="space-y-1">
              <label
                htmlFor="prod-city"
                className="block text-sm font-medium text-textPrimary"
              >
                {t('admin.products.form.city_scope')}
              </label>
              <select
                id="prod-city"
                {...register('city_scope')}
                className="focus-ring w-full min-h-tap rounded-md border border-border bg-surface px-4 py-3 text-base text-textPrimary"
              >
                <option value="">
                  {t('admin.products.form.city_scope_all')}
                </option>
                {VALID_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>
            <Input
              type="datetime-local"
              label={t('admin.products.form.start_at')}
              {...register('start_at')}
              error={errors.start_at?.message}
            />
            <Input
              type="datetime-local"
              label={t('admin.products.form.end_at')}
              {...register('end_at')}
              error={errors.end_at?.message}
            />
          </Card>

          <Section title={t(`products.rule.${drawRule}`)}>
            <Card className="p-4 space-y-4">
              {drawRule === 'random' && (
                <>
                  <Input
                    type="number"
                    label={t('admin.products.form.total_spots')}
                    {...register('total_spots')}
                  />
                  <Input
                    type="number"
                    label={t('admin.products.form.spot_price')}
                    {...register('spot_price')}
                  />
                  <Input
                    type="number"
                    label={t('admin.products.form.max_spots_per_user')}
                    {...register('max_spots_per_user')}
                  />
                  <label className="flex items-center gap-3 text-sm text-textPrimary">
                    <input
                      type="checkbox"
                      {...register('one_spot_per_user')}
                      className="h-5 w-5 rounded-sm border-border accent-accent"
                    />
                    <span>{t('admin.products.form.one_spot_per_user')}</span>
                  </label>
                </>
              )}

              {drawRule === 'weighted' && (
                <>
                  <Input
                    type="number"
                    label={t('admin.products.form.ticket_price')}
                    {...register('ticket_price')}
                  />
                  <Input
                    type="number"
                    label={t('admin.products.form.min_tickets_to_enter')}
                    {...register('min_tickets_to_enter')}
                  />
                  <Input
                    type="number"
                    label={t('admin.products.form.max_tickets_per_user')}
                    {...register('max_tickets_per_user')}
                  />
                </>
              )}

              {drawRule === 'skill' && (
                <>
                  <Input
                    label={t('admin.products.form.question')}
                    {...register('question')}
                  />
                  <Input
                    label={t('admin.products.form.answer')}
                    {...register('answer')}
                  />
                  <Input
                    type="number"
                    label={t('admin.products.form.max_attempts')}
                    {...register('max_attempts')}
                  />
                  <Input
                    type="number"
                    label={t('admin.products.form.entry_fee')}
                    {...register('entry_fee')}
                  />
                  <Input
                    type="number"
                    label={t('admin.products.form.max_entries_per_user')}
                    {...register('max_entries_per_user')}
                  />
                </>
              )}
            </Card>
          </Section>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={createProduct.isPending}
          >
            {t('admin.products.form.submit')}
          </Button>
        </form>
      </PageContainer>
    </AppShell>
  );
}
