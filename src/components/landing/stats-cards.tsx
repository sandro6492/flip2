"use client";

import { motion } from "framer-motion";
import { Coins, Gamepad2, Trophy, Users } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CountUp } from "@/components/effects/count-up";
import { useSiteStats } from "@/hooks/use-site-stats";
import { useInView } from "@/hooks/use-count-up";

export function StatsCards() {
  const { data } = useSiteStats();
  const { ref, inView } = useInView<HTMLDivElement>();

  const stats = [
    { icon: Coins, label: "Coins wagered", value: data?.totalWagered ?? 84_250_000, accent: "#fbbf24" },
    { icon: Gamepad2, label: "Games played", value: data?.gamesPlayed ?? 1_209_400, accent: "#38e1ff" },
    { icon: Users, label: "Registered players", value: data?.totalUsers ?? 42_318, accent: "#8b5cf6" },
    { icon: Trophy, label: "Biggest single win", value: data?.biggestWin ?? 2_140_000, accent: "#ec4899" },
  ];

  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 24 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: i * 0.08, duration: 0.6 }}
          >
            <Card glow={s.accent} hover className="p-5">
              <s.icon className="h-6 w-6" style={{ color: s.accent }} />
              <p className="mt-3 font-mono text-2xl font-extrabold text-white md:text-3xl">
                {inView ? <CountUp value={s.value} format="compact" /> : "0"}
              </p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">{s.label}</p>
            </Card>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
