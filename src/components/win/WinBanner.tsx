import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { fireConfetti } from '@/components/ui/Confetti';
import { ClaimButton } from './ClaimButton';

interface WinBannerProps {
  open: boolean;
  productId: number;
  productTitle: string;
  imageUrl?: string | null;
  alreadyClaimed?: boolean;
  onDismiss: () => void;
}

export function WinBanner({
  open,
  productId,
  productTitle,
  imageUrl,
  alreadyClaimed = false,
  onDismiss,
}: WinBannerProps) {
  const { t } = useTranslation();
  const [claimed, setClaimed] = useState(alreadyClaimed);

  useEffect(() => {
    setClaimed(alreadyClaimed);
  }, [alreadyClaimed]);

  useEffect(() => {
    if (!open) return;
    fireConfetti('celebration');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onDismiss]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="win-banner-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 px-6 py-8 text-center backdrop-blur-sm"
        >
          {/* Confetti-tinted soft radial backdrop using token colors */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-goldSubtle/70 via-accentSubtle/40 to-background"
          />

          <button
            type="button"
            onClick={onDismiss}
            aria-label={t('common.close')}
            className="focus-ring absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-surface text-textSecondary shadow-sm hover:bg-surfaceMuted"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <motion.div
            initial={{ scale: 0.86, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            className="relative z-10 flex w-full max-w-sm flex-col items-center space-y-6"
          >
            <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-goldSubtle border border-gold/40 text-gold shadow-md">
              <Trophy className="h-8 w-8" aria-hidden="true" />
            </div>

            {imageUrl && (
              <div className="h-40 w-40 overflow-hidden rounded-xl border-2 border-gold/50 bg-surface shadow-lg animate-float-bob">
                <img
                  src={imageUrl}
                  alt={productTitle}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-2">
              <h1
                id="win-banner-title"
                className="text-4xl font-bold text-accent"
              >
                {t('wins.congratulations')}
              </h1>
              <p className="text-lg font-medium text-textPrimary">
                {t('wins.congratulations_sub', { title: productTitle })}
              </p>
            </div>

            <div className="w-full space-y-3 pt-2">
              {claimed ? (
                <motion.div
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="space-y-3 rounded-lg border border-success/30 bg-surface p-4 shadow-sm"
                >
                  <div className="flex items-center justify-center gap-2 text-success font-semibold">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                    <span>{t('wins.claim_status.claimed')}</span>
                  </div>
                  <p className="text-sm text-textSecondary">
                    {t('wins.claim_success')}
                  </p>
                  <Button variant="secondary" fullWidth onClick={onDismiss}>
                    {t('common.done')}
                  </Button>
                </motion.div>
              ) : (
                <>
                  <ClaimButton
                    productId={productId}
                    size="lg"
                    pulse
                    onClaimed={() => setClaimed(true)}
                  />
                  <Button variant="ghost" fullWidth onClick={onDismiss}>
                    {t('wins.maybe_later')}
                  </Button>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
