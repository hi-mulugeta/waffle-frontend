import { FileText, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Card } from '@/components/ui/Card';

const TERM_SECTIONS = [
  'eligibility',
  'entries',
  'draws',
  'refunds',
  'delivery',
  'conduct',
] as const;

export function TermsScreen() {
  const { t } = useTranslation();

  return (
    <AppShell title={t('terms.title')} backTo="/" showFooter>
      <PageContainer className="mx-auto max-w-3xl">
        <Card className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2 border-b border-border pb-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-accentSubtle px-3 py-1 text-xs font-semibold text-accent">
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t('terms.updated')}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-textPrimary">
              {t('terms.title')}
            </h2>
            <p className="text-sm leading-relaxed text-textSecondary">
              {t('terms.intro')}
            </p>
          </div>

          <div className="space-y-5">
            {TERM_SECTIONS.map((key) => (
              <section key={key} className="space-y-1.5">
                <h3 className="font-display text-base font-bold text-textPrimary">
                  {t(`terms.sections.${key}_title`)}
                </h3>
                <p className="text-sm leading-relaxed text-textSecondary">
                  {t(`terms.sections.${key}_body`)}
                </p>
              </section>
            ))}
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-successSubtle/70 px-4 py-3 text-xs font-semibold text-success">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t('marketing.trust_fair')}</span>
          </div>
        </Card>
      </PageContainer>
    </AppShell>
  );
}
