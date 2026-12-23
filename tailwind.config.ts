import type { Config } from 'tailwindcss';

/**
 * Waffle (ዋፍል) — Highland Emerald & Honey Gold Design System
 * Anchored in Stitch Design System: assets/10462629181895359847
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: '#F7F6F1',      // Warm Limestone Cotton
        surface: '#FFFFFF',         // Pure Crisp Card Surface
        surfaceMuted: '#EFECE3',    // Warm Sand Muted
        surfaceTint: '#F2F0E8',     // Soft Linen Tint
        ink: '#0F1F1B',             // Deep Obsidian Pine
        inkSoft: '#1B312B',         // Elevated Pine
        textPrimary: '#0F1F1B',     // Deep Obsidian Pine (16.4:1 contrast)
        textSecondary: '#53635E',   // Muted Slate Sage (5.7:1 contrast)
        accent: '#0B6E4F',          // Highland Emerald (primary CTA / trust)
        accentHover: '#08543C',     // Deep Emerald Hover
        accentSubtle: '#E3F3EC',    // Soft Mint Tint
        success: '#15803D',         // Verified Emerald Green
        successSubtle: '#E8F7EE',
        warning: '#C2410C',         // Urgent Amber-Rust
        warningSubtle: '#FFF3E8',
        error: '#BE123C',           // Crisp Crimson
        errorSubtle: '#FDECF0',
        border: '#E0DDD2',          // Crisp Warm Hairline Divider
        borderStrong: '#CBC6B6',    // Elevated Border
        gold: '#D99018',            // Ethiopian Honey Gold / Tej
        goldSubtle: '#FDF4E2',      // Soft Honey Tint
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '14px',
        xl: '20px',
        '2xl': '26px',
      },
      boxShadow: {
        xs: '0 1px 2px rgba(15, 31, 27, 0.04)',
        sm: '0 2px 10px rgba(15, 31, 27, 0.05)',
        md: '0 10px 28px rgba(15, 31, 27, 0.08)',
        lg: '0 20px 48px rgba(15, 31, 27, 0.14)',
        glow: '0 12px 32px rgba(11, 110, 79, 0.24)',
        'gold-glow': '0 10px 26px rgba(217, 144, 24, 0.22)',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Ethiopic', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Noto Sans Ethiopic', 'Inter', 'system-ui', 'sans-serif'],
        ethiopic: ['Noto Sans Ethiopic', 'Outfit', 'Inter', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        app: '480px',
        site: '1340px',
        market: '1340px',
      },
      minHeight: {
        tap: '44px',
      },
      minWidth: {
        tap: '44px',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'spot-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.55' },
        },
        'gentle-cta': {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.02)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-6px)' },
          '40%': { transform: 'translateX(6px)' },
          '60%': { transform: 'translateX(-4px)' },
          '80%': { transform: 'translateX(4px)' },
        },
        'dot-bounce': {
          '0%, 80%, 100%': { transform: 'scale(0.6)', opacity: '0.4' },
          '40%': { transform: 'scale(1)', opacity: '1' },
        },
        'float-bob': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        'steam-rise': {
          '0%': { transform: 'translateY(2px)', opacity: '0.2' },
          '50%': { transform: 'translateY(-4px)', opacity: '0.85' },
          '100%': { transform: 'translateY(-10px)', opacity: '0' },
        },
        'ticker-slide': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s ease-in-out infinite',
        'spot-pulse': 'spot-pulse 1.5s ease-in-out infinite',
        'gentle-cta': 'gentle-cta 2.4s ease-in-out infinite',
        shake: 'shake 0.35s ease-in-out',
        'dot-bounce': 'dot-bounce 1.4s infinite ease-in-out both',
        'float-bob': 'float-bob 3.6s ease-in-out infinite',
        'steam-rise': 'steam-rise 1.6s ease-in-out infinite',
        'ticker-slide': 'ticker-slide 34s linear infinite',
      },
    },
  },
  plugins: [],
};

export default config;
