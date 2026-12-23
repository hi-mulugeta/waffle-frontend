import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import am from './am.json';
import en from './en.json';

function getInitialLocale(): 'am' | 'en' {
  try {
    const saved = localStorage.getItem('waffle_locale');
    if (saved === 'en' || saved === 'am') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'am';
}

const initialLocale = getInitialLocale();

if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLocale;
}

i18n.use(initReactI18next).init({
  resources: {
    am: { translation: am },
    en: { translation: en },
  },
  lng: initialLocale,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
