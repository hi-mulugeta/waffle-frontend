import { Check, Copy, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import type { AuditSnapshot, VerifyDrawResponse } from '@/types/api';

interface VerifyModalProps {
  open: boolean;
  onClose: () => void;
  verifyData: VerifyDrawResponse;
  auditSnapshot?: AuditSnapshot;
}

export function VerifyModal({
  open,
  onClose,
  verifyData,
  auditSnapshot,
}: VerifyModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopySeed = async () => {
    try {
      await navigator.clipboard.writeText(verifyData.seed);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t('draw.verify.title')}
      footer={
        <Button variant="secondary" size="sm" onClick={onClose}>
          {t('common.done')}
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium text-success">
          <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>
            {verifyData.verified
              ? t('draw.verify.matched')
              : t('draw.verify.mismatched')}
          </span>
        </div>

        <p className="text-sm text-textSecondary">
          {t('draw.verify.explainer_body', { algorithm: verifyData.algorithm })}
        </p>

        <div className="space-y-2 rounded-md border border-border bg-background p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-textSecondary">
              {t('draw.verify.seed')}
            </span>
            <button
              type="button"
              onClick={handleCopySeed}
              className="focus-ring inline-flex items-center gap-1 rounded-sm px-2 py-1 text-xs font-medium text-accent hover:bg-accentSubtle/50"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{copied ? t('common.copied') : t('common.copy')}</span>
            </button>
          </div>
          <code className="block break-all font-mono text-xs text-textPrimary">
            {verifyData.seed}
          </code>
        </div>

        {auditSnapshot && (
          <pre className="max-h-48 overflow-auto rounded-md border border-border bg-surfaceMuted p-3 font-mono text-xs text-textPrimary">
            {JSON.stringify(auditSnapshot, null, 2)}
          </pre>
        )}
      </div>
    </Modal>
  );
}
