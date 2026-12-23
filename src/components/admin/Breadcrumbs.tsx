import { ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router-dom';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
  if (items.length === 0) return null;

  const hasOverflow = items.length > 2;

  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-xs sm:text-sm">
      <ol className="flex flex-wrap items-center gap-1.5 text-textSecondary">
        {hasOverflow && (
          <li className="flex items-center gap-1.5 sm:hidden" aria-hidden="true">
            <span>…</span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          </li>
        )}

        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const hiddenOnMobile = hasOverflow && idx < items.length - 2;

          return (
            <Fragment key={`${item.label}-${idx}`}>
              <li
                className={
                  hiddenOnMobile
                    ? 'hidden sm:flex items-center gap-1.5 min-w-0'
                    : 'flex items-center gap-1.5 min-w-0'
                }
              >
                {item.to && !isLast ? (
                  <Link
                    to={item.to}
                    className="focus-ring rounded hover:text-textPrimary transition-colors truncate max-w-[160px] sm:max-w-[220px]"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={
                      isLast
                        ? 'font-semibold text-textPrimary truncate max-w-[200px] sm:max-w-xs'
                        : 'truncate max-w-[160px]'
                    }
                  >
                    {item.label}
                  </span>
                )}
                {!isLast && (
                  <ChevronRight
                    className="h-3.5 w-3.5 shrink-0 text-textSecondary/70"
                    aria-hidden="true"
                  />
                )}
              </li>
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
