"use client";

import { useCallback } from "react";
import { sounds } from "@/lib/sounds";
import { useSettings } from "@/stores/settings";

/**
 * Sound effects gated by the user's sound preference.
 * Usage: const sfx = useSfx(); sfx.win();
 */
export function useSfx() {
  const enabled = useSettings((s) => s.sound);

  const wrap = useCallback(
    <A extends unknown[]>(fn: (...args: A) => void) =>
      (...args: A) => {
        if (enabled) fn(...args);
      },
    [enabled]
  );

  return {
    click: wrap(sounds.click),
    bet: wrap(sounds.bet),
    coin: wrap(sounds.coin),
    tick: wrap(sounds.tick),
    reveal: wrap(sounds.reveal),
    win: wrap(sounds.win),
    bigWin: wrap(sounds.bigWin),
    lose: wrap(sounds.lose),
    crash: wrap(sounds.crash),
    caseTick: wrap(sounds.caseTick),
  };
}
