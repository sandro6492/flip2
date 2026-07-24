"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { FairModal } from "./fair-modal";
import { GAME_MAP, type GameKey } from "@/lib/constants";

/**
 * Two-column game stage: controls on the left, animated arena on the right.
 */
export function GameLayout({
  game,
  controls,
  stage,
  below,
}: {
  game: GameKey;
  controls: ReactNode;
  stage: ReactNode;
  below?: ReactNode;
}) {
  const [fairOpen, setFairOpen] = useState(false);
  const meta = GAME_MAP[game];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-display text-3xl font-extrabold text-white">{meta.name}</h1>
            {meta.multiplayer && <Badge tone="green">Live</Badge>}
            <Badge tone="gray">Edge {meta.edge}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-400">{meta.description}</p>
        </div>
        <button
          onClick={() => setFairOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-2 text-sm font-semibold text-emerald-300 transition hover:border-emerald-400/50"
        >
          <ShieldCheck className="h-4 w-4" /> Provably fair
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
        <Card glow={meta.accent} className="h-fit space-y-5 p-5 lg:sticky lg:top-20">
          {controls}
          <p className="text-center text-[11px] leading-relaxed text-slate-600">
            Every round is derived from your seeds.{" "}
            <Link href="/dashboard/settings" className="text-neon-blue hover:underline">
              Manage fairness
            </Link>
          </p>
        </Card>

        <Card className="relative min-h-[440px] overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-24 bg-card-sheen" />
          {stage}
        </Card>
      </div>

      {below && <div className="mt-5">{below}</div>}

      <FairModal game={game} open={fairOpen} onClose={() => setFairOpen(false)} />
    </div>
  );
}
