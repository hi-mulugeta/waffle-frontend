import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { OtpInput } from '@/components/ui/OtpInput';
import { PhoneInput } from '@/components/ui/PhoneInput';
import { useRequestOtp, useVerifyOtp } from '@/hooks/queries/auth';
import {
  formatDisplayPhone,
  isValidEthiopianLocal,
  toEthiopianE164,
} from '@/lib/format';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';

type Step = 'phone' | 'otp';

export function LoginScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const stateReturnTo = (location.state as { returnTo?: string } | null)?.returnTo;
  const queryNext = searchParams.get('next');
  const candidate = stateReturnTo ?? queryNext;
  const safeNext =
    candidate && candidate.startsWith('/') && !candidate.startsWith('//')
      ? candidate
      : '/';

  const token = useAuthStore((s) => s.token);
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const addToast = useUiStore((s) => s.addToast);

  const [step, setStep] = useState<Step>('phone');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isNewUser, setIsNewUser] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  const requestOtp = useRequestOtp();
  const verifyOtp = useVerifyOtp();

  useEffect(() => {
    if (token) {
      navigate(safeNext, { replace: true });
    }
  }, [token, navigate, safeNext]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setResendSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const e164Phone = toEthiopianE164(phoneDigits);

  const handleToggleLocale = (nextLocale: 'am' | 'en') => {
    setLocale(nextLocale);
    i18n.changeLanguage(nextLocale);
  };

  const handleRequestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setPhoneError('');

    if (!isValidEthiopianLocal(phoneDigits)) {
      setPhoneError(t('auth.phone.invalid'));
      return;
    }

    try {
      const res = await requestOtp.mutateAsync({ phone: e164Phone });
      setIsNewUser(res.is_new_user);
      setOtp('');
      setOtpError('');
      setResendSeconds(60);
      setStep('otp');
    } catch (err) {
      const normalized = err as { status?: number; message?: string };
      if (normalized.status === 429) {
        setPhoneError(t('errors.rate_limited'));
      } else {
        setPhoneError(normalized.message || t('errors.generic'));
      }
    }
  };

  const handleVerifyOtp = async (codeToVerify?: string) => {
    const code = codeToVerify ?? otp;
    if (code.length !== 6) return;
    setOtpError('');

    try {
      await verifyOtp.mutateAsync({ phone: e164Phone, otp: code });
      if (isNewUser) {
        addToast(t('auth.otp.welcome_new'), 'success');
      }
      navigate(safeNext, { replace: true });
    } catch (err) {
      const normalized = err as { status?: number; message?: string };
      if (normalized.status === 429) {
        setOtpError(t('errors.rate_limited'));
      } else {
        setOtpError(normalized.message || t('auth.otp.invalid'));
      }
      setOtp('');
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Editorial Showcase Panel (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-6 espresso-mesh flex-col justify-between p-12 text-white">
        <Link to="/" className="inline-flex items-center gap-3 w-fit">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-white font-bold text-xl shadow-glow">
            ዋ
          </span>
          <span className="font-display text-2xl font-extrabold">
            {t('app.name')}
          </span>
        </Link>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-gold">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t('marketing.hero_badge')}</span>
          </div>
          <h1 className="font-display text-4xl font-extrabold leading-tight">
            {t('marketing.login_panel_title')}
          </h1>
          <p className="text-base text-white/75">
            {t('marketing.login_panel_body')}
          </p>
          <ul className="space-y-3 pt-2 text-sm text-white/90">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-gold shrink-0" aria-hidden="true" />
              <span>{t('marketing.trust_chapa')}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-gold shrink-0" aria-hidden="true" />
              <span>{t('marketing.trust_fair')}</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-white/50">
          {t('app.copyright', { year: new Date().getFullYear() })}
        </p>
      </aside>

      {/* Right Auth Column */}
      <div className="flex flex-1 flex-col lg:col-span-6">
        <div className="waffle-weave-bar lg:hidden" aria-hidden="true" />
        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-between px-4 py-8 sm:px-6 lg:py-12">
          <div className="flex items-center justify-between">
            <Link
              to="/"
              className="focus-ring inline-flex min-h-tap items-center gap-1.5 rounded-full px-3 text-sm font-medium text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t('nav.home')}</span>
            </Link>
          </div>

          <div className="flex-1 flex flex-col justify-center space-y-8 py-6">
            {/* Mobile Brand Header */}
            <div className="flex lg:hidden flex-col items-center text-center space-y-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-accent text-white shadow-glow">
                <span className="text-2xl font-bold" aria-hidden="true">
                  ዋ
                </span>
              </div>
              <div className="space-y-1">
                <h1 className="font-display text-3xl font-extrabold text-textPrimary">
                  {t('app.name')}
                </h1>
                <p className="text-sm text-textSecondary">{t('app.tagline')}</p>
              </div>
            </div>

            <Card className="p-6 shadow-md">
              {step === 'phone' ? (
                <motion.form
                  key="phone-step"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleRequestOtp}
                  className="space-y-5"
                >
                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-bold text-textPrimary">
                      {t('auth.login.title')}
                    </h2>
                    <p className="text-sm text-textSecondary">
                      {t('auth.login.subtitle')}
                    </p>
                  </div>

                  <PhoneInput
                    label={t('auth.phone.label')}
                    value={phoneDigits}
                    onChange={(digits) => {
                      setPhoneDigits(digits);
                      if (phoneError) setPhoneError('');
                    }}
                    placeholder={t('auth.phone.placeholder')}
                    helperText={t('auth.phone.helper')}
                    error={phoneError}
                    disabled={requestOtp.isPending}
                    autoFocus
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={requestOtp.isPending}
                    className={requestOtp.isPending ? 'animate-pulse' : undefined}
                  >
                    {requestOtp.isPending
                      ? t('auth.login.sending')
                      : t('auth.login.send_otp')}
                  </Button>
                </motion.form>
              ) : (
                <motion.div
                  key="otp-step"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setStep('phone');
                      setOtp('');
                      setOtpError('');
                    }}
                    className="focus-ring -ml-2 inline-flex min-h-tap items-center gap-1 rounded-md px-2 text-sm font-medium text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>{t('auth.otp.change_phone')}</span>
                  </button>

                  <div className="space-y-1">
                    <h2 className="font-display text-xl font-bold text-textPrimary">
                      {t('auth.otp.title')}
                    </h2>
                    <p className="text-sm text-textSecondary">
                      {t('auth.otp.subtitle', {
                        phone: formatDisplayPhone(e164Phone),
                      })}
                    </p>
                  </div>

                  <OtpInput
                    value={otp}
                    onChange={(val) => {
                      setOtp(val);
                      if (otpError) setOtpError('');
                    }}
                    onComplete={(code) => handleVerifyOtp(code)}
                    disabled={verifyOtp.isPending}
                    error={otpError}
                  />

                  <Button
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={otp.length !== 6}
                    loading={verifyOtp.isPending}
                    onClick={() => handleVerifyOtp()}
                  >
                    {verifyOtp.isPending
                      ? t('auth.otp.verifying')
                      : t('auth.otp.verify')}
                  </Button>

                  <div className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={resendSeconds > 0 || requestOtp.isPending}
                      onClick={() => handleRequestOtp()}
                    >
                      {resendSeconds > 0
                        ? t('auth.otp.resend_in', { seconds: resendSeconds })
                        : t('auth.otp.resend')}
                    </Button>
                  </div>
                </motion.div>
              )}
            </Card>

            <p className="flex items-center justify-center gap-1.5 text-xs text-textSecondary">
              <ShieldCheck className="h-4 w-4 text-success" aria-hidden="true" />
              <span>{t('auth.login.secure_note')}</span>
            </p>
          </div>

          <footer className="pt-4 flex justify-center">
            <div
              role="group"
              aria-label={t('profile.language')}
              className="inline-flex rounded-full border border-border bg-surface p-1 shadow-xs"
            >
              <button
                type="button"
                onClick={() => handleToggleLocale('am')}
                className={`focus-ring min-h-tap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  locale === 'am'
                    ? 'bg-ink text-white'
                    : 'text-textSecondary hover:text-textPrimary'
                }`}
              >
                {t('profile.language_am')}
              </button>
              <button
                type="button"
                onClick={() => handleToggleLocale('en')}
                className={`focus-ring min-h-tap rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  locale === 'en'
                    ? 'bg-ink text-white'
                    : 'text-textSecondary hover:text-textPrimary'
                }`}
              >
                {t('profile.language_en')}
              </button>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}
