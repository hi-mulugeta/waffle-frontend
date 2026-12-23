import { format as formatDateFns } from 'date-fns';

export type Locale = 'am' | 'en';

/**
 * Formats a numeric value using Western Arabic numerals with locale currency unit:
 * "ብር" for Amharic, "ETB" for English.
 */
export function formatCurrency(
  amount: number | string,
  locale: Locale = 'am'
): string {
  const numeric = typeof amount === 'string' ? Number(amount) : amount;
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  const hasDecimals = Math.abs(safeValue % 1) > 0.001;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(safeValue);

  return locale === 'am' ? `${formatted} ብር` : `${formatted} ETB`;
}

/**
 * Formats an ISO timestamp using the Ethiopian calendar in Amharic (`am-ET`),
 * or Gregorian in English. Always keeps Western Arabic numerals (`nu: 'latn'`).
 */
export function formatDate(
  isoDate: string | Date | null | undefined,
  locale: Locale = 'am',
  includeTime = false
): string {
  if (!isoDate) return '—';
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return '—';

  if (locale === 'am') {
    try {
      const options: Intl.DateTimeFormatOptions = includeTime
        ? {
            calendar: 'ethiopic',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          }
        : {
            calendar: 'ethiopic',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          };
      // Force Latin (Western Arabic) digits while preserving Ethiopian calendar & Amharic months
      return new Intl.DateTimeFormat('am-ET-u-ca-ethiopic-nu-latn', options).format(
        date
      );
    } catch {
      return new Intl.DateTimeFormat('am-ET', {
        calendar: 'ethiopic',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(date);
    }
  }

  return includeTime
    ? formatDateFns(date, 'MMM d, yyyy · HH:mm')
    : formatDateFns(date, 'MMM d, yyyy');
}

/**
 * Formats the local part of an Ethiopian phone number into: "9X XXX XXXX" or "7X XXX XXXX"
 */
export function formatEthiopianPhoneLocal(rawDigits: string): string {
  const digits = rawDigits.replace(/\D/g, '').slice(0, 9);
  if (digits.length <= 2) return digits;
  if (digits.length <= 5) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5)}`;
}

/**
 * Converts local 9 digits to E.164 "+2519XXXXXXXX" / "+2517XXXXXXXX"
 */
export function toEthiopianE164(rawDigits: string): string {
  const digits = rawDigits.replace(/\D/g, '').slice(0, 9);
  return `+251${digits}`;
}

export function isValidEthiopianLocal(rawDigits: string): boolean {
  const digits = rawDigits.replace(/\D/g, '');
  return /^[79]\d{8}$/.test(digits);
}

/**
 * Pretty-prints an E.164 phone for display ("+251 91 123 4567")
 */
export function formatDisplayPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('251') && digits.length === 12) {
    const local = digits.slice(3);
    return `+251 ${formatEthiopianPhoneLocal(local)}`;
  }
  return phone;
}

/**
 * Formats seconds into mm:ss or hh:mm:ss
 */
export function formatSecondsClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  if (hours > 0) {
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  }
  return `${pad(minutes)}:${pad(seconds)}`;
}

/**
 * Maps any product/payment/claim/delivery status to the single canonical Badge variant.
 * Rule from Section 10.5 D:
 * active → accent; closed/expired → neutral; drawn/delivered/claimed/success → success;
 * failed → error; pending/unclaimed/scheduled → warning.
 */
export type BadgeVariant =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'error'
  | 'accent';

export function statusToBadgeVariant(status: string): BadgeVariant {
  switch (status) {
    case 'active':
    case 'manual_credit':
    case 'unread':
      return 'accent';
    case 'paid':
    case 'confirmed':
    case 'refund':
    case 'drawn':
    case 'delivered':
    case 'claimed':
    case 'success':
      return 'success';
    case 'closed':
    case 'cancelled':
    case 'draft':
    case 'expired':
    case 'refunded':
    case 'payment':
    case 'reversal':
      return 'neutral';
    case 'failed':
    case 'frozen':
    case 'suspended':
      return 'error';
    case 'pending':
    case 'scheduled':
    case 'unclaimed':
    case 'reserved':
    case 'manual_debit':
      return 'warning';
    default:
      return 'neutral';
  }
}

/**
 * Formats an ISO timestamp as a concise relative time string ("2m ago" / "ከ2 ደቂቃ በፊት").
 */
export function formatRelativeTime(
  isoDate: string | Date | null | undefined,
  locale: Locale = 'am'
): string {
  if (!isoDate) return '—';
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  if (Number.isNaN(date.getTime())) return '—';

  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSeconds < 60) {
    return locale === 'am' ? 'አሁን' : 'just now';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return locale === 'am' ? `ከ${diffMinutes} ደቂቃ በፊት` : `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return locale === 'am' ? `ከ${diffHours} ሰዓት በፊት` : `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return locale === 'am' ? `ከ${diffDays} ቀን በፊት` : `${diffDays}d ago`;
  }
  return formatDate(date, locale);
}

/**
 * Triggers a light mobile haptic buzz when supported.
 */
export function triggerHaptic(pattern: number | number[] = 10): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore on unsupported or blocked contexts
    }
  }
}
