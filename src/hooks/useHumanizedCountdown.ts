import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

export type CountdownUrgency = 'calm' | 'soon' | 'urgent' | 'expired';

export interface HumanizedCountdownResult {
  text: string;
  urgency: CountdownUrgency;
  secondsLeft: number;
}

function getRemainingSeconds(target: string | number | null | undefined): number {
  if (target === null || target === undefined) return 0;
  if (typeof target === 'number') return Math.max(0, Math.floor(target));
  const ms = new Date(target).getTime() - Date.now();
  return Math.max(0, Math.floor(ms / 1000));
}

function getUrgency(secondsLeft: number): CountdownUrgency {
  if (secondsLeft <= 0) return 'expired';
  if (secondsLeft < 3600) return 'urgent';
  if (secondsLeft < 86400) return 'soon';
  return 'calm';
}

function getUpdateIntervalMs(secondsLeft: number): number {
  if (secondsLeft <= 0) return 0;
  if (secondsLeft < 3600) return 1000;
  if (secondsLeft < 7 * 86400) return 60_000;
  return 3_600_000;
}

/**
 * Humanizes a countdown target by magnitude:
 * - < 1h: "47m 12s" (urgent, updates every 1s)
 * - < 24h: "6h 32m" (soon, updates every 60s)
 * - < 7d: "3d 14h" (calm, updates every 60s)
 * - >= 7d: "2w" / "1mo" (calm, updates every 1h)
 */
export function useHumanizedCountdown(
  endAt: string | number | null | undefined
): HumanizedCountdownResult {
  const { t } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    getRemainingSeconds(endAt)
  );

  useEffect(() => {
    const startAt = Date.now();
    const initial = getRemainingSeconds(endAt);
    setSecondsLeft(initial);

    if (initial <= 0) return;

    let timer: number | undefined;

    const scheduleNext = (currentSeconds: number) => {
      const interval = getUpdateIntervalMs(currentSeconds);
      if (interval <= 0) return;

      timer = window.setTimeout(() => {
        const next =
          typeof endAt === 'number'
            ? Math.max(0, Math.floor(endAt - (Date.now() - startAt) / 1000))
            : getRemainingSeconds(endAt);
        setSecondsLeft(next);
        scheduleNext(next);
      }, interval);
    };

    scheduleNext(initial);

    return () => {
      if (timer !== undefined) {
        window.clearTimeout(timer);
      }
    };
  }, [endAt]);

  const urgency = getUrgency(secondsLeft);

  let text = t('time.ended');
  if (secondsLeft > 0) {
    const mShort = t('time.minutes_short');
    const hShort = t('time.hours_short');
    const dShort = t('time.days_short');
    const wShort = t('time.weeks_short');
    const moShort = t('time.months_short');
    const sShort = t('time.seconds_short');

    if (secondsLeft < 3600) {
      const mins = Math.floor(secondsLeft / 60);
      const secs = secondsLeft % 60;
      text = `${mins}${mShort} ${secs}${sShort}`;
    } else if (secondsLeft < 86400) {
      const hrs = Math.floor(secondsLeft / 3600);
      const mins = Math.floor((secondsLeft % 3600) / 60);
      text = `${hrs}${hShort} ${mins}${mShort}`;
    } else if (secondsLeft < 7 * 86400) {
      const days = Math.floor(secondsLeft / 86400);
      const hrs = Math.floor((secondsLeft % 86400) / 3600);
      text = `${days}${dShort} ${hrs}${hShort}`;
    } else if (secondsLeft < 30 * 86400) {
      const weeks = Math.floor(secondsLeft / (7 * 86400));
      text = `${weeks}${wShort}`;
    } else {
      const months = Math.floor(secondsLeft / (30 * 86400));
      text = `${months}${moShort}`;
    }
  }

  return { text, urgency, secondsLeft };
}
