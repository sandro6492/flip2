"use client";

import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Activity, Coins, Gamepad2, Inbox, ShieldOff, Ticket, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/misc";
import { AreaChart } from "@/components/charts/area-chart";
import { CountUp } from "@/components/effects/count-up";
import { apiFetch } from "@/types";
import { cn, formatCompact, formatNumber, timeAgo } from "@/lib/utils";

interface Overview {
  kpis: {
    users: number; bannedUsers: number; totalWagered: number; gamesPlayed: number;
    pendingWithdrawals: number; pendingDeposits: number; activePromos: number;
  };
  series: { day: string; count: number; volume: number }[];
  recentTransactions: { id: string; type: string; amount: number; createdAt: string; username: string }[];
}

export default function AdminOverview() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => apiFetch<Overview>("/api/admin/overview").then((r) => r.data),
    refetchInterval: 30_000,
  });

  const kpis = data ? [
    { icon: Users, label: "Total users", value: data.kpis.users, sub: `${data.kpis.bannedUsers} banned`, accent: "#38e1ff" },
    { icon: Coins, label: "Coins wagered", value: data.kpis.totalWagered, sub: "all time", accent: "#fbbf24" },
    { icon: Gamepad2, label: "Games played", value: data.kpis.gamesPlayed, sub: "all time", accent: "#a855f7" },
    { icon: Inbox, label: "Pending requests", value: data.kpis.pendingWithdrawals + data.kpis.pendingDeposits, sub: `${data.kpis.pendingWithdrawals}W / ${data.kpis.pendingDeposits}D`, accent: "#ec4899" },
    { icon: Ticket, label: "Active promos", value: data.kpis.activePromos, sub: "codes", accent: "#34d399" },
    { icon: ShieldOff, label: "Banned", value: data.kpis.bannedUsers, sub: "accounts", accent: "#f87171" },
  ] : [];

  const chartData = (() => {
    if (!data) return [];
    // fill gaps over the last 14 days
    const map = new Map(data.series.map((s) => [s.day, s.count]));
    return Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = d.toISOString().slice(0, 10);
      return { label: key.slice(5), value: map.get(key) ?? 0 };
    });
  })();

  return (
    <div className="space-y-6">
      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
          {kpis.map((k, i) => (
            <motion.div key={k.label} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
              <Card className="p-4">
                <k.icon className="h-5 w-5" style={{ color: k.accent }} />
                <p className="mt-2 font-mono text-xl font-extrabold text-white">
                  <CountUp value={k.value} format="compact" />
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">{k.label}</p>
                <p className="text-[10px] text-slate-600">{k.sub}</p>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5 text-neon-blue" /> Bets per day</CardTitle>
            <Badge tone="blue">14 days</Badge>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-44" /> : <AreaChart data={chartData} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Latest coin movement</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-9" />)}</div>
            ) : (
              <div className="space-y-1.5">
                {data?.recentTransactions.map((t) => (
                  <div key={t.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3.5 py-2 text-sm">
                    <span className="w-28 truncate text-xs font-bold uppercase tracking-wide text-slate-400">{t.type.replace(/_/g, " ")}</span>
                    <span className="truncate text-slate-300">{t.username}</span>
                    <span className={cn("ml-auto font-mono text-xs font-bold", t.amount >= 0 ? "text-emerald-300" : "text-rose-400")}>
                      {t.amount >= 0 ? "+" : ""}{formatNumber(t.amount)}
                    </span>
                    <span className="w-14 text-right text-[10px] text-slate-600">{timeAgo(t.createdAt)}</span>
                  </div>
                ))}
                {data && data.recentTransactions.length === 0 && (
                  <p className="py-8 text-center text-sm text-slate-500">No transactions yet</p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
