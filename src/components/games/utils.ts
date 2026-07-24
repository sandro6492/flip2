"use client";

import { fireWinConfetti } from "@/lib/confetti";
import type { useSfx } from "@/hooks/use-sfx";

/** Unified win/lose celebration: sfx + confetti tiers. */
export function celebrateResult(sfx: ReturnType<typeof useSfx>, won: boolean, payout: number) {
  if (!won) {
    sfx.lose();
    return;
  }
  if (payout >= 5000) {
    sfx.bigWin();
    fireWinConfetti(true);
  } else if (payout >= 500) {
    sfx.win();
    fireWinConfetti(false);
  } else {
    sfx.coin();
  }
}
