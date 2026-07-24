"use client";

import confetti from "canvas-confetti";

const BRAND_COLORS = ["#38e1ff", "#8b5cf6", "#ec4899", "#fbbf24", "#34d399", "#ffffff"];

/** Standard win burst from lower center. */
export function fireWinConfetti(big = false) {
  const base = {
    colors: BRAND_COLORS,
    disableForReducedMotion: true,
    zIndex: 200,
  };
  confetti({ ...base, particleCount: big ? 160 : 80, spread: 75, origin: { y: 0.75 } });
  if (big) {
    setTimeout(() => confetti({ ...base, particleCount: 120, angle: 60, spread: 60, origin: { x: 0, y: 0.8 } }), 150);
    setTimeout(() => confetti({ ...base, particleCount: 120, angle: 120, spread: 60, origin: { x: 1, y: 0.8 } }), 300);
  }
}

/** Falling coin rain for jackpots. */
export function coinRain(durationMs = 1800) {
  const end = Date.now() + durationMs;
  (function frame() {
    confetti({
      particleCount: 3,
      angle: 90,
      spread: 40,
      startVelocity: 25,
      gravity: 1.1,
      origin: { x: Math.random(), y: -0.05 },
      colors: ["#fbbf24", "#fde68a", "#f59e0b"],
      shapes: ["circle"],
      scalar: 0.9,
      zIndex: 200,
      disableForReducedMotion: true,
    });
    if (Date.now() < end) requestAnimationFrame(frame);
  })();
}
