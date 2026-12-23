import { Dices, HelpCircle, Layers } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/Badge';
import type { DrawRule } from '@/types/api';

interface RuleBadgeProps {
  rule: DrawRule;
}

const iconMap: Record<DrawRule, typeof Dices> = {
  random: Dices,
  weighted: Layers,
  skill: HelpCircle,
};

export function RuleBadge({ rule }: RuleBadgeProps) {
  const { t } = useTranslation();
  const Icon = iconMap[rule];

  return (
    <Badge variant="neutral">
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{t(`products.rule.${rule}`)}</span>
    </Badge>
  );
}
