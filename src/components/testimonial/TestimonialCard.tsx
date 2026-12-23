import { MapPin, Quote } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import type { Testimonial } from '@/types/api';

interface TestimonialCardProps {
  testimonial: Testimonial;
  className?: string;
}

function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] ?? '')
    .join('')
    .toUpperCase();
}

export function TestimonialCard({
  testimonial,
  className,
}: TestimonialCardProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const isLong = testimonial.quote.length > 150;

  return (
    <Card
      className={cn(
        'flex h-full flex-col justify-between gap-4 rounded-lg border border-border bg-surface p-5 shadow-sm',
        className
      )}
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {testimonial.photo_url ? (
              <img
                src={testimonial.photo_url}
                alt={testimonial.display_name}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-full border border-border object-cover"
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-accentSubtle text-base font-bold text-accent"
              >
                {getInitials(testimonial.display_name) || 'ዋ'}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate font-display text-base font-bold text-textPrimary">
                {testimonial.display_name}
              </p>
              {testimonial.city && (
                <p className="inline-flex items-center gap-1 text-xs text-textSecondary">
                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>{testimonial.city}</span>
                </p>
              )}
            </div>
          </div>

          {testimonial.product_image_url && (
            <img
              src={testimonial.product_image_url}
              alt=""
              loading="lazy"
              className="h-11 w-11 shrink-0 rounded-md border border-border object-cover"
            />
          )}
        </div>

        <div className="relative pl-5">
          <Quote
            className="absolute left-0 top-1 h-4 w-4 text-accent/50"
            aria-hidden="true"
          />
          <p
            className={cn(
              'text-sm text-textSecondary italic',
              !expanded && 'line-clamp-4'
            )}
          >
            &ldquo;{testimonial.quote}&rdquo;
          </p>
        </div>
      </div>

      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="focus-ring w-fit rounded-sm text-xs font-semibold text-accent hover:underline"
        >
          {expanded ? t('testimonials.read_less') : t('testimonials.read_more')}
        </button>
      )}
    </Card>
  );
}
