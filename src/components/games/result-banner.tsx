"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Frown, PartyPopper } from "lucide-react";
import { formatNumber } from "@/lib/utils";

export interface Banner {
  won: boolean;
  text: string;
  payout?: number;
}

/** Big animated win/lose flash over the game stage. */
export function ResultBanner({ banner }: { banner: Banner | null }) {
  return (
    <AnimatePresence>
      {banner && (
        <motion.div
          key={banner.text + String(banner.payout)}
          initial={{ opacity: 0, scale: 0.7, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.85, y: -14 }}
          transition={{ type: "spring", stiffness: 320, damping: 24 }}
          className="pointer-events-none absolute inset-x-0 top-8 z-20 mx-auto w-fit"
        >
          <div
            className={`flex items-center gap-3 rounded-2xl border px-6 py-3 backdrop-blur-xl ${
              banner.won
                ? "border-emerald-400/50 bg-emerald-400/15 shadow-[0_0_40px_rgba(52,211,153,0.35)]"
                : "border-rose-400/50 bg-rose-400/15 shadow-[0_0_40px_rgba(244,63,94,0.3)]"
            }`}
          >
            {banner.won ? (
              <PartyPopper className="h-6 w-6 text-emerald-300" />
            ) : (
              <Frown className="h-6 w-6 text-rose-300" />
            )}
            <div>
              <p className={`font-display text-lg font-extrabold ${banner.won ? "text-emerald-300" : "text-rose-300"}`}>
                {banner.text}
              </p>
              {banner.won && banner.payout != null && (
                <p className="font-mono text-sm font-bold text-amber-300">+{formatNumber(banner.payout)} coins</p>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
