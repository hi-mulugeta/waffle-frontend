import { Info, Send } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Breadcrumbs } from '@/components/admin/Breadcrumbs';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { useSmsTest } from '@/hooks/queries/wins';
import { isValidEthiopianLocal, toEthiopianE164 } from '@/lib/format';
import { useUiStore } from '@/stores/ui';
import type { SmsTestResponse } from '@/types/api';

export function AdminDevToolsScreen() {
  const { t } = useTranslation();
  const addToast = useUiStore((s) => s.addToast);
  const smsTest = useSmsTest();

  const [phoneLocal, setPhoneLocal] = useState('');
  const [message, setMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<SmsTestResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isValidEthiopianLocal(phoneLocal)) {
      setErrorMsg(t('auth.invalid_phone'));
      return;
    }

    try {
      const res = await smsTest.mutateAsync({
        phone: toEthiopianE164(phoneLocal),
        message: message.trim() || undefined,
      });
      setResult(res);
      if (res.provider === 'mock') {
        addToast(t('admin.winners.force_mock'), 'info');
      } else {
        addToast(t('admin.dev_tools.sent', { provider: res.provider }), 'success');
      }
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('admin.dev_tools.failed');
      setErrorMsg(msg);
      addToast(msg, 'error');
    }
  };

  return (
    <AppShell title={t('admin.dev_tools.title')} backTo="/admin">
      <PageContainer className="mx-auto max-w-2xl">
        <Breadcrumbs
          items={[
            { label: t('admin.breadcrumb.admin'), to: '/admin' },
            { label: t('admin.breadcrumb.dev_tools') },
          ]}
        />

        <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warningSubtle p-3.5 text-xs text-warning">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{t('admin.dev_tools.dev_only_note')}</p>
        </div>

        <Section title={t('admin.dev_tools.sms_test')}>
          <Card className="p-6 space-y-5">
            <p className="text-sm text-textSecondary">
              {t('admin.dev_tools.sms_test_desc')}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <PhoneInput
                label={t('admin.dev_tools.phone')}
                value={phoneLocal}
                onChange={setPhoneLocal}
              />

              <div className="space-y-1">
                <label
                  htmlFor="sms-test-msg"
                  className="block text-sm font-medium text-textPrimary"
                >
                  {t('admin.dev_tools.message')}
                </label>
                <textarea
                  id="sms-test-msg"
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t('admin.dev_tools.message_default')}
                  className="focus-ring w-full rounded-md border border-border bg-surface px-4 py-3 text-sm text-textPrimary placeholder:text-textSecondary/70"
                />
              </div>

              {errorMsg && (
                <p className="rounded-md bg-errorSubtle px-3 py-2 text-xs font-medium text-error">
                  {errorMsg}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={smsTest.isPending}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>
                  {smsTest.isPending
                    ? t('admin.dev_tools.sending')
                    : t('admin.dev_tools.send')}
                </span>
              </Button>
            </form>

            {result && (
              <div className="space-y-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={result.provider === 'mock' ? 'warning' : 'success'}>
                    {result.provider}
                  </Badge>
                  <span className="text-xs font-mono text-textSecondary">
                    {result.provider === 'mock' && !result.message_id
                      ? t('admin.dev_tools.mock_no_id')
                      : `${t('admin.dev_tools.message_id')}: ${result.message_id ?? '—'}`}
                  </span>
                </div>

                {result.provider === 'mock' && (
                  <div className="flex items-start gap-2 rounded-lg bg-surfaceMuted p-3 text-xs text-textSecondary">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <p>{t('admin.dev_tools.mock_note')}</p>
                  </div>
                )}
              </div>
            )}
          </Card>
        </Section>
      </PageContainer>
    </AppShell>
  );
}
