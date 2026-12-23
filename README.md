# Waffle (ዋፍል) Frontend

Mobile-first community raffle platform frontend for Ethiopian users, built with **React 18**, **TypeScript**, **Vite**, **Tailwind CSS v3**, **TanStack Query v5**, **Zustand**, **i18next** (`am` default, `en` fallback), **Framer Motion**, and **Chapa** payment integration.

## Setup

```bash
npm install
```

Configure environment variables (`.env` is pre-created from `.env.example`):

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

## Scripts

```bash
npm run dev      # Start Vite dev server (http://localhost:5173)
npm run build    # Type-check and build production bundle
npm run preview  # Preview production build
npm run lint     # Run tsc --noEmit
```

## Key Features
- **Amharic-first (`am`) & English (`en`)** with `Noto Sans Ethiopic` + `Inter` and Ethiopian calendar formatting (`Intl.DateTimeFormat('am-ET-u-ca-ethiopic-nu-latn')`).
- **Ethiopian Phone + OTP auth** with fixed `+251` flag prefix, live formatting, auto-advancing 6-digit OTP boxes, and resend countdown.
- **Three draw rules:** `random` (SpotPicker grid + sliding ticket stack), `weighted` (ticket stepper), and `skill` (shake on wrong answer, confetti on correct).
- **Chapa full-page checkout redirect** with `sessionStorage` return path and 2s polling (up to 30s) on `/payments/:id/return`.
- **Fairness certificate (`/products/:id/verify`)** with copyable seed, published vs recomputed comparison, and collapsible audit snapshot JSON.
- **Winner celebration (`WinBanner`)**, claim flow, delivery timeline, and admin panel (`/admin`).
- **Dev-only mock payment confirmation** (`GET /payments/mock/:id/confirm`) gated behind `import.meta.env.DEV`.
