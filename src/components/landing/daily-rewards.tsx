"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDays, Gift, Sparkles } from "lucide-react";
import { DAILY_REWARDS } from "@/lib/constants";
import { formatNumber } from "@/lib/utils";
import { useInView } from "@/hooks/use-count-up";

export function DailyRewards() {
  const { ref, inView } = useInView<HTMLDivElement>(0.2);

  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-neon-purple/[0.08] via-transparent to-neon-blue/[0.08] p-8 md:p-12">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-neon-purple">
              <CalendarDays className="h-4 w-4" /> Daily rewards
            </p>
            <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              Show up. <span className="text-gradient">Stack up.</span>
            </h2>
            <p className="mt-3 max-w-lg text-slate-400">
              Claim free coins every 20 hours. Keep your streak alive to unlock the week&apos;s biggest drop — day
              seven pays <span className="font-bold text-amber-300">1,500 coins</span>.
            </p>
            <Link href="/register" className="mt-5 inline-block">
              <span className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-neon-purple to-neon-pink px-6 py-3 text-sm font-bold text-night-950 shadow-glow-purple transition hover:brightness-110">
                <Gift className="h-4 w-4" /> Claim day one
              </span>
            </Link>
          </div>

          <div className="grid w-full max-w-md grid-cols-7 gap-2">
            {DAILY_REWARDS.map((reward, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20, scale: 0.9 }}
                animate={inView ? { opacity: 1, y: 0, scale: 1 } : {}}
                transition={{ delay: 0.15 + i * 0.07, type: "spring", stiffness: 200, damping: 18 }}
                className={`relative rounded-xl border p-2.5 text-center ${
                  i === 6
                    ? "border-amber-400/60 bg-amber-400/10 shadow-glow-gold"
                    : "border-white/10 bg-white/[0.04]"
                }`}
              >
                {i === 6 && <Sparkles className="absolute -right-1.5 -top-1.5 h-4 w-4 text-amber-300" />}
                <p className="text-[10px] font-bold uppercase text-slate-500">Day {i + 1}</p>
                <p className={`mt-1 font-mono text-xs font-extrabold sm:text-sm ${i === 6 ? "text-amber-300" : "text-white"}`}>
                  {formatNumber(reward)}
                </p>
                <Gift className={`mx-auto mt-1.5 h-4 w-4 ${i === 6 ? "text-amber-300" : "text-slate-600"}`} />
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
