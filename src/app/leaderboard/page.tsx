"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Crown, Medal, TrendingUp, Trophy, Users, Zap } from "lucide-react";
import { apiFetch, type LeaderboardEntry } from "@/types";
import { Tabs } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Avatar, Skeleton } from "@/components/ui/misc";
import { CountUp } from "@/components/effects/count-up";
import { cn, formatCompact, formatNumber } from "@/lib/utils";

const BOARDS = [
  { key: "wins", label: "Biggest Wins", icon: Trophy, valueLabel: "won" },
  { key: "richest", label: "Richest Players", icon: Users, valueLabel: "coins" },
  { key: "level", label: "Highest Level", icon: Zap, valueLabel: "XP" },
  { key: "weekly", label: "Weekly Grinders", icon: TrendingUp, valueLabel: "wagered" },
] as const;

const PODIUM_STYLE = [
  { ring: "border-amber-400 shadow-glow-gold", crown: "text-amber-400", height: "h-28" },
  { ring: "border-slate-300", crown: "text-slate-300", height: "h-20" },
  { ring: "border-orange-600", crown: "text-orange-500", height: "h-16" },
];

export default function LeaderboardPage() {
  const [board, setBoard] = useState<string>("wins");
  const active = BOARDS.find((b) => b.key === board)!;

  const { data, isLoading } = useQuery({
    queryKey: ["leaderboard", board],
    queryFn: () =>
      apiFetch<{ entries: LeaderboardEntry[]; demo?: boolean }>(`/api/leaderboard?type=${board}`).then((r) => r.data),
    placeholderData: (prev) => prev,
  });

  const entries = data?.entries ?? [];
  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);

  // podium display order: 2nd, 1st, 3rd
  const podiumOrder = [podium[1], podium[0], podium[2]].filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
          Hall of <span className="text-gradient">Legends</span>
        </h1>
        <p className="mt-2 text-slate-400">The best of the best across the whole arcade.</p>
      </div>

      <div className="mb-8 flex justify-center">
        <Tabs
          className="leaderboard"
          tabs={BOARDS.map((b) => ({
            key: b.key,
            label: (
              <span className="flex items-center gap-1.5">
                <b.icon className="h-3.5 w-3.5" /> <span className="hidden sm:inline">{b.label}</span>
              </span>
            ),
          }))}
          active={board}
          onChange={setBoard}
        />
      </div>

      {data?.demo && (
        <div className="mb-6 flex justify-center">
          <Badge tone="gold">Preview data — live standings appear once players join</Badge>
        </div>
      )}

      {/* podium */}
      <div className="mb-10 flex items-end justify-center gap-4">
        {isLoading
          ? [1, 0, 2].map((i) => <Skeleton key={i} className={cn("w-28 rounded-t-3xl", PODIUM_STYLE[i].height)} />)
          : podiumOrder.map((entry) => {
              const style = PODIUM_STYLE[entry.rank - 1];
              return (
                <motion.div
                  key={entry.userId}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: entry.rank * 0.12, type: "spring", stiffness: 120, damping: 16 }}
                  className="flex flex-col items-center"
                >
                  <div className="relative mb-3">
                    {entry.rank === 1 && <Crown className="absolute -top-6 left-1/2 h-6 w-6 -translate-x-1/2 text-amber-400" />}
                    <div className={cn("rounded-full border-4 p-0.5", style.ring)}>
                      <Avatar name={entry.username} src={entry.image} size={entry.rank === 1 ? 72 : 56} />
                    </div>
                  </div>
                  <p className="max-w-[110px] truncate text-sm font-bold text-white">{entry.username}</p>
                  <p className="font-mono text-xs font-bold text-amber-300">
                    <CountUp value={entry.value} format="compact" />
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">{active.valueLabel}</p>
                  <div
                    className={cn(
                      "mt-3 flex w-28 items-start justify-center rounded-t-3xl border-x border-t border-white/10 bg-gradient-to-b from-white/[0.08] to-transparent pt-2",
                      style.height
                    )}
                  >
                    <span className={cn("font-display text-3xl font-extrabold", style.crown)}>{entry.rank}</span>
                  </div>
                </motion.div>
              );
            })}
      </div>

      {/* rest of table */}
      <div className="space-y-2">
        {isLoading
          ? Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-14" />)
          : rest.map((entry, i) => (
              <motion.div
                key={entry.userId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04 }}
                className="flex items-center gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-3 transition hover:border-white/[0.14] hover:bg-white/[0.05]"
              >
                <span className="w-8 text-center font-display text-lg font-extrabold text-slate-500">
                  {entry.rank}
                </span>
                <Avatar name={entry.username} src={entry.image} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-white">{entry.username}</p>
                  <p className="text-xs text-slate-500">
                    Level {entry.level}
                    {entry.extra ? ` · ${entry.extra}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-extrabold text-amber-300">{formatNumber(entry.value)}</p>
                  <p className="text-[10px] uppercase tracking-wider text-slate-600">{active.valueLabel}</p>
                </div>
                {entry.rank <= 6 && <Medal className="h-4 w-4 text-slate-600" />}
              </motion.div>
            ))}
        {!isLoading && rest.length === 0 && (
          <p className="py-10 text-center text-sm text-slate-500">
            Not enough players yet — be the first on this board.
          </p>
        )}
      </div>
    </div>
  );
}
