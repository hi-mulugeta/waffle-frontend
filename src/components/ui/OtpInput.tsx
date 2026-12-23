import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/cn';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  disabled?: boolean;
  error?: string;
}

export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  disabled = false,
  error,
}: OtpInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const focusIndex = (idx: number) => {
    const clamped = Math.max(0, Math.min(length - 1, idx));
    inputRefs.current[clamped]?.focus();
    inputRefs.current[clamped]?.select();
  };

  const updateAt = (idx: number, char: string) => {
    const clean = char.replace(/\D/g, '');
    if (!clean) return;

    if (clean.length > 1) {
      const nextValue = clean.slice(0, length);
      onChange(nextValue);
      if (nextValue.length === length) {
        onComplete?.(nextValue);
      } else {
        focusIndex(nextValue.length);
      }
      return;
    }

    const nextDigits = [...digits];
    nextDigits[idx] = clean;
    const nextValue = nextDigits.join('');
    onChange(nextValue);

    if (idx < length - 1) {
      focusIndex(idx + 1);
    }

    if (nextValue.length === length && /^\d+$/.test(nextValue)) {
      onComplete?.(nextValue);
    }
  };

  const handleKeyDown = (
    idx: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const nextDigits = [...digits];
      if (nextDigits[idx]) {
        nextDigits[idx] = '';
        onChange(nextDigits.join(''));
      } else if (idx > 0) {
        nextDigits[idx - 1] = '';
        onChange(nextDigits.join(''));
        focusIndex(idx - 1);
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      focusIndex(idx - 1);
    } else if (e.key === 'ArrowRight' && idx < length - 1) {
      focusIndex(idx + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '');
    if (pasted) {
      const nextValue = pasted.slice(0, length);
      onChange(nextValue);
      if (nextValue.length === length) {
        onComplete?.(nextValue);
      } else {
        focusIndex(nextValue.length);
      }
    }
  };

  return (
    <div className="space-y-2">
      <div
        className="grid grid-cols-6 gap-2"
        role="group"
        aria-label="6-digit verification code"
      >
        {digits.map((digit, idx) => (
          <motion.div
            key={idx}
            animate={digit ? { scale: [1, 1.08, 1] } : { scale: 1 }}
            transition={{ duration: 0.16 }}
          >
            <input
              ref={(el) => {
                inputRefs.current[idx] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={idx === 0 ? 'one-time-code' : 'off'}
              maxLength={length}
              disabled={disabled}
              value={digit}
              aria-label={`Digit ${idx + 1}`}
              aria-invalid={Boolean(error)}
              onChange={(e) => updateAt(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={handlePaste}
              onFocus={(e) => e.currentTarget.select()}
              className={cn(
                'focus-ring h-12 w-full rounded-md border bg-surface text-center text-xl font-semibold tabular-nums text-textPrimary transition-colors disabled:opacity-50',
                error
                  ? 'border-error'
                  : digit
                    ? 'border-accent bg-accentSubtle/30'
                    : 'border-border'
              )}
            />
          </motion.div>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-error text-center">
          {error}
        </p>
      )}
    </div>
  );
}
