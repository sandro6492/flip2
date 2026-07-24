"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Play, Shield, TrendingUp, Users } from "lucide-react";
import { CountUp } from "@/components/effects/count-up";
import { LogoMark } from "@/components/layout/logo";
import { useSiteStats } from "@/hooks/use-site-stats";
import { useLive } from "@/stores/live";

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.12 * i, duration: 0.7, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export function Hero() {
  const { data: stats } = useSiteStats();
  const liveOnline = useLive((s) => s.online);
  const online = liveOnline || stats?.online || 0;

  return (
    <section className="relative mx-auto flex max-w-7xl flex-col items-center px-4 pb-20 pt-16 text-center sm:px-6 md:pt-24">
      {/* floating coin */}
      <motion.div
        initial={{ opacity: 0, scale: 0.5, rotate: -30 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 60, damping: 14 }}
        className="relative mb-8"
      >
        <div className="absolute inset-0 -z-10 scale-[2.2] rounded-full bg-neon-blue/20 blur-3xl" />
        <div className="animate-float">
          <LogoMark size={96} />
        </div>
        <motion.div
          aria-hidden
          className="absolute inset-0 rounded-full border border-neon-blue/30"
          animate={{ scale: [1, 1.6], opacity: [0.7, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
        />
      </motion.div>

      <motion.div variants={fadeUp} initial="hidden" animate="show" custom={0}
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-neon-blue/30 bg-neon-blue/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-neon-blue">
        <Shield className="h-3.5 w-3.5" /> 100% Provably Fair
      </motion.div>

      <motion.h1
        variants={fadeUp}
        initial="hidden"
        animate="show"
        custom={1}
        className="max-w-4xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl md:text-7xl"
      >
        Flip your luck in the{" "}
        <span className="text-gradient">next-gen arcade</span>
      </motion.h1>

      <motion.p
        variants={fadeUp}
        initial="hidden"
        animate="show"
        custom={2}
        className="mt-6 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg"
      >
        Eight original games. Live multiplayer. Instant rewards. Deep progression with levels, missions and
        achievements — all powered by virtual coins and zero real money.
      </motion.p>

      <motion.div variants={fadeUp} initial="hidden" animate="show" custom={3} className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <Link href="/register">
          <motion.span
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className="inline-flex h-14 items-center gap-2 rounded-2xl bg-gradient-to-r from-neon-blue to-neon-violet px-8 text-base font-bold text-night-950 shadow-glow-blue transition hover:brightness-110"
          >
            <Play className="h-5 w-5 fill-current" /> Start playing free
          </motion.span>
        </Link>
        <Link href="/games">
          <span className="inline-flex h-14 items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.05] px-8 text-base font-semibold text-white backdrop-blur transition hover:border-white/30 hover:bg-white/[0.09]">
            Explore games <ArrowRight className="h-4 w-4" />
          </span>
        </Link>
      </motion.div>

      {/* jackpot + online strip */}
      <motion.div
        variants={fadeUp}
        initial="hidden"
        animate="show"
        custom={4}
        className="mt-14 grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2"
      >
        <Link href="/games/jackpot" className="group">
          <div className="relative overflow-hidden rounded-2xl border border-amber-400/25 bg-gradient-to-br from-amber-400/10 to-transparent p-5 text-left transition group-hover:border-amber-400/50">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-amber-400">
              <TrendingUp className="h-3.5 w-3.5" /> Live jackpot
            </p>
            <p className="mt-1 font-mono text-3xl font-extrabold text-white">
              <CountUp value={stats?.jackpot ?? 128_450} /> <span className="text-sm text-amber-300">coins</span>
            </p>
            <p className="mt-1 text-xs text-slate-500">One ticket takes the whole pot →</p>
          </div>
        </Link>
        <div className="relative overflow-hidden rounded-2xl border border-emerald-400/25 bg-gradient-to-br from-emerald-400/10 to-transparent p-5 text-left">
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-emerald-400">
            <Users className="h-3.5 w-3.5" /> Players online
          </p>
          <p className="mt-1 flex items-baseline gap-2 font-mono text-3xl font-extrabold text-white">
            <CountUp value={online} />
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
              <span className="relative h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">Battling in crash, jackpot & duels right now</p>
        </div>
      </motion.div>
    </section>
  );
}
