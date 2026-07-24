"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Coins, Gamepad2, Package, Percent, TrendingUp, Trophy } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, Skeleton, EmptyState } from "@/components/ui/misc";
import { CountUp } from "@/components/effects/count-up";
import { apiFetch, type AchievementDto, type BetDto, type UserProfile } from "@/types";
import { levelProgress } from "@/lib/xp";
import { GAME_MAP, type GameKey } from "@/lib/constants";
import { cn, formatCompact, formatNumber, timeAgo } from "@/lib/utils";

/** Circular XP ring around the avatar. */
function LevelRing({ xp, size = 112 }: { xp: number; size?: number }) {
  const { level, progress } = levelProgress(xp);
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={7} className="stroke-white/10" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={7}
          strokeLinecap="round"
          className="stroke-[url(#level-grad)]"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - progress) }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
        />
        <defs>
          <linearGradient id="level-grad" x1="0" y1="0" x2={size} y2={size}>
            <stop stopColor="#38e1ff" />
            <stop offset="1" stopColor="#a855f7" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-extrabold text-white">{level}</span>
        <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">level</span>
      </div>
    </div>
  );
}

export default function DashboardOverview() {
  const { data: me, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch<{ user: UserProfile }>("/api/user/me").then((r) => r.data.user),
  });
  const { data: bets } = useQuery({
    queryKey: ["my-bets"],
    queryFn: () => apiFetch<{ bets: BetDto[] }>("/api/user/bets?take=12").then((r) => r.data.bets),
  });
  const { data: achievements } = useQuery({
    queryKey: ["achievements"],
    queryFn: () => apiFetch<{ achievements: AchievementDto[] }>("/api/achievements").then((r) => r.data.achievements),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (!me) return null;

  const { into, needed } = levelProgress(me.xp);
  const winRate = me.gamesPlayed > 0 ? (me.gamesWon / me.gamesPlayed) * 100 : 0;

  const stats = [
    { icon: TrendingUp, label: "Total wagered", value: me.totalWagered, accent: "#38e1ff" },
    { icon: Coins, label: "Total won", value: me.totalWon, accent: "#fbbf24" },
    { icon: Trophy, label: "Biggest win", value: me.biggestWin, accent: "#ec4899" },
    { icon: Gamepad2, label: "Games played", value: me.gamesPlayed, accent: "#a855f7" },
    { icon: Percent, label: "Win rate", value: winRate, suffix: "%", accent: "#34d399", decimals: true },
    { icon: Package, label: "Cases opened", value: me.casesOpened, accent: "#22d3ee" },
  ];

  return (
    <div className="space-y-6">
      {/* profile hero */}
      <Card glow="#8b5cf6" className="p-6">
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div className="relative">
            <LevelRing xp={me.xp} />
            <div className="absolute inset-0 flex items-center justify-center">
              <Avatar name={me.username} src={me.robloxAvatar ?? me.image} size={64} className="translate-y-[-1px]" />
            </div>
          </div>
          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h1 className="font-display text-2xl font-extrabold text-white">{me.username}</h1>
              {me.role !== "USER" && <Badge tone="purple">{me.role}</Badge>}
              {me.robloxUsername && <Badge tone="blue">🎮 {me.robloxUsername}</Badge>}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Member since {timeAgo(me.createdAt)} · {formatNumber(me.xp)} XP ({formatNumber(into)}/{formatNumber(needed)} to level{" "}
              {levelProgress(me.xp).level + 1})
            </p>
          </div>
          <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 px-5 py-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Balance</p>
            <p className="font-mono text-2xl font-extrabold text-amber-300">
              <CountUp value={me.balance} />
            </p>
          </div>
        </div>
      </Card>

      {/* stat grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="p-4">
              <s.icon className="h-5 w-5" style={{ color: s.accent }} />
              <p className="mt-2 font-mono text-xl font-extrabold text-white">
                <CountUp value={s.value} format="compact" suffix={s.suffix ?? ""} />
              </p>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{s.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* recent bets */}
        <Card>
          <CardHeader>
            <CardTitle>Match history</CardTitle>
          </CardHeader>
          <CardContent>
            {!bets || bets.length === 0 ? (
              <EmptyState icon="🎲" title="No games yet" description="Your recent rounds will show up here." />
            ) : (
              <div className="space-y-1.5">
                {bets.map((b) => {
                  const won = b.payout > 0;
                  const game = GAME_MAP[b.game as GameKey];
                  return (
                    <div key={b.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3.5 py-2.5 text-sm">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: game?.accent ?? "#64748b" }} />
                      <span className="w-20 font-semibold text-white">{game?.name ?? b.game}</span>
                      <span className="font-mono text-xs text-slate-500">{formatNumber(b.amount)}</span>
                      <span className={cn("ml-auto font-mono text-xs font-bold", won ? "text-emerald-300" : "text-rose-400")}>
                        {won ? `+${formatNumber(b.payout)}` : `-${formatNumber(b.amount)}`}
                      </span>
                      <span className="w-14 text-right font-mono text-[11px] text-slate-500">
                        {b.multiplier > 0 ? `${Math.round(b.multiplier * 100) / 100}×` : "—"}
                      </span>
                      <span className="w-16 text-right text-[10px] text-slate-600">{timeAgo(b.createdAt)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* achievements */}
        <Card>
          <CardHeader>
            <CardTitle>Achievements</CardTitle>
            <Badge tone="blue">{achievements?.filter((a) => a.unlockedAt).length ?? 0}/{achievements?.length ?? 0}</Badge>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {(achievements ?? []).map((a) => (
                <div
                  key={a.id}
                  title={a.description}
                  className={cn(
                    "rounded-xl border p-3 text-center transition",
                    a.unlockedAt
                      ? "border-amber-400/40 bg-amber-400/[0.07]"
                      : "border-white/[0.06] bg-white/[0.02] opacity-45 grayscale"
                  )}
                >
                  <span className="text-2xl">{a.icon}</span>
                  <p className="mt-1 text-xs font-bold text-white">{a.name}</p>
                  <p className="mt-0.5 line-clamp-2 text-[10px] text-slate-500">{a.description}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
