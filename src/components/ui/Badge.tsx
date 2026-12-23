import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import type { BadgeVariant } from '@/lib/format';

interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: 'bg-surfaceMuted text-textSecondary',
  success: 'bg-successSubtle text-success',
  warning: 'bg-warningSubtle text-warning',
  error: 'bg-errorSubtle text-error',
  accent: 'bg-accentSubtle text-accent',
};

export function Badge({
  variant = 'neutral',
  children,
  className,
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap',
        variantClasses[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
