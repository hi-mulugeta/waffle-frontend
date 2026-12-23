import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { triggerHaptic } from '@/lib/format';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-white hover:bg-accentHover shadow-xs',
  secondary:
    'bg-surface text-textPrimary border border-border hover:bg-surfaceMuted',
  ghost: 'bg-transparent text-accent hover:bg-accentSubtle/60',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'py-2 px-3 text-sm min-h-tap',
  md: 'py-3 px-4 text-base min-h-tap',
  lg: 'py-4 px-5 text-base min-h-tap',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className,
  onClick,
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isDisabled = disabled || loading;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isDisabled) return;
    if (variant === 'primary') {
      triggerHaptic(10);
    }
    onClick?.(e);
  };

  return (
    <button
      type={type}
      disabled={isDisabled}
      onClick={handleClick}
      className={cn(
        'focus-ring inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {loading && (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
      )}
      <span className={cn('inline-flex items-center gap-2', loading && 'opacity-80')}>
        {children}
      </span>
    </button>
  );
}
