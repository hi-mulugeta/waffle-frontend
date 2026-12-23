import { motion } from 'framer-motion';
import { CheckCircle2, Gift } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/Button';
import { useClaimWin } from '@/hooks/queries/wins';
import { triggerHaptic } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

interface ClaimButtonProps {
  productId: number;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  pulse?: boolean;
  onClaimed?: () => void;
}

export function ClaimButton({
  productId,
  size = 'md',
  fullWidth = true,
  pulse = false,
  onClaimed,
}: ClaimButtonProps) {
  const { t } = useTranslation();
  const addToast = useUiStore((s) => s.addToast);
  const claimMutation = useClaimWin();
  const [claimed, setClaimed] = useState(false);

  const handleClaim = async () => {
    try {
      await claimMutation.mutateAsync(productId);
      setClaimed(true);
      triggerHaptic([15, 40, 20]);
      addToast(t('wins.claim_success'), 'success');
      onClaimed?.();
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('errors.generic');
      addToast(msg, 'error');
    }
  };

  if (claimed) {
    return (
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="flex items-center justify-center gap-2 rounded-md bg-success/10 px-4 py-3 text-sm font-semibold text-success"
      >
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>{t('wins.claim_status.claimed')}</span>
      </motion.div>
    );
  }

  return (
    <Button
      variant="primary"
      size={size}
      fullWidth={fullWidth}
      loading={claimMutation.isPending}
      onClick={handleClaim}
      className={pulse ? 'animate-gentle-cta' : undefined}
    >
      <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {claimMutation.isPending ? t('wins.claiming') : t('wins.claim_now')}
      </span>
    </Button>
  );
}
