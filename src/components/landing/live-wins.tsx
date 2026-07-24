"use client";

/**
 * Live winnings marquee — merges socket feed with the last polled snapshot,
 * loops seamlessly via duplicated track. Pause on hover.
 */
import { useMemo } from "react";
import { GAME_MAP, type GameKey } from "@/lib/constants";
import { useLive } from "@/stores/live";
import { useSiteStats } from "@/hooks/use-site-stats";
import { formatCompact } from "@/lib/utils";
import type { WinFeedEvent } from "@/lib/socket-emit";

function WinChip({ e }: { e: WinFeedEvent }) {
  const game = GAME_MAP[e.game as GameKey];
  return (
    <div className="mx-1.5 flex shrink-0 items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 backdrop-blur">
      <div
        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold text-night-950"
        style={{ background: `linear-gradient(135deg, ${game?.accent ?? "#38e1ff"}, #8b5cf6)` }}
      >
        {e.username.charAt(0).toUpperCase()}
      </div>
      <div className="leading-tight">
        <p className="text-xs font-semibold text-white">
          {e.username} <span className="font-normal text-slate-500">won on</span> {game?.name ?? e.game}
        </p>
        <p className="font-mono text-sm font-bold text-amber-300">
          +{formatCompact(e.payout)}{" "}
          <span className="text-xs font-semibold text-emerald-400">{e.multiplier}×</span>
        </p>
      </div>
    </div>
  );
}

export function LiveWins() {
  const socketFeed = useLive((s) => s.feed);
  const { data } = useSiteStats();

  const items = useMemo(() => {
    const seen = new Set<string>();
    const merged = [...socketFeed, ...(data?.recentWins ?? [])].filter((e) => {
      if (seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    });
    return merged.slice(0, 16);
  }, [socketFeed, data?.recentWins]);

  if (items.length === 0) return null;

  return (
    <section className="relative z-10 border-y border-white/[0.06] bg-night-900/40 py-4">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-night-950 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-night-950 to-transparent" />
      <div className="overflow-hidden" aria-label="Latest wins">
        <div className="marquee-track">
          {[...items, ...items].map((e, i) => (
            <WinChip key={`${e.id}-${i}`} e={e} />
          ))}
        </div>
      </div>
    </section>
  );
}
