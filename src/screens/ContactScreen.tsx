import { Clock, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useUiStore } from '@/stores/ui';

export function ContactScreen() {
  const { t } = useTranslation();
  const addToast = useUiStore((s) => s.addToast);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState('payment');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent(`[Waffle Support - ${topic}] ${name || 'User'}`);
    const body = encodeURIComponent(
      `Name: ${name || '-'}\nPhone: ${phone || '-'}\nTopic: ${topic}\n\n${message}`
    );
    window.location.href = `mailto:${t('contact.email_value')}?subject=${subject}&body=${body}`;
    addToast(t('contact.sent_toast'), 'info');
  };

  return (
    <AppShell title={t('contact.title')} backTo="/" showFooter>
      <PageContainer className="mx-auto max-w-4xl">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:items-start">
          {/* Contact Details */}
          <div className="space-y-4 md:col-span-5">
            <Card className="p-6 space-y-5">
              <div className="space-y-1.5">
                <h2 className="font-display text-2xl font-extrabold text-textPrimary">
                  {t('contact.title')}
                </h2>
                <p className="text-sm text-textSecondary">
                  {t('contact.subtitle')}
                </p>
              </div>

              <div className="space-y-3 border-t border-border pt-4 text-sm">
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-textPrimary">{t('contact.email_label')}</p>
                    <a
                      href={`mailto:${t('contact.email_value')}`}
                      className="text-textSecondary hover:text-accent"
                    >
                      {t('contact.email_value')}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-textPrimary">{t('contact.phone_label')}</p>
                    <p className="text-textSecondary tabular-nums">{t('contact.phone_value')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-textPrimary">{t('contact.office_label')}</p>
                    <p className="text-textSecondary">{t('contact.office_value')}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  <div>
                    <p className="font-semibold text-textPrimary">
                      {t('contact.support_hours_title')}
                    </p>
                    <p className="text-textSecondary">{t('contact.support_hours_body')}</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-border pt-4 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-textSecondary">
                  {t('contact.quick_links_title')}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to="/verify"
                    className="focus-ring inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted"
                  >
                    <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" />
                    <span>{t('contact.verify_link')}</span>
                  </Link>
                  <Link
                    to="/terms"
                    className="focus-ring inline-flex items-center rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-textPrimary hover:bg-surfaceMuted"
                  >
                    {t('contact.terms_link')}
                  </Link>
                </div>
              </div>
            </Card>
          </div>

          {/* Message Form */}
          <div className="md:col-span-7">
            <Section title={t('contact.form_title')}>
              <Card className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <Input
                    label={t('contact.name_label')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t('contact.name_placeholder')}
                    required
                  />
                  <Input
                    label={t('contact.phone_input_label')}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t('contact.phone_placeholder')}
                  />
                  <div className="space-y-1">
                    <label
                      htmlFor="contact-topic"
                      className="block text-sm font-medium text-textPrimary"
                    >
                      {t('contact.topic_label')}
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="focus-ring w-full min-h-tap rounded-md border border-border bg-surface px-4 py-3 text-base text-textPrimary"
                    >
                      <option value="payment">{t('contact.topic_payment')}</option>
                      <option value="wallet">{t('contact.topic_wallet')}</option>
                      <option value="delivery">{t('contact.topic_delivery')}</option>
                      <option value="other">{t('contact.topic_other')}</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-medium text-textPrimary"
                    >
                      {t('contact.message_label')}
                    </label>
                    <textarea
                      id="contact-message"
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={t('contact.message_placeholder')}
                      required
                      className="focus-ring w-full rounded-md border border-border bg-surface px-4 py-3 text-sm text-textPrimary placeholder:text-textSecondary/70"
                    />
                  </div>
                  <Button type="submit" variant="primary" size="lg" fullWidth>
                    {t('contact.send')}
                  </Button>
                </form>
              </Card>
            </Section>
          </div>
        </div>
      </PageContainer>
    </AppShell>
  );
}
