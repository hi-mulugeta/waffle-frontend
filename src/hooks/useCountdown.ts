import { useEffect, useState } from 'react';

interface CountdownResult {
  secondsLeft: number;
  hours: number;
  minutes: number;
  seconds: number;
  days: number;
  isExpired: boolean;
  isUnderOneHour: boolean;
  isUnderOneDay: boolean;
  isUnderTwoDays: boolean;
  formattedClock: string;
}

function computeRemainingSeconds(target: string | number | null | undefined): number {
  if (target === null || target === undefined) return 0;
  if (typeof target === 'number') return Math.max(0, Math.floor(target));
  const ms = new Date(target).getTime() - Date.now();
  return Math.max(0, Math.floor(ms / 1000));
}

export function useCountdown(
  target: string | number | null | undefined
): CountdownResult {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    computeRemainingSeconds(target)
  );

  useEffect(() => {
    const startAt = Date.now();
    const initial = computeRemainingSeconds(target);
    setSecondsLeft(initial);

    if (initial <= 0) return;

    const timer = window.setInterval(() => {
      const next =
        typeof target === 'number'
          ? Math.max(0, Math.floor(target - (Date.now() - startAt) / 1000))
          : computeRemainingSeconds(target);
      setSecondsLeft(next);
      if (next <= 0) {
        window.clearInterval(timer);
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [target]);

  const days = Math.floor(secondsLeft / 86400);
  const hours = Math.floor(secondsLeft / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;
  const pad = (n: number) => String(n).padStart(2, '0');

  const formattedClock =
    hours > 0
      ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
      : `${pad(minutes)}:${pad(seconds)}`;

  return {
    secondsLeft,
    days,
    hours,
    minutes,
    seconds,
    isExpired: secondsLeft <= 0,
    isUnderOneHour: secondsLeft > 0 && secondsLeft < 3600,
    isUnderOneDay: secondsLeft > 0 && secondsLeft < 86400,
    isUnderTwoDays: secondsLeft > 0 && secondsLeft < 172800,
    formattedClock,
  };
}
