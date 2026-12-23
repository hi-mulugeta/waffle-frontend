import { useId } from 'react';
import { cn } from '@/lib/cn';
import { formatEthiopianPhoneLocal } from '@/lib/format';

interface PhoneInputProps {
  label: string;
  value: string;
  onChange: (rawDigits: string) => void;
  placeholder?: string;
  helperText?: string;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

export function PhoneInput({
  label,
  value,
  onChange,
  placeholder = '91 234 5678',
  helperText,
  error,
  disabled = false,
  autoFocus = false,
}: PhoneInputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const helperId = `${id}-helper`;

  const displayValue = formatEthiopianPhoneLocal(value);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let digits = e.target.value.replace(/\D/g, '');
    if (digits.startsWith('251')) {
      digits = digits.slice(3);
    } else if (digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    onChange(digits.slice(0, 9));
  };

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-sm font-medium text-textPrimary">
        {label}
      </label>
      <div
        className={cn(
          'flex min-h-tap w-full items-center overflow-hidden rounded-md border bg-surface transition-colors focus-within:ring-2 focus-within:ring-accent focus-within:ring-offset-2 focus-within:ring-offset-background',
          error ? 'border-error' : 'border-border',
          disabled && 'opacity-50'
        )}
      >
        <span
          className="inline-flex h-full shrink-0 items-center gap-2 border-r border-border bg-surfaceMuted px-3 py-3 text-base font-medium text-textPrimary select-none"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 24 16"
            className="h-4 w-6 rounded-sm"
            aria-hidden="true"
          >
            <rect width="24" height="5.34" y="0" fill="#2E7D32" />
            <rect width="24" height="5.34" y="5.33" fill="#FBC02D" />
            <rect width="24" height="5.34" y="10.66" fill="#C62828" />
            <circle cx="12" cy="8" r="3" fill="#1565C0" />
            <circle cx="12" cy="8" r="1.4" fill="#FBC02D" />
          </svg>
          <span className="tabular-nums">+251</span>
        </span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          autoFocus={autoFocus}
          disabled={disabled}
          value={displayValue}
          onChange={handleChange}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? errorId : helperText ? helperId : undefined
          }
          className="w-full min-h-tap bg-transparent px-4 py-3 text-base tabular-nums tracking-wide text-textPrimary placeholder:text-textSecondary/60 focus:outline-none"
        />
      </div>
      {helperText && !error && (
        <p id={helperId} className="text-xs text-textSecondary">
          {helperText}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-error">
          {error}
        </p>
      )}
    </div>
  );
}
