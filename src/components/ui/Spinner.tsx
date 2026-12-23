import { cn } from '@/lib/cn';

interface SpinnerProps {
  variant?: 'dots' | 'jebena' | 'ring';
  className?: string;
  label?: string;
}

export function JebenaIcon({
  className,
  steaming = false,
}: {
  className?: string;
  steaming?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={cn('h-10 w-10', className)}
    >
      {steaming && (
        <g stroke="#C8452B" strokeWidth="2.2" strokeLinecap="round">
          <path
            d="M27 12c0-3 2-3 2-6"
            className="animate-steam-rise"
          />
          <path
            d="M34 11c0-3 2-3 2-6"
            className="animate-steam-rise"
            style={{ animationDelay: '0.4s' }}
          />
        </g>
      )}
      {/* Jebena spout */}
      <path
        d="M24 34c-6-2-9-6-10-12"
        stroke="#C8452B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Jebena handle */}
      <path
        d="M40 31c6-2 9 2 9 8 0 5-3 9-8 10"
        stroke="#C8452B"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Neck */}
      <path
        d="M27 19h10l-1.5 11h-7L27 19z"
        fill="#F6E3DD"
        stroke="#C8452B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      {/* Cap */}
      <path
        d="M26 19c2-4 10-4 12 0"
        stroke="#C8452B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* Round body */}
      <circle
        cx="32"
        cy="42"
        r="12"
        fill="#F6E3DD"
        stroke="#C8452B"
        strokeWidth="2.5"
      />
      {/* Decorative band */}
      <path
        d="M22 42h20"
        stroke="#C8452B"
        strokeWidth="2"
        strokeDasharray="3 2"
      />
      {/* Base */}
      <path
        d="M24 55h16"
        stroke="#A83820"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Spinner({
  variant = 'dots',
  className,
  label = 'Loading',
}: SpinnerProps) {
  if (variant === 'jebena') {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn('inline-flex flex-col items-center gap-1', className)}
      >
        <JebenaIcon steaming className="h-10 w-10" />
      </div>
    );
  }

  if (variant === 'ring') {
    return (
      <div
        role="status"
        aria-label={label}
        className={cn(
          'h-6 w-6 animate-spin rounded-full border-2 border-accentSubtle border-t-accent',
          className
        )}
      />
    );
  }

  return (
    <div
      role="status"
      aria-label={label}
      className={cn('inline-flex items-center gap-2', className)}
    >
      {[0, 1, 2].map((idx) => (
        <span
          key={idx}
          className="h-2.5 w-2.5 rounded-full bg-accent animate-dot-bounce"
          style={{ animationDelay: `${idx * 0.16}s` }}
        />
      ))}
    </div>
  );
}
