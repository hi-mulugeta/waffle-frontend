import {
  ArrowRight,
  Award,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Flame,
  Gem,
  Grid3X3,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  Search,
  ShieldCheck,
  Shirt,
  Smartphone,
  Ticket,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Section } from '@/components/layout/Section';
import { FeaturedCarousel } from '@/components/product/FeaturedCarousel';
import { ProductCard } from '@/components/product/ProductCard';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Countdown } from '@/components/ui/Countdown';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { LoadMoreFooter } from '@/components/ui/PaginationBar';
import { PullToRefresh } from '@/components/ui/PullToRefresh';
import { ProductCardSkeleton } from '@/components/ui/Skeleton';
import { useInfiniteProducts, useProductSearch, useProducts } from '@/hooks/queries/products';
import { usePlatformStats, useRecentWinners } from '@/hooks/queries/public';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/cn';
import { formatCurrency, formatRelativeTime } from '@/lib/format';
import { useAuthStore } from '@/stores/auth';
import { useFavoritesStore } from '@/stores/favorites';
import { useUiStore } from '@/stores/ui';
import { VALID_CITIES, type DrawRule, type ProductStatus } from '@/types/api';

type StatusTab = 'all' | 'active' | 'saved' | 'winners' | 'delivered' | 'closed';
type SortOption = 'popular' | 'ending' | 'value' | 'newest';

const STATUS_TABS: Array<{ value: StatusTab; labelKey: string }> = [
  { value: 'all', labelKey: 'marketing.status_tab_all' },
  { value: 'active', labelKey: 'marketing.status_tab_live' },
  { value: 'saved', labelKey: 'features.saved_tab' },
  { value: 'winners', labelKey: 'marketing.status_tab_winners' },
  { value: 'delivered', labelKey: 'marketing.status_tab_delivered' },
  { value: 'closed', labelKey: 'marketing.status_tab_closed' },
];

// Public rule chips focus on random & weighted (skill omitted per brief)
const RULE_OPTIONS: Array<{ value: DrawRule | 'all'; labelKey: string }> = [
  { value: 'all', labelKey: 'products.filter.all' },
  { value: 'random', labelKey: 'products.rule.random' },
  { value: 'weighted', labelKey: 'products.rule.weighted' },
];

const CATEGORY_RAIL = [
  { value: 'all', labelKey: 'marketing.all_categories', icon: LayoutGrid },
  { value: 'Electronics', label: 'Electronics', icon: Smartphone },
  { value: 'Vehicles', label: 'Vehicles', icon: Car },
  { value: 'Home', label: 'Home', icon: Home },
  { value: 'Jewelry', label: 'Jewelry', icon: Gem },
  { value: 'Fashion', label: 'Fashion', icon: Shirt },
  { value: 'Food', label: 'Food', icon: Coffee },
];

const CARDS_PER_PAGE = 3;
const HOW_IT_WORKS_KEY = 'waffle_hide_how_it_works';

export function HomeScreen() {
  const { t } = useTranslation();
  const locale = useUiStore((s) => s.locale);
  const searchQuery = useUiStore((s) => s.searchQuery);
  const setSearchQuery = useUiStore((s) => s.setSearchQuery);
  const homeResetToken = useUiStore((s) => s.homeResetToken);
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const savedIds = useFavoritesStore((s) => s.ids);

  const [statusTab, setStatusTab] = useState<StatusTab>('all');
  const [selectedRule, setSelectedRule] = useState<DrawRule | 'all'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('popular');
  const [recentWinnersPage, setRecentWinnersPage] = useState(0);
  const [verifiedDrawsPage, setVerifiedDrawsPage] = useState(0);
  const [howItWorksDismissed, setHowItWorksDismissed] = useState(() => {
    try {
      return localStorage.getItem(HOW_IT_WORKS_KEY) === '1';
    } catch {
      return false;
    }
  });

  // Scroll smoothly to #all-waffles *after* React commits filter/layout changes
  // (prevents first-click miss when hero sections unmount above the grid).
  const [scrollToGridTick, setScrollToGridTick] = useState(0);
  const scrollToAllWaffles = () => {
    setScrollToGridTick((n) => n + 1);
  };
  useEffect(() => {
    if (scrollToGridTick === 0) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        const el = document.getElementById('all-waffles');
        if (!el) return;
        const stickyOffset = 136; // TopBar (64) + Sticky Filter Bar (~72)
        const targetTop = Math.max(
          0,
          el.getBoundingClientRect().top + window.scrollY - stickyOffset
        );
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [scrollToGridTick]);

  // Reset all local filters whenever the Waffle logo is clicked
  const prevResetRef = useRef(homeResetToken);
  useEffect(() => {
    if (prevResetRef.current !== homeResetToken) {
      prevResetRef.current = homeResetToken;
      setStatusTab('all');
      setSelectedRule('all');
      setSelectedCategory('all');
      setSelectedCity('all');
      setSortBy('popular');
    }
  }, [homeResetToken]);

  const debouncedSearch = useDebounce(searchQuery.trim(), 300);

  // Full snapshot for spotlights, ticker & counts
  const snapshotQuery = useProducts({ status: 'all', page_size: 100 });
  const statsQuery = usePlatformStats();
  const recentWinnersQuery = useRecentWinners(30);
  const searchApiQuery = useProductSearch(
    {
      q: debouncedSearch,
      category: selectedCategory === 'all' ? undefined : selectedCategory,
      city: selectedCity === 'all' ? undefined : selectedCity,
      status: statusTab === 'active' ? 'active' : 'all',
      page_size: 40,
    },
    debouncedSearch.length > 0
  );

  // True backend-paginated INFINITE SCROLL query for the marketplace grid
  const infiniteStatus =
    statusTab === 'active'
      ? 'active'
      : statusTab === 'delivered'
        ? 'delivered'
        : statusTab === 'closed'
          ? 'closed'
          : 'all';

  const infiniteQuery = useInfiniteProducts({
    status: infiniteStatus,
    rule: selectedRule === 'all' ? undefined : selectedRule,
    category: selectedCategory === 'all' ? undefined : selectedCategory,
    city: selectedCity === 'all' ? undefined : selectedCity,
    page_size: 8,
  });

  // Sentinel ref for IntersectionObserver lazy-loading on scroll
  const loadMoreRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !infiniteQuery.hasNextPage || infiniteQuery.isFetchingNextPage) {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void infiniteQuery.fetchNextPage();
        }
      },
      { rootMargin: '320px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [
    infiniteQuery.hasNextPage,
    infiniteQuery.isFetchingNextPage,
    infiniteQuery.fetchNextPage,
  ]);

  const allPublicProducts = useMemo(() => {
    const items = snapshotQuery.data?.items ?? [];
    return items.filter((p) => p.status !== 'draft' && p.draw_rule !== 'skill');
  }, [snapshotQuery.data]);

  const activeProducts = useMemo(
    () => allPublicProducts.filter((p) => p.status === 'active'),
    [allPublicProducts]
  );

  const drawnProducts = useMemo(
    () =>
      allPublicProducts.filter(
        (p) => p.status === 'drawn' || p.status === 'delivered'
      ),
    [allPublicProducts]
  );

  const loadedInfiniteItems = useMemo(() => {
    const pages = infiniteQuery.data?.pages ?? [];
    return pages
      .flatMap((page) => page.items)
      .filter((p) => p.status !== 'draft' && p.draw_rule !== 'skill');
  }, [infiniteQuery.data]);

  const totalServerCount =
    infiniteQuery.data?.pages[0]?.total ?? allPublicProducts.length;

  const filteredProducts = useMemo(() => {
    const q = debouncedSearch.toLowerCase();
    // When searching, prefer live full-text API results with graceful fallback to client snapshot
    const searchItems = (searchApiQuery.data?.items ?? []).filter(
      (p) => p.status !== 'draft' && p.draw_rule !== 'skill'
    );
    const source = q
      ? searchItems.length > 0 || !searchApiQuery.isError
        ? searchItems
        : allPublicProducts
      : statusTab === 'saved' || statusTab === 'winners'
        ? allPublicProducts
        : loadedInfiniteItems;

    const list = source.filter((product) => {
      if (statusTab === 'saved' && !savedIds.includes(product.id)) return false;
      if (
        statusTab === 'winners' &&
        product.status !== 'drawn' &&
        product.status !== 'delivered'
      ) {
        return false;
      }
      if (selectedRule !== 'all' && product.draw_rule !== selectedRule) {
        return false;
      }
      if (
        selectedCategory !== 'all' &&
        product.category.toLowerCase() !== selectedCategory.toLowerCase()
      ) {
        return false;
      }
      if (
        selectedCity !== 'all' &&
        product.city_scope &&
        product.city_scope !== selectedCity
      ) {
        return false;
      }
      if (q && searchApiQuery.isError) {
        const hay = `${product.title} ${product.category} ${
          product.city_scope ?? ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (statusTab === 'all') {
        const aLive = a.status === 'active' ? 1 : 0;
        const bLive = b.status === 'active' ? 1 : 0;
        if (aLive !== bLive) return bLive - aLive;
      }
      if (sortBy === 'popular') return (b.spots_taken ?? 0) - (a.spots_taken ?? 0);
      if (sortBy === 'ending') {
        return new Date(a.end_at).getTime() - new Date(b.end_at).getTime();
      }
      if (sortBy === 'value') {
        return (Number(b.retail_value) || 0) - (Number(a.retail_value) || 0);
      }
      return new Date(b.start_at).getTime() - new Date(a.start_at).getTime();
    });
  }, [
    allPublicProducts,
    loadedInfiniteItems,
    searchApiQuery.data,
    searchApiQuery.isError,
    statusTab,
    savedIds,
    selectedRule,
    selectedCategory,
    selectedCity,
    debouncedSearch,
    sortBy,
  ]);

  // Standout A: Next active raffle closing soonest
  const nextClosingProduct = useMemo(() => {
    const withRemaining = activeProducts.filter((p) => p.time_remaining_seconds > 0);
    if (withRemaining.length === 0) return null;
    return [...withRemaining].sort(
      (a, b) => a.time_remaining_seconds - b.time_remaining_seconds
    )[0];
  }, [activeProducts]);

  // Live counts per play mode for the replacement showcase section
  const activeRandomCount = useMemo(
    () => activeProducts.filter((p) => p.draw_rule === 'random').length,
    [activeProducts]
  );
  const activeWeightedCount = useMemo(
    () => activeProducts.filter((p) => p.draw_rule === 'weighted').length,
    [activeProducts]
  );

  const dismissHowItWorks = () => {
    setHowItWorksDismissed(true);
    try {
      localStorage.setItem(HOW_IT_WORKS_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  // Recent winners pagination (same 3-per-page pattern as verified draws)
  const recentWinners = recentWinnersQuery.data?.winners ?? [];
  const recentWinnersTotalPages = Math.max(
    1,
    Math.ceil(recentWinners.length / CARDS_PER_PAGE)
  );
  const safeRecentWinnersPage = Math.min(
    recentWinnersPage,
    recentWinnersTotalPages - 1
  );
  const pagedRecentWinners = recentWinners.slice(
    safeRecentWinnersPage * CARDS_PER_PAGE,
    (safeRecentWinnersPage + 1) * CARDS_PER_PAGE
  );

  // Recently verified draws pagination (same 3-per-page pattern as testimonials)
  const verifiedDrawsTotalPages = Math.max(
    1,
    Math.ceil(drawnProducts.length / CARDS_PER_PAGE)
  );
  const safeVerifiedDrawsPage = Math.min(
    verifiedDrawsPage,
    verifiedDrawsTotalPages - 1
  );
  const pagedVerifiedDraws = drawnProducts.slice(
    safeVerifiedDrawsPage * CARDS_PER_PAGE,
    (safeVerifiedDrawsPage + 1) * CARDS_PER_PAGE
  );

  // Live social proof ticker items
  const tickerItems = useMemo(() => {
    const live = activeProducts
      .filter((p) => p.spots_taken > 0)
      .slice(0, 4)
      .map((p) => ({
        id: `live-${p.id}`,
        to: `/products/${p.id}`,
        text: t('features.ticker_sold', {
          title: p.title,
          count: p.spots_taken,
        }),
        type: 'live' as const,
      }));
    const verified = drawnProducts.slice(0, 3).map((p) => ({
      id: `draw-${p.id}`,
      to: `/verify/${p.id}`,
      text: t('features.ticker_verified', { title: p.title }),
      type: 'verified' as const,
    }));
    return [...live, ...verified];
  }, [activeProducts, drawnProducts, t]);

  const hasActiveFilters =
    statusTab !== 'all' ||
    selectedRule !== 'all' ||
    selectedCategory !== 'all' ||
    selectedCity !== 'all' ||
    searchQuery.trim().length > 0;

  const resetFilters = () => {
    setStatusTab('all');
    setSelectedRule('all');
    setSelectedCategory('all');
    setSelectedCity('all');
    setSearchQuery('');
  };

  const countForTab = (tab: StatusTab): number => {
    if (tab === 'all') return allPublicProducts.length;
    if (tab === 'saved') {
      return allPublicProducts.filter((p) => savedIds.includes(p.id)).length;
    }
    if (tab === 'winners') return drawnProducts.length;
    return allPublicProducts.filter((p) => p.status === (tab as ProductStatus))
      .length;
  };

  return (
    <AppShell showBrandMark fullBleed showFooter>
      <PullToRefresh
        onRefresh={async () => {
          await Promise.all([
            snapshotQuery.refetch(),
            infiniteQuery.refetch(),
            statsQuery.refetch(),
            recentWinnersQuery.refetch(),
          ]);
        }}
      >
        {/* LIVE ACTIVITY SOCIAL PROOF TICKER (Feature #2) */}
        {tickerItems.length > 0 && (
          <div className="border-b border-border bg-ink text-white overflow-hidden">
            <div className="mx-auto flex max-w-site items-center">
              <div className="shrink-0 flex items-center gap-1.5 bg-gold px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-ink">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('features.ticker_live')}</span>
              </div>
              <div className="relative flex-1 overflow-hidden py-1.5">
                <div className="flex w-max items-center gap-8 px-4 animate-ticker-slide hover:[animation-play-state:paused]">
                  {[...tickerItems, ...tickerItems].map((item, idx) => (
                    <Link
                      key={`${item.id}-${idx}`}
                      to={item.to}
                      className="whitespace-nowrap text-xs font-medium text-white/90 hover:text-goldSubtle transition-colors"
                    >
                      {item.text}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STICKY FILTER BAR */}
        <div className="sticky top-16 z-20 border-b border-border bg-background/95 backdrop-blur-md">
          <div className="mx-auto max-w-site px-4 py-3 sm:px-6 lg:px-8 space-y-2.5">
            {/* Mobile-only search pill */}
            <div className="relative md:hidden">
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
                className="focus-ring h-10 w-full rounded-full border border-border bg-surface pl-10 pr-9 text-sm text-textPrimary placeholder:text-textSecondary/70 shadow-xs"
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

            <div className="flex items-center justify-between gap-3">
              <div
                role="tablist"
                className="flex flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar"
              >
                {STATUS_TABS.map((tab) => {
                  const active = statusTab === tab.value;
                  const count = countForTab(tab.value);
                  return (
                    <button
                      key={tab.value}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => setStatusTab(tab.value)}
                      className={cn(
                        'focus-ring shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors',
                        active
                          ? 'bg-ink text-white shadow-xs'
                          : 'bg-surface border border-border text-textSecondary hover:border-borderStrong hover:text-textPrimary'
                      )}
                    >
                      {tab.value === 'saved' && (
                        <Heart
                          className="h-3.5 w-3.5"
                          fill={active ? 'currentColor' : 'none'}
                          aria-hidden="true"
                        />
                      )}
                      <span>{t(tab.labelKey)}</span>
                      <span
                        className={cn(
                          'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-surfaceMuted text-textSecondary'
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:flex shrink-0 items-center gap-2">
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-textSecondary"
                    aria-hidden="true"
                  />
                  <select
                    value={selectedCity}
                    onChange={(e) => setSelectedCity(e.target.value)}
                    aria-label={t('profile.city')}
                    className="focus-ring h-9 rounded-full border border-border bg-surface pl-8 pr-7 text-xs font-semibold text-textPrimary"
                  >
                    <option value="all">{t('marketing.all_cities')}</option>
                    {VALID_CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label={t('marketing.sort_popular')}
                  className="focus-ring h-9 rounded-full border border-border bg-surface px-3.5 text-xs font-semibold text-textPrimary"
                >
                  <option value="popular">{t('marketing.sort_popular')}</option>
                  <option value="ending">{t('marketing.sort_ending')}</option>
                  <option value="value">{t('marketing.sort_value')}</option>
                  <option value="newest">{t('marketing.sort_newest')}</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* MAIN MARKETPLACE CANVAS WITH CRISP 1PX SECTION DIVIDERS */}
        <div className="mx-auto max-w-site px-4 sm:px-6 lg:px-8">
          {/* 1. HERO SPOTLIGHT — CLEAN & IMMEDIATELY ABOVE THE FOLD */}
          {!snapshotQuery.isLoading && !hasActiveFilters && activeProducts.length >= 2 && (
            <div className="pt-5 pb-4 sm:pt-6 sm:pb-5">
              <FeaturedCarousel products={activeProducts} />
            </div>
          )}

          {/* COMPACT ENGAGEMENT STRIP (Closing Soon + Near You side-by-side below the hero) */}
          {!hasActiveFilters && (
            <div className="pb-6 border-b border-border grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {nextClosingProduct && (
                <Link
                  to={`/products/${nextClosingProduct.id}`}
                  className="focus-ring flex items-center justify-between gap-2.5 rounded-xl border border-warning/30 bg-warningSubtle px-4 py-2.5 text-xs sm:text-sm transition-colors hover:border-warning/60"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Clock className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
                    <span className="shrink-0 font-bold text-warning">
                      {t('home.standout.countdown_label')}:
                    </span>
                    <span className="truncate font-semibold text-textPrimary">
                      {nextClosingProduct.title}
                    </span>
                  </div>
                  <Countdown target={nextClosingProduct.end_at} />
                </Link>
              )}

              {user?.city ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCity(user.city!);
                    scrollToAllWaffles();
                  }}
                  className={cn(
                    'focus-ring flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-left text-xs sm:text-sm transition-colors hover:border-accent/40 hover:bg-accentSubtle/30',
                    !nextClosingProduct && 'sm:col-span-2'
                  )}
                >
                  <span className="flex items-center gap-2 font-semibold text-textPrimary min-w-0">
                    <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span className="truncate">
                      {t('home.standout.near_you', { city: user.city })}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-accent">
                    {t('home.standout.browse_more')} →
                  </span>
                </button>
              ) : (
                <Link
                  to={token ? '/me' : '/login'}
                  className={cn(
                    'focus-ring flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-xs sm:text-sm transition-colors hover:border-accent/40 hover:bg-surfaceMuted/50',
                    !nextClosingProduct && 'sm:col-span-2'
                  )}
                >
                  <span className="flex items-center gap-2 font-medium text-textSecondary">
                    <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                    <span>{t('home.standout.set_city')}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-textSecondary" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}

          {/* 2. ALL WAFFLES MARKETPLACE GRID WITH CATEGORY RAIL & INFINITE SCROLL */}
          <div id="all-waffles" className="scroll-mt-36 py-8 border-b border-border">
            <Section
              title={t('marketing.all_waffles_title')}
              subtitle={t('marketing.results_count', {
                count:
                  statusTab === 'saved' || statusTab === 'winners' || searchQuery.trim()
                    ? filteredProducts.length
                    : totalServerCount,
              })}
              action={
                hasActiveFilters ? (
                  <Button variant="ghost" size="sm" onClick={resetFilters}>
                    {t('products.reset_filters')}
                  </Button>
                ) : undefined
              }
            >
              {/* Category quick-browse icon rail — placed right where users filter */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {CATEGORY_RAIL.map((cat) => {
                  const Icon = cat.icon;
                  const active =
                    selectedCategory.toLowerCase() === cat.value.toLowerCase();
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedCategory(cat.value)}
                      className={cn(
                        'focus-ring shrink-0 inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all',
                        active
                          ? 'border-accent bg-accent text-white shadow-xs'
                          : 'border-border bg-surface text-textPrimary hover:border-accent/50 hover:bg-accentSubtle/40'
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {cat.labelKey ? t(cat.labelKey) : cat.label}
                      </span>
                    </button>
                  );
                })}
              </div>
              {/* Rule filter chips */}
              <div className="flex flex-wrap items-center gap-2 pb-1">
                {RULE_OPTIONS.map((opt) => {
                  const active = selectedRule === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedRule(opt.value)}
                      className={cn(
                        'focus-ring rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                        active
                          ? 'bg-accent text-white shadow-xs'
                          : 'border border-border bg-surface text-textSecondary hover:border-borderStrong hover:text-textPrimary'
                      )}
                    >
                      {t(opt.labelKey)}
                    </button>
                  );
                })}

                <select
                  value={selectedCity}
                  onChange={(e) => setSelectedCity(e.target.value)}
                  aria-label={t('profile.city')}
                  className="focus-ring lg:hidden h-8 rounded-full border border-border bg-surface px-3 text-xs font-medium text-textPrimary"
                >
                  <option value="all">{t('marketing.all_cities')}</option>
                  {VALID_CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              {infiniteQuery.isLoading && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                  <ProductCardSkeleton />
                </div>
              )}

              {infiniteQuery.isError && (
                <ErrorState
                  message={(infiniteQuery.error as { message?: string })?.message}
                  onRetry={() => infiniteQuery.refetch()}
                />
              )}

              {!infiniteQuery.isLoading &&
                !infiniteQuery.isError &&
                filteredProducts.length === 0 && (
                  <EmptyState
                    title={t('products.empty')}
                    body={t('products.empty_body')}
                    ctaLabel={
                      hasActiveFilters ? t('products.reset_filters') : undefined
                    }
                    onCta={hasActiveFilters ? resetFilters : undefined}
                  />
                )}

              {!infiniteQuery.isLoading &&
                !infiniteQuery.isError &&
                filteredProducts.length > 0 && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {filteredProducts.map((product, idx) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          index={idx % 8}
                        />
                      ))}
                    </div>

                    {/* Infinite Scroll Sentinel */}
                    {statusTab !== 'saved' &&
                      statusTab !== 'winners' &&
                      !searchQuery.trim() && (
                        <div ref={loadMoreRef} className="pt-2">
                          {infiniteQuery.isFetchingNextPage && (
                            <div className="space-y-4">
                              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                                <ProductCardSkeleton />
                                <ProductCardSkeleton />
                                <ProductCardSkeleton />
                                <ProductCardSkeleton />
                              </div>
                              <p className="text-center text-xs font-medium text-textSecondary">
                                {t('features.loading_more')}
                              </p>
                            </div>
                          )}

                          {infiniteQuery.hasNextPage && (
                            <LoadMoreFooter
                              hasMore={Boolean(infiniteQuery.hasNextPage)}
                              loading={infiniteQuery.isFetchingNextPage}
                              error={infiniteQuery.isFetchNextPageError}
                              shownCount={filteredProducts.length}
                              totalCount={totalServerCount}
                              onLoadMore={() => void infiniteQuery.fetchNextPage()}
                              onRetry={() => void infiniteQuery.fetchNextPage()}
                            />
                          )}

                          {!infiniteQuery.hasNextPage && (
                            <p className="text-center text-xs font-medium text-textSecondary">
                              {t('features.all_caught_up', {
                                total: filteredProducts.length,
                              })}
                            </p>
                          )}
                        </div>
                      )}
                  </div>
                )}
            </Section>
          </div>

          {/* 3. HOW IT WORKS + PLAY MODES + PLATFORM STATS (calm discovery hub below the grid) */}
          {(activeRandomCount > 0 || activeWeightedCount > 0) && (
            <div className="py-10 border-b border-border space-y-6">
              {statsQuery.data && statsQuery.data.total_draws > 0 && (
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[
                    {
                      label: t('stats.total_draws'),
                      value: statsQuery.data.total_draws.toLocaleString('en-US'),
                    },
                    {
                      label: t('stats.total_prizes'),
                      value: formatCurrency(statsQuery.data.total_prizes_value_etb, locale),
                    },
                    {
                      label: t('stats.total_entries'),
                      value: statsQuery.data.total_paid_entries.toLocaleString('en-US'),
                    },
                    {
                      label: t('stats.total_winners'),
                      value: statsQuery.data.total_winners.toLocaleString('en-US'),
                    },
                  ].map((stat) => (
                    <Card key={stat.label} className="p-4 text-center space-y-1">
                      <p className="font-display text-xl sm:text-2xl font-extrabold text-ink tabular-nums">
                        {stat.value}
                      </p>
                      <p className="text-xs font-medium text-textSecondary">
                        {stat.label}
                      </p>
                    </Card>
                  ))}
                </div>
              )}

              {!howItWorksDismissed && (
                <Card className="p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to="/verify"
                      className="focus-ring font-display text-sm font-bold text-textPrimary hover:text-accent"
                    >
                      {t('home.standout.how_it_works')} →
                    </Link>
                    <button
                      type="button"
                      aria-label={t('home.standout.dismiss')}
                      onClick={dismissHowItWorks}
                      className="focus-ring inline-flex h-7 w-7 items-center justify-center rounded-full text-textSecondary hover:bg-surfaceMuted hover:text-textPrimary"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                  <Link
                    to="/verify"
                    className="focus-ring grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-lg"
                  >
                    {[
                      { num: '1', label: t('home.standout.step1'), icon: LayoutGrid },
                      { num: '2', label: t('home.standout.step2'), icon: Ticket },
                      { num: '3', label: t('home.standout.step3'), icon: ShieldCheck },
                    ].map((step) => {
                      const Icon = step.icon;
                      return (
                        <div
                          key={step.num}
                          className="flex items-center gap-3 rounded-lg bg-surfaceMuted/60 px-3.5 py-2.5"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accentSubtle text-accent">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-textPrimary">
                            <span className="text-accent mr-1">{step.num}.</span>
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </Link>
                </Card>
              )}

              <Section
                title={t('home.standout.play_modes_title')}
                subtitle={t('home.standout.play_modes_sub')}
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Card className="p-6 flex flex-col justify-between gap-4 border-border">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accentSubtle text-accent">
                          <Grid3X3 className="h-5 w-5" aria-hidden="true" />
                        </div>
                        {activeRandomCount > 0 && (
                          <Badge variant="accent">
                            {t('home.standout.mode_live_count', {
                              count: activeRandomCount,
                            })}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold text-ink">
                        {t('home.standout.mode_random_title')}
                      </h3>
                      <p className="text-sm text-textSecondary leading-relaxed">
                        {t('home.standout.mode_random_desc')}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSelectedRule('random');
                        setStatusTab('active');
                        scrollToAllWaffles();
                      }}
                    >
                      <span>{t('home.standout.mode_random_cta')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Card>

                  <Card className="p-6 flex flex-col justify-between gap-4 border-gold/40 bg-goldSubtle/25">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-goldSubtle text-gold">
                          <Ticket className="h-5 w-5" aria-hidden="true" />
                        </div>
                        {activeWeightedCount > 0 && (
                          <Badge variant="warning">
                            {t('home.standout.mode_live_count', {
                              count: activeWeightedCount,
                            })}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-display text-lg font-bold text-ink">
                        {t('home.standout.mode_weighted_title')}
                      </h3>
                      <p className="text-sm text-textSecondary leading-relaxed">
                        {t('home.standout.mode_weighted_desc')}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setSelectedRule('weighted');
                        setStatusTab('active');
                        scrollToAllWaffles();
                      }}
                    >
                      <span>{t('home.standout.mode_weighted_cta')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </Card>
                </div>
              </Section>
            </div>
          )}

          {/* 3b. PAGINATED RECENT WINNERS (anonymized, hidden if empty) */}
          {recentWinners.length > 0 && (
            <div className="py-10 border-b border-border">
              <Section
                title={t('winners.recent_title')}
                subtitle={t('winners.recent_subtitle')}
                action={
                  recentWinnersTotalPages > 1 ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-textSecondary tabular-nums">
                        {t('features.page_indicator', {
                          page: safeRecentWinnersPage + 1,
                          total: recentWinnersTotalPages,
                        })}
                      </span>
                      <button
                        type="button"
                        disabled={safeRecentWinnersPage === 0}
                        aria-label={t('spot.prev_page')}
                        onClick={() =>
                          setRecentWinnersPage((p) => Math.max(0, p - 1))
                        }
                        className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                      >
                        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={safeRecentWinnersPage >= recentWinnersTotalPages - 1}
                        aria-label={t('spot.next_page')}
                        onClick={() =>
                          setRecentWinnersPage((p) =>
                            Math.min(recentWinnersTotalPages - 1, p + 1)
                          )
                        }
                        className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                      >
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : undefined
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {pagedRecentWinners.map((winner, idx) => (
                    <Card
                      key={`${winner.product_title}-${winner.drawn_at}-${safeRecentWinnersPage}-${idx}`}
                      className="h-full p-5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="success">
                          <Award className="h-3 w-3" aria-hidden="true" />
                          <span>{winner.display_name}</span>
                        </Badge>
                        <span className="text-xs font-bold text-gold tabular-nums">
                          {formatCurrency(winner.retail_value, locale)}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-bold text-ink line-clamp-1">
                        {winner.product_title}
                      </h3>
                      <p className="text-xs text-textSecondary">
                        {winner.city ? `${winner.city} · ` : ''}
                        {formatRelativeTime(winner.drawn_at, locale)}
                      </p>
                    </Card>
                  ))}
                </div>
              </Section>
            </div>
          )}

          {/* 4. PAGINATED RECENTLY VERIFIED DRAWS STRIP */}
          {drawnProducts.length > 0 && (
            <div className="py-10 border-b border-border">
              <Section
                title={t('marketing.recent_winners_title')}
                subtitle={t('marketing.recent_winners_sub')}
                action={
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    {verifiedDrawsTotalPages > 1 && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-textSecondary tabular-nums">
                          {t('features.page_indicator', {
                            page: safeVerifiedDrawsPage + 1,
                            total: verifiedDrawsTotalPages,
                          })}
                        </span>
                        <button
                          type="button"
                          disabled={safeVerifiedDrawsPage === 0}
                          aria-label={t('spot.prev_page')}
                          onClick={() =>
                            setVerifiedDrawsPage((p) => Math.max(0, p - 1))
                          }
                          className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={
                            safeVerifiedDrawsPage >= verifiedDrawsTotalPages - 1
                          }
                          aria-label={t('spot.next_page')}
                          onClick={() =>
                            setVerifiedDrawsPage((p) =>
                              Math.min(verifiedDrawsTotalPages - 1, p + 1)
                            )
                          }
                          className="focus-ring inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-textPrimary hover:bg-surfaceMuted disabled:opacity-40"
                        >
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    <Link
                      to="/verify"
                      className="focus-ring text-xs font-semibold text-accent hover:underline"
                    >
                      {t('verify.title')} →
                    </Link>
                  </div>
                }
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {pagedVerifiedDraws.map((item) => (
                    <Link
                      key={item.id}
                      to={`/verify/${item.id}`}
                      className="focus-ring group block rounded-xl"
                    >
                      <Card className="h-full border-gold/40 bg-goldSubtle/35 p-5 space-y-2.5 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="success">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t('draw.verified')}</span>
                          </Badge>
                          <span className="text-xs font-bold text-gold tabular-nums">
                            {formatCurrency(item.retail_value, locale)}
                          </span>
                        </div>
                        <h3 className="font-display text-base font-bold text-ink group-hover:text-accent transition-colors line-clamp-1">
                          {item.title}
                        </h3>
                        <p className="text-xs font-semibold text-accent">
                          {t('marketing.view_certificate')} →
                        </p>
                      </Card>
                    </Link>
                  ))}
                </div>
              </Section>
            </div>
          )}

          {/* 5. TRUST & GUARANTEE BAR */}
          <div className="py-10">
            <section className="espresso-mesh rounded-2xl p-6 text-white shadow-lg sm:p-8">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    icon: ShieldCheck,
                    title: t('marketing.trust_fair'),
                    sub: t('marketing.trust_fair_sub'),
                  },
                  {
                    icon: CheckCircle2,
                    title: t('marketing.trust_chapa'),
                    sub: t('marketing.trust_chapa_sub'),
                  },
                  {
                    icon: Award,
                    title: t('marketing.trust_claim'),
                    sub: t('marketing.trust_claim_sub'),
                  },
                  {
                    icon: Truck,
                    title: t('marketing.trust_delivery'),
                    sub: t('marketing.trust_delivery_sub'),
                  },
                ].map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div key={pillar.title} className="flex items-start gap-3">
                      <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-gold">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-0.5">
                        <h3 className="font-display text-sm font-bold text-white">
                          {pillar.title}
                        </h3>
                        <p className="text-xs text-white/75">{pillar.sub}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 6. LOGGED-OUT CONVERSION CTA */}
          {!token && (
            <div className="pb-6 border-t border-border pt-10">
              <section className="hero-mesh rounded-2xl border border-border p-8 text-center shadow-sm sm:p-10">
                <div className="mx-auto max-w-xl space-y-4">
                  <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                    {t('marketing.cta_banner_title')}
                  </h2>
                  <p className="text-sm text-textSecondary sm:text-base">
                    {t('marketing.cta_banner_body')}
                  </p>
                  <Link
                    to="/login"
                    className="focus-ring inline-flex min-h-tap items-center justify-center gap-2 rounded-full bg-accent px-8 py-3.5 text-base font-semibold text-white shadow-glow transition-all hover:bg-accentHover active:scale-[0.98]"
                  >
                    <span>{t('marketing.cta_banner_btn')}</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </section>
            </div>
          )}
        </div>
      </PullToRefresh>
    </AppShell>
  );
}
