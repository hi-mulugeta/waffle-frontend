import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { useUiStore, type ToastVariant } from '@/stores/ui';

const iconMap: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const styleMap: Record<ToastVariant, string> = {
  success: 'border-success/25 bg-surface text-textPrimary',
  error: 'border-error/25 bg-surface text-textPrimary',
  warning: 'border-warning/25 bg-surface text-textPrimary',
  info: 'border-border bg-surface text-textPrimary',
};

const iconColorMap: Record<ToastVariant, string> = {
  success: 'text-success',
  error: 'text-error',
  warning: 'text-warning',
  info: 'text-accent',
};

export function ToastContainer() {
  const { t } = useTranslation();
  const toasts = useUiStore((s) => s.toasts);
  const removeToast = useUiStore((s) => s.removeToast);

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed bottom-20 left-4 right-4 z-50 flex flex-col items-center gap-2 sm:bottom-auto sm:left-auto sm:right-5 sm:top-5 sm:w-80 sm:items-end"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon = iconMap[toast.variant];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={cn(
                'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border px-4 py-3 shadow-md',
                styleMap[toast.variant]
              )}
            >
              <Icon
                className={cn('mt-0.5 h-5 w-5 shrink-0', iconColorMap[toast.variant])}
                aria-hidden="true"
              />
              <p className="flex-1 text-sm font-medium text-textPrimary">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label={t('common.close')}
                className="focus-ring -mr-1 -mt-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-textSecondary hover:bg-surfaceMuted"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
