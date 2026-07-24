"use client";

import { motion } from "framer-motion";
import { Coins } from "lucide-react";
import { RARITY_META, type RarityKey } from "@/lib/constants";
import { cn, formatNumber } from "@/lib/utils";
import type { ItemDto } from "@/types";

/** Compact collectible card with rarity glow. */
export function ItemCard({
  item,
  size = "md",
  selected,
  onClick,
  badge,
}: {
  item: ItemDto;
  size?: "sm" | "md";
  selected?: boolean;
  onClick?: () => void;
  badge?: React.ReactNode;
}) {
  const rarity = RARITY_META[item.rarity as RarityKey] ?? RARITY_META.COMMON;
  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      whileHover={onClick ? { y: -3 } : undefined}
      whileTap={onClick ? { scale: 0.97 } : undefined}
      className={cn(
        "group relative w-full overflow-hidden rounded-2xl border bg-white/[0.03] text-left transition",
        onClick && "hover:bg-white/[0.06] cursor-pointer",
        selected ? "border-neon-blue/70 shadow-glow-blue" : "border-white/[0.08]",
        size === "sm" ? "p-3" : "p-4"
      )}
      style={selected ? { boxShadow: `0 0 24px ${rarity.glow}` } : { boxShadow: `inset 0 -30px 40px -30px ${rarity.glow}` }}
    >
      {badge && <div className="absolute right-2 top-2 z-10">{badge}</div>}
      <div
        className={cn(
          "flex items-center justify-center rounded-xl",
          size === "sm" ? "h-14 text-3xl" : "h-16 text-4xl"
        )}
        style={{ background: `radial-gradient(circle at 50% 60%, ${rarity.glow}, transparent 70%)` }}
      >
        <span className="drop-shadow-lg transition-transform duration-300 group-hover:scale-110">{item.emoji}</span>
      </div>
      <p className={cn("mt-2 truncate font-semibold text-white", size === "sm" ? "text-xs" : "text-sm")}>{item.name}</p>
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: rarity.color }}>
          {rarity.label}
        </span>
        <span className="flex items-center gap-0.5 font-mono text-[11px] font-bold text-amber-300">
          <Coins className="h-3 w-3" />
          {formatNumber(item.value)}
        </span>
      </div>
    </motion.button>
  );
}
