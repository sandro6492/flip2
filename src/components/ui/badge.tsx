import { type HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Tone = "blue" | "purple" | "green" | "gold" | "red" | "gray";

const tones: Record<Tone, string> = {
  blue: "bg-neon-blue/10 text-neon-blue border-neon-blue/30",
  purple: "bg-neon-purple/10 text-neon-purple border-neon-purple/30",
  green: "bg-emerald-400/10 text-emerald-300 border-emerald-400/30",
  gold: "bg-amber-400/10 text-amber-300 border-amber-400/30",
  red: "bg-rose-400/10 text-rose-300 border-rose-400/30",
  gray: "bg-white/5 text-slate-300 border-white/10",
};

export function Badge({
  tone = "gray",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}
