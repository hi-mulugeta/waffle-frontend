import { ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useUiStore } from '@/stores/ui';

export function Footer() {
  const { t, i18n } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const year = new Date().getFullYear();

  const switchLocale = (next: 'am' | 'en') => {
    setLocale(next);
    i18n.changeLanguage(next);
  };

  return (
    <footer className="mt-16 border-t border-border bg-surface pb-20 md:pb-0">
      <div className="mx-auto max-w-site px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:items-start">
          <div className="space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-accent text-white font-bold"
                aria-hidden="true"
              >
                ዋ
              </span>
              <span className="font-display text-lg font-extrabold text-textPrimary">
                {t('app.name')}
              </span>
            </Link>
            <p className="max-w-xs text-sm text-textSecondary">
              {t('app.footer_tagline')}
            </p>
          </div>

          <div className="flex flex-wrap gap-8 text-sm">
            <div className="space-y-2">
              <p className="font-semibold text-textPrimary">{t('products.title')}</p>
              <ul className="space-y-1.5 text-textSecondary">
                <li>
                  <Link to="/" className="hover:text-accent transition-colors">
                    {t('marketing.all_waffles_title')}
                  </Link>
                </li>
                <li>
                  <Link to="/me/entries" className="hover:text-accent transition-colors">
                    {t('nav.my_entries')}
                  </Link>
                </li>
                <li>
                  <Link to="/me/entries?tab=wins" className="hover:text-accent transition-colors">
                    {t('nav.wins')}
                  </Link>
                </li>
              </ul>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-textPrimary">{t('footer.legal_heading')}</p>
              <ul className="space-y-1.5 text-textSecondary">
                <li>
                  <Link to="/verify" className="hover:text-accent transition-colors">
                    {t('footer.verify')}
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-accent transition-colors">
                    {t('footer.terms')}
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-accent transition-colors">
                    {t('footer.contact')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="space-y-3 md:text-right">
            <div className="inline-flex items-center gap-2 rounded-full bg-successSubtle px-3 py-1.5 text-xs font-semibold text-success">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t('marketing.trust_fair')}</span>
            </div>
            <div className="flex md:justify-end gap-2">
              <button
                type="button"
                onClick={() => switchLocale('am')}
                className={`focus-ring rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  locale === 'am'
                    ? 'bg-ink text-white'
                    : 'bg-surfaceMuted text-textSecondary hover:text-textPrimary'
                }`}
              >
                አማርኛ
              </button>
              <button
                type="button"
                onClick={() => switchLocale('en')}
                className={`focus-ring rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  locale === 'en'
                    ? 'bg-ink text-white'
                    : 'bg-surfaceMuted text-textSecondary hover:text-textPrimary'
                }`}
              >
                English
              </button>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-6 text-xs text-textSecondary flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p>{t('app.copyright', { year })}</p>
          <p>{t('marketing.trust_chapa')}</p>
        </div>
      </div>
    </footer>
  );
}
