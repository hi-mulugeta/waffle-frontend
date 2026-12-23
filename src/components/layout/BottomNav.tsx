import { Home, LogIn, Ticket, Trophy, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { triggerHaptic } from '@/lib/format';
import { useAuthStore } from '@/stores/auth';

export function BottomNav() {
  const { t } = useTranslation();
  const location = useLocation();
  const token = useAuthStore((s) => s.token);

  const searchParams = new URLSearchParams(location.search);
  const currentTab = searchParams.get('tab');

  const isHome =
    location.pathname === '/' || location.pathname.startsWith('/products/');
  const isEntries =
    location.pathname === '/me/entries' && currentTab !== 'wins';
  const isWins =
    (location.pathname === '/me/entries' && currentTab === 'wins') ||
    location.pathname.startsWith('/me/wins/');
  const isProfile = location.pathname === '/me';

  const navItems = token
    ? [
        { to: '/', label: t('nav.home'), icon: Home, active: isHome },
        {
          to: '/me/entries',
          label: t('nav.my_entries'),
          icon: Ticket,
          active: isEntries,
        },
        {
          to: '/me/entries?tab=wins',
          label: t('nav.wins'),
          icon: Trophy,
          active: isWins,
        },
        {
          to: '/me',
          label: t('nav.profile'),
          icon: User,
          active: isProfile,
        },
      ]
    : [
        { to: '/', label: t('nav.home'), icon: Home, active: isHome },
        {
          to: '/login',
          label: t('home.marketing.sign_in'),
          icon: LogIn,
          active: location.pathname === '/login',
        },
      ];

  return (
    <nav
      aria-label={t('nav.primary_label')}
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-border/80 bg-surface/95 backdrop-blur-md md:hidden safe-bottom"
    >
      <div
        className={cn(
          'mx-auto grid h-16 max-w-lg px-2',
          token ? 'grid-cols-4' : 'grid-cols-2'
        )}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.label}
              to={item.to}
              onClick={() => triggerHaptic(6)}
              aria-current={item.active ? 'page' : undefined}
              className={cn(
                'focus-ring flex min-h-tap flex-col items-center justify-center gap-0.5 rounded-lg text-xs font-medium transition-colors',
                item.active
                  ? 'text-accent'
                  : 'text-textSecondary hover:text-textPrimary'
              )}
            >
              <Icon
                className={cn('h-5 w-5', item.active && 'stroke-[2.4]')}
                fill={item.active ? 'currentColor' : 'none'}
                fillOpacity={item.active ? 0.14 : 0}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
