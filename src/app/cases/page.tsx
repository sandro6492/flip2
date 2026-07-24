"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Coins, PackageOpen } from "lucide-react";
import { apiFetch, type CaseDto } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/misc";
import { CaseOpener } from "@/components/cases/case-opener";
import { formatNumber } from "@/lib/utils";
import { DEMO_CASES } from "./demo-cases";

export default function CasesPage() {
  const [selected, setSelected] = useState<CaseDto | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["cases"],
    queryFn: () => apiFetch<{ cases: CaseDto[] }>("/api/cases").then((r) => r.data.cases),
    retry: 1,
  });

  // fall back to the local demo catalogue when the DB isn't seeded/connected yet
  const cases = (data && data.length > 0 ? data : DEMO_CASES) as CaseDto[];
  const usingDemo = !data || data.length === 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-3 font-display text-3xl font-extrabold text-white sm:text-4xl">
            <PackageOpen className="h-8 w-8 text-neon-purple" /> Cases
          </h1>
          <p className="mt-2 max-w-xl text-slate-400">
            Spin the reel and unbox original collectibles. Sell them, upgrade them, or withdraw them to Roblox.
          </p>
        </div>
        {usingDemo && !isLoading && <Badge tone="gold">Preview catalogue — run the DB seed for live odds</Badge>}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-56" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {cases.map((c, i) => {
            const best = [...c.items].sort((a, b) => b.item.value - a.item.value)[0];
            return (
              <motion.button
                key={c.slug}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.5 }}
                whileHover={{ y: -6 }}
                onClick={() => setSelected(c)}
                className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5 text-left transition hover:border-white/20"
              >
                <div
                  className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full opacity-25 blur-3xl transition group-hover:opacity-50"
                  style={{ background: c.color }}
                />
                <div
                  className="flex h-28 items-center justify-center rounded-2xl text-6xl"
                  style={{ background: `radial-gradient(circle at 50% 65%, ${c.color}33, transparent 75%)` }}
                >
                  <span className="drop-shadow-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                    {c.emoji}
                  </span>
                </div>
                <h3 className="mt-3 font-display text-lg font-bold text-white">{c.name}</h3>
                <p className="line-clamp-1 text-xs text-slate-500">{c.tagline}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="flex items-center gap-1 rounded-lg bg-amber-400/10 px-2 py-1 font-mono text-sm font-bold text-amber-300">
                    <Coins className="h-3.5 w-3.5" /> {formatNumber(c.price)}
                  </span>
                  {best && (
                    <span className="text-[11px] text-slate-500">
                      best: {best.item.emoji} {best.item.name}
                    </span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      )}

      <CaseOpener caseData={selected} open={!!selected} onClose={() => setSelected(null)} />
    </div>
  );
}
