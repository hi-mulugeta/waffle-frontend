import type { ReactNode } from 'react';
import { Button } from './Button';
import { JebenaIcon } from './Spinner';

interface EmptyStateProps {
  title: string;
  body: string;
  ctaLabel?: string;
  onCta?: () => void;
  illustration?: ReactNode;
}

export function EmptyState({
  title,
  body,
  ctaLabel,
  onCta,
  illustration,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-border bg-surface px-5 py-10 text-center shadow-sm">
      <div className="mb-4 flex h-24 w-24 items-center justify-center rounded-full bg-background">
        {illustration ?? <JebenaIcon steaming className="h-16 w-16" />}
      </div>
      <h2 className="text-lg font-semibold text-textPrimary">{title}</h2>
      <p className="mt-2 max-w-xs text-sm text-textSecondary line-clamp-2">
        {body}
      </p>
      {ctaLabel && onCta && (
        <div className="mt-5">
          <Button variant="secondary" size="md" onClick={onCta}>
            {ctaLabel}
          </Button>
        </div>
      )}
    </div>
  );
}
