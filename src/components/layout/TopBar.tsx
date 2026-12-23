import {
  ArrowLeft,
  Bell,
  Globe,
  LogIn,
  Search,
  Shield,
  X,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useUnreadNotificationCount } from '@/hooks/queries/notifications';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';

interface TopBarProps {
  title?: string;
  backTo?: string | number;
  rightAction?: ReactNode;
  showBrandMark?: boolean;
  className?: string;
}

export function TopBar({
  title,
  backTo,
  rightAction,
  showBrandMark = false,
  className,
}: TopBarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { t, i18n } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const token = useAuthStore((s) => s.token);
  const locale = useUiStore((s) => s.locale);
  const setLocale = useUiStore((s) => s.setLocale);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);
  const triggerHomeReset = useUiStore((s) => s.triggerHomeReset);
  const unreadQuery = useUnreadNotificationCount(Boolean(token));
  const unreadCount = unreadQuery.data?.unread ?? 0;

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab');

  const isHomeRoute = location.pathname === '/';
  const isHome = isHomeRoute || location.pathname.startsWith('/products/');
  const isEntries = location.pathname === '/me/entries' && currentTab !== 'wins';
  const isWins =
    (location.pathname === '/me/entries' && currentTab === 'wins') ||
    location.pathname.startsWith('/me/wins/');
  const isAdmin = location.pathname.startsWith('/admin');

  const toggleLocale = () => {
    const next = locale === 'am' ? 'en' : 'am';
    setLocale(next);
    i18n.changeLanguage(next);
  };

  const handleBack = () => {
    if (typeof backTo === 'string') navigate(backTo);
    else if (typeof backTo === 'number') navigate(backTo);
    else navigate(-1);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isHomeRoute) {
      navigate('/');
    } else {
      const target = document.getElementById('all-waffles');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const navLinks = [
    { to: '/', label: t('nav.home'), active: isHome },
    ...(token
      ? [
          { to: '/me/entries', label: t('nav.my_entries'), active: isEntries },
          { to: '/me/entries?tab=wins', label: t('nav.wins'), active: isWins },
        ]
      : []),
    ...(user?.role === 'admin'
      ? [{ to: '/admin', label: t('nav.admin'), active: isAdmin }]
      : []),
  ];

  return (
    <header
      className={cn(
        'sticky top-0 z-30 border-b border-border/80 bg-surface/95 backdrop-blur-md',
        className
      )}
    >
      <div className="waffle-weave-bar" aria-hidden="true" />
      <div className="mx-auto flex h-16 max-w-site items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand mark OR back button + screen title */}
        <div className="flex min-w-0 items-center gap-2.5 shrink-0">
          {backTo !== undefined && (
            <button
              type="button"
              onClick={handleBack}
              aria-label={t('common.back')}
              className="focus-ring -ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-textPrimary transition-colors hover:bg-surfaceMuted active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          {showBrandMark || backTo === undefined ? (
            <Link
              to="/"
              onClick={() => {
                triggerHomeReset();
                if (isHomeRoute) window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="focus-ring flex shrink-0 items-center gap-2.5 rounded-lg"
            >
              <span
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-base font-extrabold text-white shadow-xs"
                aria-hidden="true"
              >
                ዋ
              </span>
              <span className="font-display text-xl font-extrabold tracking-tight text-ink">
                {t('app.name')}
              </span>
            </Link>
          ) : (
            <h1 className="truncate font-display text-base sm:text-lg font-bold text-textPrimary max-w-[180px] sm:max-w-xs">
              {title}
            </h1>
          )}
        </div>

        {/* Center: Marketplace Search Pill on Home (desktop) OR clean nav links */}
        {isHomeRoute ? (
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-md mx-4"
            role="search"
          >
            <div className="relative w-full">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-textSecondary"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t('marketing.search_placeholder')}
                aria-label={t('marketing.search_placeholder')}
                className="focus-ring h-10 w-full rounded-full border border-border bg-background pl-10 pr-9 text-sm text-textPrimary placeholder:text-textSecondary/75 transition-colors focus:border-accent focus:bg-surface"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label={t('common.close')}
                  onClick={() => setSearchQuery('')}
                  className="focus-ring absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-textSecondary hover:bg-surfaceMuted"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </form>
        ) : (
          <nav
            aria-label={t('nav.primary_label')}
            className="hidden md:flex items-center gap-1"
          >
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                aria-current={link.active ? 'page' : undefined}
                className={cn(
                  'focus-ring rounded-full px-4 py-1.5 text-sm font-medium transition-colors',
                  link.active
                    ? 'bg-accentSubtle text-accent'
                    : 'text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        {/* Right: Quick Nav (desktop home), Actions, Locale Pill, Auth */}
        <div className="flex shrink-0 items-center gap-2">
          {isHomeRoute && token && (
            <nav
              aria-label={t('nav.primary_label')}
              className="hidden lg:flex items-center gap-1 mr-1"
            >
              <Link
                to="/me/entries"
                className="focus-ring rounded-full px-3 py-1.5 text-sm font-medium text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary"
              >
                {t('nav.my_entries')}
              </Link>
              <Link
                to="/me/entries?tab=wins"
                className="focus-ring rounded-full px-3 py-1.5 text-sm font-medium text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary"
              >
                {t('nav.wins')}
              </Link>
            </nav>
          )}

          {rightAction}

          <button
            type="button"
            onClick={toggleLocale}
            aria-label={t('profile.language')}
            className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-textPrimary transition-colors hover:bg-surfaceMuted"
          >
            <Globe className="h-3.5 w-3.5 text-textSecondary" aria-hidden="true" />
            <span>{locale === 'am' ? 'EN' : 'አማ'}</span>
          </button>

          {token && (
            <Link
              to="/me/notifications"
              aria-label={t('notifications.bell_label')}
              className="focus-ring relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-textPrimary transition-colors hover:bg-surfaceMuted"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold text-white tabular-nums leading-none">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>
          )}

          {user?.role === 'admin' && (
            <Link
              to="/admin"
              aria-label={t('nav.admin')}
              className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-accent hover:bg-accentSubtle/50"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}

          {token ? (
            <Link
              to="/me"
              className="focus-ring hidden md:inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface pl-1.5 pr-3.5 text-sm font-semibold text-textPrimary transition-colors hover:bg-surfaceMuted"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
                {(user?.name || 'ዋ').slice(0, 1).toUpperCase()}
              </span>
              <span className="max-w-24 truncate">
                {user?.name || t('nav.profile')}
              </span>
            </Link>
          ) : (
            <Link
              to="/login"
              state={{ returnTo: location.pathname + location.search }}
              className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-semibold text-white shadow-xs transition-all hover:bg-inkSoft active:scale-95"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{t('app.sign_in')}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
