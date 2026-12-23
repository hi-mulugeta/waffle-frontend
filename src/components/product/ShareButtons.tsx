import { Check, Copy, MessageCircle, Send, Share2 } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { triggerHaptic } from '@/lib/format';
import { useUiStore } from '@/stores/ui';

interface ShareTarget {
  productId: number;
  title: string;
}

function getShareUrl(productId: number): string {
  if (typeof window === 'undefined') return `/products/${productId}`;
  return `${window.location.origin}/products/${productId}`;
}

export function useProductShare({ productId, title }: ShareTarget) {
  const { t } = useTranslation();
  const addToast = useUiStore((s) => s.addToast);
  const [copied, setCopied] = useState(false);

  const url = getShareUrl(productId);
  const text = t('share.text', { title });
  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      triggerHaptic(8);
      addToast(t('share.copied'), 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      addToast(url, 'info');
    }
  };

  const nativeShare = async () => {
    if (!canNativeShare) {
      await copyLink();
      return;
    }
    try {
      await navigator.share({ title, text, url });
    } catch {
      // User cancelled share sheet
    }
  };

  const links = {
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    x: `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
  };

  return { url, text, canNativeShare, copied, copyLink, nativeShare, links };
}

interface ShareButtonProps extends ShareTarget {
  className?: string;
}

/** Compact icon share button for TopBar right slot and featured carousel cards. */
export function ShareButton({ productId, title, className }: ShareButtonProps) {
  const { t } = useTranslation();
  const { nativeShare } = useProductShare({ productId, title });

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void nativeShare();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={t('share.share')}
      className={cn(
        'focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface/90 text-textPrimary shadow-xs backdrop-blur-sm transition-colors hover:bg-surfaceMuted active:scale-95',
        className
      )}
    >
      <Share2 className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

/** Full social sharing row rendered on ProductDetailScreen below description. */
export function ShareRow({ productId, title }: ShareTarget) {
  const { t } = useTranslation();
  const { canNativeShare, copied, copyLink, nativeShare, links } =
    useProductShare({ productId, title });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {canNativeShare && (
          <button
            type="button"
            onClick={() => void nativeShare()}
            className="focus-ring inline-flex min-h-tap items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-accentHover active:scale-95"
          >
            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('share.share')}</span>
          </button>
        )}

        <a
          href={links.telegram}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring inline-flex min-h-tap items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-textPrimary transition-colors hover:bg-surfaceMuted"
        >
          <Send className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
          <span>{t('share.telegram')}</span>
        </a>

        <a
          href={links.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring inline-flex min-h-tap items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-textPrimary transition-colors hover:bg-surfaceMuted"
        >
          <MessageCircle className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
          <span>{t('share.whatsapp')}</span>
        </a>

        <a
          href={links.facebook}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring inline-flex min-h-tap items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-textPrimary transition-colors hover:bg-surfaceMuted"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-4 w-4 text-textPrimary shrink-0"
            aria-hidden="true"
          >
            <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.2-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5z" />
          </svg>
          <span>{t('share.facebook')}</span>
        </a>

        <a
          href={links.x}
          target="_blank"
          rel="noopener noreferrer"
          className="focus-ring inline-flex min-h-tap items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-textPrimary transition-colors hover:bg-surfaceMuted"
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            className="h-3.5 w-3.5 text-textPrimary shrink-0"
            aria-hidden="true"
          >
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          <span>{t('share.x')}</span>
        </a>

        <button
          type="button"
          onClick={() => void copyLink()}
          className="focus-ring inline-flex min-h-tap items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-textPrimary transition-colors hover:bg-surfaceMuted"
        >
          {copied ? (
            <Check className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4 text-textSecondary shrink-0" aria-hidden="true" />
          )}
          <span>{copied ? t('share.copied') : t('share.copy')}</span>
        </button>
      </div>
    </div>
  );
}
