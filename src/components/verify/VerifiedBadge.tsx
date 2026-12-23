import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';

interface VerifiedBadgeProps {
  productId: number;
  verified?: boolean;
  asLink?: boolean;
}

export function VerifiedBadge({
  productId,
  verified = true,
  asLink = true,
}: VerifiedBadgeProps) {
  const { t } = useTranslation();

  const content = (
    <Badge variant={verified ? 'success' : 'warning'}>
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{verified ? t('draw.verified') : t('draw.verify.title')}</span>
    </Badge>
  );

  if (!asLink) return content;

  return (
    <Link
      to={`/products/${productId}/verify`}
      className="focus-ring inline-flex rounded-full"
    >
      {content}
    </Link>
  );
}
