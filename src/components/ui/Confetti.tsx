import confetti from 'canvas-confetti';
import { useEffect } from 'react';

interface ConfettiProps {
  active: boolean;
  durationMs?: number;
  burst?: 'gentle' | 'celebration';
}

const ETHIOPIAN_PALETTE = ['#C8452B', '#2E7D32', '#B8860B', '#F6E3DD', '#E65100'];

export function fireConfetti(burst: 'gentle' | 'celebration' = 'gentle') {
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return;
  }

  if (burst === 'gentle') {
    confetti({
      particleCount: 55,
      spread: 65,
      origin: { y: 0.65 },
      colors: ETHIOPIAN_PALETTE,
    });
    return;
  }

  const end = Date.now() + 2600;
  const frame = () => {
    confetti({
      particleCount: 4,
      angle: 60,
      spread: 55,
      origin: { x: 0, y: 0.7 },
      colors: ETHIOPIAN_PALETTE,
    });
    confetti({
      particleCount: 4,
      angle: 120,
      spread: 55,
      origin: { x: 1, y: 0.7 },
      colors: ETHIOPIAN_PALETTE,
    });
    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };
  frame();
}

export function Confetti({
  active,
  burst = 'celebration',
}: ConfettiProps) {
  useEffect(() => {
    if (!active) return;
    fireConfetti(burst);
  }, [active, burst]);

  return null;
}
