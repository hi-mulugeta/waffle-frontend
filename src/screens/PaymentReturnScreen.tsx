import { motion } from 'framer-motion';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { fireConfetti } from '@/components/ui/Confetti';
import { Spinner } from '@/components/ui/Spinner';
import { useInitiateChapa, usePayment } from '@/hooks/queries/payments';
import { formatCurrency } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

const MAX_POLL_MS = 30_000;

function resolvePaymentId(
  paramId: string | undefined,
  searchParams: URLSearchParams
): number {
  if (paramId && /^\d+$/.test(paramId)) {
    return Number(paramId);
  }
  const qId = searchParams.get('payment_id');
  if (qId && /^\d+$/.test(qId)) {
    return Number(qId);
  }
  const txRef = searchParams.get('tx_ref') ?? searchParams.get('trx_ref') ?? '';
  const txMatch = txRef.match(/waffle-(\d+)/i);
  if (txMatch) {
    return Number(txMatch[1]);
  }
  try {
    const stored = sessionStorage.getItem('waffle_pending_payment_id');
    if (stored && /^\d+$/.test(stored)) {
      return Number(stored);
    }
  } catch {
    // ignore storage errors
  }
  return 0;
}

export function PaymentReturnScreen() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const paymentId = resolvePaymentId(id, searchParams);
  const navigate = useNavigate();
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const addToast = useUiStore((s) => s.addToast);

  const [timedOut, setTimedOut] = useState(false);
  const [pollCycle, setPollCycle] = useState(0);

  const paymentQuery = usePayment(paymentId, {
    refetchInterval: timedOut ? false : 2000,
  });
  const initiateChapa = useInitiateChapa();

  const payment = paymentQuery.data;
  const status = payment?.status;

  useEffect(() => {
    setTimedOut(false);
    const timer = window.setTimeout(() => {
      setTimedOut(true);
    }, MAX_POLL_MS);
    return () => window.clearTimeout(timer);
  }, [pollCycle]);

  useEffect(() => {
    if (status === 'success' && payment?.product_id) {
      fireConfetti('celebration');
      const timer = window.setTimeout(() => {
        try {
          sessionStorage.removeItem('waffle_return_to');
          sessionStorage.removeItem('waffle_pending_payment_id');
        } catch {
          // ignore storage errors
        }
        addToast(t('payment.return.success_toast'), 'success');
        navigate(`/products/${payment.product_id}`, { replace: true });
      }, 1500);
      return () => window.clearTimeout(timer);
    }
  }, [status, payment?.product_id, addToast, navigate, t]);

  const handleBackToProduct = () => {
    try {
      sessionStorage.removeItem('waffle_return_to');
    } catch {
      // ignore storage errors
    }

    if (payment?.product_id) {
      navigate(`/products/${payment.product_id}`, { replace: true });
    } else {
      navigate('/', { replace: true });
    }
  };

  const handleRetryChapa = async () => {
    try {
      const res = await initiateChapa.mutateAsync(paymentId);
      try {
        sessionStorage.setItem('waffle_pending_payment_id', String(paymentId));
      } catch {
        // ignore storage errors
      }
      window.location.href = res.checkout_url;
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('errors.generic');
      addToast(msg, 'error');
    }
  };

  return (
    <AppShell title={t('payment.return.title')} hideBottomNav>
      <PageContainer className="mx-auto max-w-lg">
        <Card className="p-6 text-center space-y-5">
          {status === 'success' && (
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              className="space-y-4"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-success/10 text-success">
                <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h2 className="text-2xl font-bold text-textPrimary">
                  {t('payment.return.success')}
                </h2>
                <p className="text-sm text-textSecondary">
                  {t('payment.return.success_sub')}
                </p>
              </div>
              {payment && (
                <div className="rounded-md bg-background p-3 text-sm tabular-nums space-y-1">
                  <div className="flex justify-between">
                    <span className="text-textSecondary">
                      {t('payment.return.amount_label')}
                    </span>
                    <span className="font-semibold text-textPrimary">
                      {formatCurrency(payment.amount, locale)}
                    </span>
                  </div>
                  {payment.provider_ref && (
                    <div className="flex justify-between gap-2">
                      <span className="text-textSecondary">
                        {t('payment.return.ref_label')}
                      </span>
                      <span className="font-mono text-xs text-textPrimary truncate">
                        {payment.provider_ref}
                      </span>
                    </div>
                  )}
                </div>
              )}
              <Button variant="primary" size="lg" fullWidth onClick={handleBackToProduct}>
                {t('payment.return.back_to_product')}
              </Button>
            </motion.div>
          )}

          {status === 'failed' && (
            <div className="space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-error/10 text-error">
                <XCircle className="h-9 w-9" aria-hidden="true" />
              </div>
              <h2 className="text-xl font-semibold text-textPrimary">
                {t('payment.return.failed')}
              </h2>
              <div className="space-y-2">
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={initiateChapa.isPending}
                  onClick={handleRetryChapa}
                >
                  {t('payment.return.try_again')}
                </Button>
                <Button variant="ghost" fullWidth onClick={handleBackToProduct}>
                  {t('payment.return.back_to_product')}
                </Button>
              </div>
            </div>
          )}

          {(!status || status === 'pending') && !timedOut && (
            <div className="space-y-4 py-4">
              <div className="flex justify-center">
                <Spinner variant="dots" label={t('payment.return.polling')} />
              </div>
              <div className="space-y-1">
                <h2 className="text-xl font-semibold text-textPrimary">
                  {t('payment.return.polling')}
                </h2>
                <p className="text-sm text-textSecondary">
                  {t('payment.return.polling_sub')}
                </p>
              </div>
            </div>
          )}

          {(!status || status === 'pending') && timedOut && (
            <div className="space-y-4">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-warning/10 text-warning">
                <Clock className="h-8 w-8" aria-hidden="true" />
              </div>
              <p className="text-sm text-textSecondary">
                {t('payment.return.pending')}
              </p>
              <div className="space-y-2">
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => {
                    setPollCycle((c) => c + 1);
                    paymentQuery.refetch();
                  }}
                >
                  {t('payment.return.check_again')}
                </Button>
                <Button variant="secondary" fullWidth onClick={handleBackToProduct}>
                  {t('payment.return.back_to_product')}
                </Button>
              </div>
            </div>
          )}
        </Card>
      </PageContainer>
    </AppShell>
  );
}
