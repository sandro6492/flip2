"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowUpRight, Users } from "lucide-react";
import { GAMES } from "@/lib/constants";
import { useInView } from "@/hooks/use-count-up";

export function GamesGrid({ compact = false }: { compact?: boolean }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);

  return (
    <section ref={ref} className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="mb-10 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-neon-blue">Arcade floor</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Eight original ways to <span className="text-gradient">multiply</span>
        </h2>
        {!compact && (
          <p className="mx-auto mt-3 max-w-xl text-slate-400">
            Every round is settled from a provably-fair seed you can verify. No shortcuts, no secrets.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {GAMES.map((g, i) => (
          <motion.div
            key={g.key}
            initial={{ opacity: 0, y: 28 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: (i % 4) * 0.08, duration: 0.55 }}
          >
            <Link href={g.href} className="group block h-full">
              <div
                className="relative h-full overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.03] p-5 transition-all duration-300 group-hover:-translate-y-1.5 group-hover:border-white/[0.18]"
                style={{ boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.06)" }}
              >
                <div
                  className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-20 blur-2xl transition-opacity duration-300 group-hover:opacity-50"
                  style={{ background: g.accent }}
                />
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl font-display text-lg font-extrabold text-night-950"
                    style={{ background: `linear-gradient(135deg, ${g.accent}, #8b5cf6)` }}
                  >
                    {g.name.charAt(0)}
                  </div>
                  <ArrowUpRight className="h-5 w-5 text-slate-600 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <h3 className="font-display text-lg font-bold text-white transition group-hover:text-neon-blue">
                    {g.name}
                  </h3>
                  {g.multiplayer && (
                    <span className="flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                      <Users className="h-2.5 w-2.5" /> Live
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{g.description}</p>
                <p className="mt-3 text-xs font-semibold text-slate-500">
                  House edge <span style={{ color: g.accent }}>{g.edge}</span>
                </p>
              </div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
