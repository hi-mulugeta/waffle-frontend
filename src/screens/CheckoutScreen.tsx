import { motion } from 'framer-motion';
import { CreditCard, Minus, Plus, ShieldCheck, Ticket, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { SpotPicker } from '@/components/product/SpotPicker';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { fireConfetti } from '@/components/ui/Confetti';
import { Countdown } from '@/components/ui/Countdown';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useCreateEntry } from '@/hooks/queries/entries';
import { useInitiateChapa, useMockConfirm } from '@/hooks/queries/payments';
import { useProduct, useTakenSpots } from '@/hooks/queries/products';
import { useWallet } from '@/hooks/queries/wallet';
import { cn } from '@/lib/cn';
import { formatCurrency, triggerHaptic } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type {
  CreateEntryResponse,
  EntryPaymentMethod,
  RandomGameConfig,
  SkillGameConfig,
  WeightedGameConfig,
} from '@/types/api';

const QUICK_TICKETS = [1, 3, 5, 10, 20];

export function CheckoutScreen() {
  const { id } = useParams();
  const productId = Number(id);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const addToast = useUiStore((s) => s.addToast);

  const productQuery = useProduct(productId);
  const walletQuery = useWallet();
  const createEntry = useCreateEntry(productId);
  const initiateChapa = useInitiateChapa();
  const mockConfirm = useMockConfirm();

  const product = productQuery.data;
  const takenSpotsQuery = useTakenSpots(
    productId,
    Boolean(product && product.draw_rule === 'random')
  );

  const [selectedSpots, setSelectedSpots] = useState<number[]>([]);
  const [ticketCount, setTicketCount] = useState<number | null>(null);
  const [skillAnswer, setSkillAnswer] = useState('');
  const [skillWrongMsg, setSkillWrongMsg] = useState('');
  const [shakeAnswer, setShakeAnswer] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<EntryPaymentMethod | null>(
    null
  );

  const [reserved, setReserved] = useState<CreateEntryResponse | null>(null);
  const [redirectingToChapa, setRedirectingToChapa] = useState(false);

  const wallet = walletQuery.data;
  const walletBalance = Number(wallet?.balance ?? 0);
  const walletFrozen = wallet?.status === 'frozen';

  const weightedCfgCalc =
    product?.draw_rule === 'weighted'
      ? (product.game_config as WeightedGameConfig)
      : null;
  const randomCfgCalc =
    product?.draw_rule === 'random'
      ? (product.game_config as RandomGameConfig)
      : null;
  const skillCfgCalc =
    product?.draw_rule === 'skill'
      ? (product.game_config as SkillGameConfig)
      : null;
  const effectiveTicketsCalc =
    ticketCount ?? weightedCfgCalc?.min_tickets_to_enter ?? 1;
  const calcTotal =
    product?.draw_rule === 'random' && randomCfgCalc
      ? selectedSpots.length * Number(randomCfgCalc.spot_price || 0)
      : product?.draw_rule === 'weighted' && weightedCfgCalc
        ? effectiveTicketsCalc * Number(weightedCfgCalc.ticket_price || 0)
        : Number(skillCfgCalc?.entry_fee || 0);

  const walletEligible =
    Boolean(wallet) && !walletFrozen && calcTotal > 0 && walletBalance >= calcTotal;

  // Keep default consistent: pre-select Wallet when eligible, otherwise Chapa.
  const effectivePaymentMethod: EntryPaymentMethod =
    paymentMethod === 'wallet' && walletEligible
      ? 'wallet'
      : paymentMethod === 'chapa'
        ? 'chapa'
        : walletEligible
          ? 'wallet'
          : 'chapa';

  useEffect(() => {
    if (paymentMethod === 'wallet' && !walletEligible) {
      setPaymentMethod('chapa');
    }
  }, [paymentMethod, walletEligible]);

  if (productQuery.isLoading) {
    return (
      <AppShell title={t('checkout.title')} backTo={`/products/${productId}`} hideBottomNav>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Skeleton className="lg:col-span-7 h-64 w-full rounded-xl" />
          <Skeleton className="lg:col-span-5 h-48 w-full rounded-xl" />
        </div>
      </AppShell>
    );
  }

  if (productQuery.isError || !product) {
    return (
      <AppShell title={t('checkout.title')} backTo={`/products/${productId}`} hideBottomNav>
        <ErrorState
          message={(productQuery.error as { message?: string })?.message}
          onRetry={() => productQuery.refetch()}
        />
      </AppShell>
    );
  }

  const mySpotNumbers = (product.my_entries ?? [])
    .filter((e) => e.status === 'paid' || e.status === 'reserved')
    .map((e) => e.spot_number);
  const globalPaidSpotNumbers = takenSpotsQuery.data?.paid ?? [];
  const globalReservedSpotNumbers = takenSpotsQuery.data?.reserved ?? [];

  const weightedCfg =
    product.draw_rule === 'weighted'
      ? (product.game_config as WeightedGameConfig)
      : null;
  const randomCfg =
    product.draw_rule === 'random'
      ? (product.game_config as RandomGameConfig)
      : null;
  const skillCfg =
    product.draw_rule === 'skill'
      ? (product.game_config as SkillGameConfig)
      : null;

  const effectiveTicketCount =
    ticketCount ?? weightedCfg?.min_tickets_to_enter ?? 1;

  const summaryCount =
    product.draw_rule === 'random'
      ? selectedSpots.length
      : product.draw_rule === 'weighted'
        ? effectiveTicketCount
        : 1;

  const summaryTotal =
    product.draw_rule === 'random' && randomCfg
      ? selectedSpots.length * Number(randomCfg.spot_price || 0)
      : product.draw_rule === 'weighted' && weightedCfg
        ? effectiveTicketCount * Number(weightedCfg.ticket_price || 0)
        : Number(skillCfg?.entry_fee || 0);

  const handleCreateEntry = async () => {
    setSkillWrongMsg('');

    try {
      let res: CreateEntryResponse;
      const chosenMethod: EntryPaymentMethod =
        summaryTotal > 0 ? effectivePaymentMethod : 'chapa';
      if (product.draw_rule === 'random') {
        if (selectedSpots.length === 0) {
          addToast(t('checkout.no_spots_selected'), 'warning');
          return;
        }
        res = await createEntry.mutateAsync({
          spot_numbers: selectedSpots,
          payment_method: chosenMethod,
        });
      } else if (product.draw_rule === 'weighted') {
        res = await createEntry.mutateAsync({
          ticket_count: effectiveTicketCount,
          payment_method: chosenMethod,
        });
      } else {
        if (!skillAnswer.trim()) return;
        res = await createEntry.mutateAsync({
          answer: skillAnswer.trim(),
          payment_method: chosenMethod,
        });
      }

      if (product.draw_rule === 'skill' && res.correct === false) {
        setShakeAnswer(true);
        window.setTimeout(() => setShakeAnswer(false), 400);
        setSkillWrongMsg(
          t('products.answer_wrong', {
            remaining: res.attempts_remaining ?? 0,
          })
        );
        return;
      }

      // Immediate wallet payment: no redirect, no PaymentReturnScreen, no confetti.
      if (res.payment?.provider === 'wallet') {
        addToast(
          t('checkout.paid_from_wallet_toast', {
            amount: formatCurrency(res.payment.amount, locale),
          }),
          'success'
        );
        navigate(`/products/${productId}`, { replace: true });
        return;
      }

      if (product.draw_rule === 'skill' && res.correct === true) {
        fireConfetti('gentle');
        addToast(t('products.answer_correct'), 'success');
      }

      if (!res.payment) {
        triggerHaptic([10, 30, 10]);
        addToast(t('checkout.free_success'), 'success');
        navigate(`/products/${productId}`, { replace: true });
        return;
      }

      setReserved(res);
    } catch (err) {
      const apiErr = err as { status?: number; message?: string };
      // 409 = insufficient wallet balance / frozen / conflict; 403 = frozen/city ineligible.
      // Never conflate 409 with 429 rate limits — always surface error.message directly.
      const msg = apiErr?.message || t('errors.generic');
      addToast(msg, 'error');
    }
  };

  const handlePayWithChapa = async () => {
    if (!reserved?.payment) return;
    const paymentId = reserved.payment.payment_id;

    try {
      const res = await initiateChapa.mutateAsync(paymentId);
      try {
        sessionStorage.setItem('waffle_return_to', `/products/${productId}`);
        sessionStorage.setItem('waffle_pending_payment_id', String(paymentId));
      } catch {
        // ignore storage errors
      }
      setRedirectingToChapa(true);
      window.setTimeout(() => {
        window.location.href = res.checkout_url;
      }, 2400);
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('errors.generic');
      addToast(msg, 'error');
    }
  };

  const handleDevMockPaid = async () => {
    if (!reserved?.payment) return;
    try {
      await mockConfirm.mutateAsync(reserved.payment.payment_id);
      addToast(t('admin.dev.marked_paid'), 'success');
      navigate(`/payments/${reserved.payment.payment_id}/return`, {
        replace: true,
      });
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('errors.generic');
      addToast(msg, 'error');
    }
  };

  if (redirectingToChapa) {
    return (
      <AppShell title={t('checkout.title')} hideBottomNav>
        <div className="flex min-h-[65vh] flex-col items-center justify-center space-y-4 text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-successSubtle text-success animate-pulse">
            <ShieldCheck className="h-10 w-10" aria-hidden="true" />
          </div>
          <h2 className="font-display text-2xl font-bold text-textPrimary">
            {t('checkout.redirecting')}
          </h2>
          <p className="text-sm text-textSecondary">
            {t('checkout.redirecting_sub')}
          </p>
        </div>
      </AppShell>
    );
  }

  if (reserved && reserved.payment) {
    const minutesLeft = Math.max(
      1,
      Math.round(
        (new Date(reserved.payment.expires_at).getTime() - Date.now()) / 60000
      )
    );

    return (
      <AppShell
        title={t('checkout.reserved_title')}
        backTo={`/products/${productId}`}
        hideBottomNav
      >
        <div className="mx-auto max-w-lg space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <Card className="p-6 text-center space-y-4 border-gold/50 bg-goldSubtle/35 rounded-2xl shadow-md">
              <p className="text-sm font-medium text-textSecondary">
                {t('checkout.reserved', { minutes: minutesLeft })}
              </p>
              <div className="flex justify-center">
                <Countdown
                  target={reserved.payment.expires_at}
                  className="text-4xl font-extrabold text-ink"
                />
              </div>
              <p className="text-sm font-semibold text-textPrimary tabular-nums">
                {t('checkout.summary', {
                  count: reserved.entries.length,
                  amount: formatCurrency(reserved.payment.amount, locale),
                })}
              </p>
            </Card>

            <Section title={t('checkout.selected_tickets')}>
              <div className="flex flex-wrap gap-2">
                {reserved.entries.map((entry) => (
                  <span
                    key={entry.spot_id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-2 text-sm font-semibold text-textPrimary shadow-xs tabular-nums"
                  >
                    <Ticket className="h-4 w-4 text-accent" aria-hidden="true" />
                    <span>
                      {t('checkout.ticket_number', {
                        number: entry.spot_number,
                      })}
                    </span>
                  </span>
                ))}
              </div>
            </Section>

            <div className="space-y-3">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                className="rounded-full shadow-glow"
                loading={initiateChapa.isPending}
                onClick={handlePayWithChapa}
              >
                {t('checkout.pay_cta', {
                  amount: formatCurrency(reserved.payment.amount, locale),
                })}
              </Button>
              <p className="flex items-center justify-center gap-1.5 text-xs text-textSecondary">
                <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                <span>{t('checkout.security_note')}</span>
              </p>
              {import.meta.env.DEV && (
                <Button
                  variant="secondary"
                  size="sm"
                  fullWidth
                  loading={mockConfirm.isPending}
                  onClick={handleDevMockPaid}
                >
                  {t('checkout.dev_mark_paid')}
                </Button>
              )}
            </div>
          </motion.div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title={t('checkout.title')}
      backTo={`/products/${productId}`}
      hideBottomNav
    >
      <PageContainer>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Interactive Rule Selector */}
          <div className="lg:col-span-8">
            {product.draw_rule === 'random' && randomCfg && (
              <Section title={t('products.enter_spot')}>
                <Card className="p-5 sm:p-6 rounded-2xl">
                  <SpotPicker
                    totalSpots={randomCfg.total_spots}
                    spotPrice={Number(randomCfg.spot_price || 0)}
                    maxSpots={
                      randomCfg.one_spot_per_user
                        ? 1
                        : randomCfg.max_spots_per_user
                    }
                    paidSpotNumbers={globalPaidSpotNumbers}
                    reservedSpotNumbers={globalReservedSpotNumbers}
                    mySpotNumbers={mySpotNumbers}
                    selectedSpots={selectedSpots}
                    onChange={setSelectedSpots}
                  />
                </Card>
              </Section>
            )}

            {product.draw_rule === 'weighted' && weightedCfg && (() => {
              const existingPaid = Number(product.spots_taken || 0);
              const totalPool = existingPaid + effectiveTicketCount;
              const chancePct =
                totalPool > 0
                  ? Math.min(100, (effectiveTicketCount / totalPool) * 100)
                  : 0;
              const displayPct =
                chancePct >= 10
                  ? chancePct.toFixed(0)
                  : chancePct.toFixed(1).replace(/\.0$/, '');
              const bundleOptions = [
                { count: Math.max(weightedCfg.min_tickets_to_enter, 1), label: t('checkout.bundle_starter') },
                { count: Math.min(weightedCfg.max_tickets_per_user, 10), label: t('checkout.bundle_value') },
                { count: Math.min(weightedCfg.max_tickets_per_user, 20), label: t('checkout.bundle_best') },
              ].filter(
                (opt, i, arr) =>
                  opt.count >= weightedCfg.min_tickets_to_enter &&
                  opt.count <= weightedCfg.max_tickets_per_user &&
                  arr.findIndex((x) => x.count === opt.count) === i
              );

              return (
                <Section title={t('products.enter_tickets')}>
                  <Card className="p-6 sm:p-8 rounded-2xl space-y-6">
                    {/* Stepper */}
                    <div className="flex items-center justify-center gap-6">
                      <button
                        type="button"
                        aria-label="Decrease tickets"
                        disabled={
                          effectiveTicketCount <= weightedCfg.min_tickets_to_enter
                        }
                        onClick={() => {
                          triggerHaptic(6);
                          setTicketCount(
                            Math.max(
                              weightedCfg.min_tickets_to_enter,
                              effectiveTicketCount - 1
                            )
                          );
                        }}
                        className="focus-ring inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                      >
                        <Minus className="h-5 w-5" aria-hidden="true" />
                      </button>
                      <span className="min-w-16 text-center font-display text-4xl font-extrabold tabular-nums text-ink">
                        {effectiveTicketCount}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase tickets"
                        disabled={
                          effectiveTicketCount >= weightedCfg.max_tickets_per_user
                        }
                        onClick={() => {
                          triggerHaptic(6);
                          setTicketCount(
                            Math.min(
                              weightedCfg.max_tickets_per_user,
                              effectiveTicketCount + 1
                            )
                          );
                        }}
                        className="focus-ring inline-flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                      >
                        <Plus className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Bundle Value Packs (Feature #6) */}
                    {bundleOptions.length > 0 && (
                      <div className="grid grid-cols-3 gap-2">
                        {bundleOptions.map((bundle) => {
                          const active = effectiveTicketCount === bundle.count;
                          return (
                            <button
                              key={bundle.count}
                              type="button"
                              onClick={() => {
                                triggerHaptic(8);
                                setTicketCount(bundle.count);
                              }}
                              className={cn(
                                'focus-ring flex flex-col items-center rounded-xl border px-3 py-2.5 transition-all',
                                active
                                  ? 'border-accent bg-accent text-white shadow-xs'
                                  : 'border-border bg-background text-textPrimary hover:border-accent/50'
                              )}
                            >
                              <span
                                className={cn(
                                  'text-[10px] font-bold uppercase tracking-wider',
                                  active ? 'text-goldSubtle' : 'text-accent'
                                )}
                              >
                                {bundle.label}
                              </span>
                              <span className="font-display text-lg font-extrabold tabular-nums">
                                {bundle.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* LIVE WINNING CHANCE CARD */}
                    <div className="rounded-xl border border-accent/25 bg-accentSubtle/55 p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-accent">
                          {t('checkout.odds_label')}
                        </span>
                        <span className="font-display text-xl font-extrabold text-accent tabular-nums">
                          {displayPct}%
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface">
                        <motion.div
                          className="h-full rounded-full bg-accent"
                          initial={false}
                          animate={{ width: `${Math.max(chancePct, 2)}%` }}
                          transition={{ duration: 0.25, ease: 'easeOut' }}
                        />
                      </div>
                      <p className="text-sm font-semibold text-ink tabular-nums">
                        {t('checkout.weighted_odds', {
                          count: effectiveTicketCount,
                          total: totalPool,
                          pct: displayPct,
                        })}
                      </p>
                    </div>

                    {/* Quick-select presets */}
                    <div className="flex flex-wrap justify-center gap-2">
                      {QUICK_TICKETS.filter(
                        (n) =>
                          n >= weightedCfg.min_tickets_to_enter &&
                          n <= weightedCfg.max_tickets_per_user
                      ).map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            triggerHaptic(6);
                            setTicketCount(preset);
                          }}
                          className={cn(
                            'focus-ring rounded-full px-4 py-1.5 text-sm font-semibold tabular-nums transition-colors',
                            effectiveTicketCount === preset
                              ? 'bg-ink text-white'
                              : 'border border-border bg-surface text-textSecondary hover:bg-surfaceMuted'
                          )}
                        >
                          +{preset}
                        </button>
                      ))}
                    </div>

                    <p className="text-center text-xs text-textSecondary">
                      {t('products.ticket_range_hint', {
                        min: weightedCfg.min_tickets_to_enter,
                        max: weightedCfg.max_tickets_per_user,
                      })}
                    </p>
                  </Card>
                </Section>
              );
            })()}

            {product.draw_rule === 'skill' && skillCfg && (
              <Section title={t('products.enter_answer')}>
                <Card className="p-6 sm:p-8 rounded-2xl space-y-5">
                  <p className="font-display text-xl font-bold text-textPrimary">
                    {skillCfg.question}
                  </p>
                  <div className={cn(shakeAnswer && 'animate-shake')}>
                    <Input
                      value={skillAnswer}
                      onChange={(e) => {
                        setSkillAnswer(e.target.value);
                        if (skillWrongMsg) setSkillWrongMsg('');
                      }}
                      placeholder={t('products.answer_placeholder')}
                      error={skillWrongMsg || undefined}
                      disabled={createEntry.isPending}
                    />
                  </div>
                </Card>
              </Section>
            )}
          </div>

          {/* Right: Sticky Order Summary */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <Card className="rounded-2xl p-5 sm:p-6 shadow-md space-y-5">
              <h2 className="font-display text-lg font-bold text-textPrimary">
                {t('checkout.order_summary')}
              </h2>

              <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-textPrimary">
                    {product.title}
                  </p>
                  <p className="text-xs text-textSecondary">
                    {t(`products.rule.${product.draw_rule}`)}
                  </p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-textSecondary tabular-nums">
                  {formatCurrency(product.retail_value, locale)}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-textSecondary">
                  {t('checkout.summary', {
                    count: summaryCount,
                    amount: formatCurrency(summaryTotal, locale),
                  })}
                </span>
                <span className="text-lg font-extrabold text-accent tabular-nums">
                  {summaryTotal > 0
                    ? formatCurrency(summaryTotal, locale)
                    : t('products.free_entry')}
                </span>
              </div>

              {/* Payment Method Selector (Chapa vs Wallet; hidden for free entries) */}
              {summaryTotal > 0 && (
                <div className="space-y-2.5 border-t border-border pt-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-textSecondary">
                      {t('checkout.payment_method_title')}
                    </span>
                    <Link
                      to="/me/wallet"
                      className="focus-ring text-xs font-semibold text-accent hover:underline"
                    >
                      {t('checkout.manage_wallet')}
                    </Link>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={!walletEligible}
                      onClick={() => setPaymentMethod('wallet')}
                      className={cn(
                        'focus-ring w-full rounded-xl border p-3 text-left transition-colors',
                        effectivePaymentMethod === 'wallet' && walletEligible
                          ? 'border-accent bg-accentSubtle/40'
                          : 'border-border bg-surface hover:bg-surfaceMuted/50',
                        !walletEligible && 'cursor-not-allowed opacity-60 hover:bg-surface'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <Wallet
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-sm font-semibold text-textPrimary">
                            {t('checkout.method_wallet')}
                          </p>
                          <p className="text-xs text-textSecondary tabular-nums">
                            {walletFrozen
                              ? t('checkout.method_wallet_frozen')
                              : walletEligible
                                ? t('checkout.method_wallet_balance', {
                                    balance: formatCurrency(walletBalance, locale),
                                  })
                                : t('checkout.method_wallet_insufficient', {
                                    balance: formatCurrency(walletBalance, locale),
                                    total: formatCurrency(summaryTotal, locale),
                                  })}
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('chapa')}
                      className={cn(
                        'focus-ring w-full rounded-xl border p-3 text-left transition-colors',
                        effectivePaymentMethod === 'chapa'
                          ? 'border-accent bg-accentSubtle/40'
                          : 'border-border bg-surface hover:bg-surfaceMuted/50'
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <CreditCard
                          className="mt-0.5 h-4 w-4 shrink-0 text-textPrimary"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <p className="text-sm font-semibold text-textPrimary">
                            {t('checkout.method_chapa')}
                          </p>
                          <p className="text-xs text-textSecondary">
                            {t('checkout.method_chapa_desc')}
                          </p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}

              <Button
                variant="primary"
                size="lg"
                fullWidth
                className="rounded-full shadow-glow"
                disabled={
                  product.draw_rule === 'random'
                    ? selectedSpots.length === 0
                    : product.draw_rule === 'skill'
                      ? !skillAnswer.trim()
                      : false
                }
                loading={createEntry.isPending}
                onClick={handleCreateEntry}
              >
                {product.draw_rule === 'skill' && summaryTotal === 0
                  ? t('products.submit_answer')
                  : summaryTotal > 0 && effectivePaymentMethod === 'wallet'
                    ? t('checkout.pay_from_wallet', {
                        amount: formatCurrency(summaryTotal, locale),
                      })
                    : summaryTotal > 0
                      ? t('checkout.pay_cta', {
                          amount: formatCurrency(summaryTotal, locale),
                        })
                      : t('checkout.reserve_cta')}
              </Button>

              <p className="flex items-center justify-center gap-1.5 text-xs text-textSecondary">
                <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
                <span>{t('checkout.security_note')}</span>
              </p>
            </Card>
          </div>
        </div>
      </PageContainer>
    </AppShell>
  );
}
