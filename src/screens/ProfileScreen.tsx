import { useQueryClient } from '@tanstack/react-query';
import { Bell, ChevronRight, LogOut, Shield, Wallet } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { PageContainer } from '@/components/layout/PageContainer';
import { Section } from '@/components/layout/Section';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useMe, useUpdateMe } from '@/hooks/queries/auth';
import { useUnreadNotificationCount } from '@/hooks/queries/notifications';
import { useWallet } from '@/hooks/queries/wallet';
import { cn } from '@/lib/cn';
import { formatCurrency, formatDisplayPhone } from '@/lib/format';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { VALID_CITIES } from '@/types/api';

export function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const meQuery = useMe();
  const updateMe = useUpdateMe();
  const walletQuery = useWallet();
  const unreadQuery = useUnreadNotificationCount();
  const unreadCount = unreadQuery.data?.unread ?? 0;

  const storedUser = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const addToast = useUiStore((s) => s.addToast);

  const user = meQuery.data ?? storedUser;

  const [name, setName] = useState(user?.name ?? '');
  const [city, setCity] = useState(user?.city ?? '');

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setCity(user.city ?? '');
    }
  }, [user]);

  const handleLanguageChange = (next: 'am' | 'en') => {
    setLocale(next);
    i18n.changeLanguage(next);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateMe.mutateAsync({
        name: name.trim() || undefined,
        city: city || undefined,
      });
      addToast(t('profile.saved'), 'success');
    } catch (err) {
      const msg = (err as { message?: string })?.message || t('errors.generic');
      addToast(msg, 'error');
    }
  };

  const handleLogout = () => {
    logout();
    queryClient.clear();
    navigate('/login', { replace: true });
  };

  return (
    <AppShell title={t('profile.title')}>
      <PageContainer className="mx-auto max-w-xl">
        {/* User Identity Header */}
        <Card className="p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accentSubtle text-lg font-bold text-accent">
              {(user?.name || 'ዋ').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-textPrimary">
                {user?.name || formatDisplayPhone(user?.phone ?? '')}
              </p>
              <p className="text-xs text-textSecondary tabular-nums">
                {formatDisplayPhone(user?.phone ?? '')}
              </p>
            </div>
          </div>
          {/* Quick Account Links: Wallet & Notifications */}
        <Card className="divide-y divide-border overflow-hidden">
          <Link
            to="/me/wallet"
            className="focus-ring flex min-h-tap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surfaceMuted/50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accentSubtle text-accent">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-textPrimary">
                  {t('wallet.profile_row_label')}
                </p>
                <p className="text-xs text-textSecondary tabular-nums">
                  {walletQuery.data
                    ? t('wallet.profile_row_balance', {
                        balance: formatCurrency(walletQuery.data.balance, locale),
                      })
                    : '—'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {walletQuery.data?.status === 'frozen' && (
                <Badge variant="error">{t('wallet.status_frozen')}</Badge>
              )}
              <ChevronRight className="h-4 w-4 text-textSecondary" aria-hidden="true" />
            </div>
          </Link>

          <Link
            to="/me/notifications"
            className="focus-ring flex min-h-tap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surfaceMuted/50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surfaceMuted text-textPrimary">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-textPrimary">
                  {t('notifications.profile_row_label')}
                </p>
                {unreadCount > 0 && (
                  <p className="text-xs font-medium text-accent tabular-nums">
                    {t('notifications.profile_row_unread', { count: unreadCount })}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {unreadCount > 0 && (
                <Badge variant="accent">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
              )}
              <ChevronRight className="h-4 w-4 text-textSecondary" aria-hidden="true" />
            </div>
          </Link>
        </Card>

        {user?.role === 'admin' && (
            <Badge variant="accent">
              <Shield className="h-3 w-3" aria-hidden="true" />
              <span>{t('profile.role_admin')}</span>
            </Badge>
          )}
        </Card>

        {/* Quick Account Links: Wallet & Notifications */}
        <Card className="divide-y divide-border overflow-hidden">
          <Link
            to="/me/wallet"
            className="focus-ring flex min-h-tap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surfaceMuted/50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accentSubtle text-accent">
                <Wallet className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-textPrimary">
                  {t('wallet.profile_row_label')}
                </p>
                <p className="text-xs text-textSecondary tabular-nums">
                  {walletQuery.data
                    ? t('wallet.profile_row_balance', {
                        balance: formatCurrency(walletQuery.data.balance, locale),
                      })
                    : '—'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {walletQuery.data?.status === 'frozen' && (
                <Badge variant="error">{t('wallet.status_frozen')}</Badge>
              )}
              <ChevronRight className="h-4 w-4 text-textSecondary" aria-hidden="true" />
            </div>
          </Link>

          <Link
            to="/me/notifications"
            className="focus-ring flex min-h-tap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-surfaceMuted/50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surfaceMuted text-textPrimary">
                <Bell className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-textPrimary">
                  {t('notifications.profile_row_label')}
                </p>
                {unreadCount > 0 && (
                  <p className="text-xs font-medium text-accent tabular-nums">
                    {t('notifications.profile_row_unread', { count: unreadCount })}
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {unreadCount > 0 && (
                <Badge variant="accent">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Badge>
              )}
              <ChevronRight className="h-4 w-4 text-textSecondary" aria-hidden="true" />
            </div>
          </Link>
        </Card>

        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="focus-ring flex min-h-tap w-full items-center justify-center gap-2 rounded-md border border-border bg-surface px-4 py-3 text-sm font-semibold text-accent shadow-xs hover:bg-accentSubtle/40"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>{t('profile.open_admin')}</span>
          </Link>
        )}

        {/* Profile Form */}
        <Section title={t('profile.title')}>
          <Card className="p-4">
            <form onSubmit={handleSave} className="space-y-4">
              <Input
                label={t('profile.name')}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('profile.name_placeholder')}
              />

              <div className="space-y-1">
                <label
                  htmlFor="profile-city"
                  className="block text-sm font-medium text-textPrimary"
                >
                  {t('profile.city')}
                </label>
                <select
                  id="profile-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="focus-ring w-full min-h-tap rounded-md border border-border bg-surface px-4 py-3 text-base text-textPrimary"
                >
                  <option value="">{t('profile.city_placeholder')}</option>
                  {VALID_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                loading={updateMe.isPending}
              >
                {updateMe.isPending ? t('profile.saving') : t('profile.save')}
              </Button>
            </form>
          </Card>
        </Section>

        {/* Language Toggle */}
        <Section title={t('profile.language')}>
          <Card className="p-2">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={locale === 'am'}
                onClick={() => handleLanguageChange('am')}
                className={cn(
                  'focus-ring min-h-tap rounded-md px-4 py-2 text-sm font-medium transition-colors',
                  locale === 'am'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary'
                )}
              >
                {t('profile.language_am')}
              </button>
              <button
                type="button"
                aria-pressed={locale === 'en'}
                onClick={() => handleLanguageChange('en')}
                className={cn(
                  'focus-ring min-h-tap rounded-md px-4 py-2 text-sm font-medium transition-colors',
                  locale === 'en'
                    ? 'bg-accent text-white shadow-xs'
                    : 'text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary'
                )}
              >
                {t('profile.language_en')}
              </button>
            </div>
          </Card>
        </Section>

        {/* Logout */}
        <Button variant="secondary" fullWidth onClick={handleLogout}>
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>{t('auth.logout')}</span>
        </Button>
      </PageContainer>
    </AppShell>
  );
}
