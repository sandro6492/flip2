"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

/** Animated pill tabs with a sliding indicator. */
export function Tabs({
  tabs,
  active,
  onChange,
  className,
}: {
  tabs: { key: string; label: React.ReactNode }[];
  active: string;
  onChange: (key: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1", className)}>
      {tabs.map((tab) => {
        const selected = tab.key === active;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={cn(
              "relative rounded-xl px-4 py-2 text-sm font-semibold transition-colors",
              selected ? "text-night-950" : "text-slate-400 hover:text-white"
            )}
          >
            {selected && (
              <motion.span
                layoutId={className ? `tab-${className}` : "tab-pill"}
                className="absolute inset-0 rounded-xl bg-gradient-to-r from-neon-blue to-neon-violet"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
