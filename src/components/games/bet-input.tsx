"use client";

import { Coins } from "lucide-react";
import { useBalance } from "@/stores/balance";
import { cn } from "@/lib/utils";

/**
 * Bet amount input with quick modifiers (½ / 2× / max).
 * Controlled: parent owns the numeric state.
 */
export function BetInput({
  amount,
  onChange,
  disabled,
  max,
}: {
  amount: number;
  onChange: (n: number) => void;
  disabled?: boolean;
  max?: number;
}) {
  const balance = useBalance((s) => s.balance);
  const cap = max ?? 100_000;
  const clampAmount = (n: number) => {
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.min(cap, Math.floor(n)));
  };

  const quick = [
    { label: "½", apply: () => onChange(Math.max(1, Math.floor(amount / 2))) },
    { label: "2×", apply: () => onChange(clampAmount(amount * 2 || 10)) },
    { label: "Max", apply: () => onChange(Math.max(1, Math.min(balance ?? cap, cap))) },
  ];

  return (
    <div>
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Bet amount</label>
        <span className="flex items-center gap-1 text-xs font-semibold text-amber-300">
          <Coins className="h-3 w-3" /> {balance == null ? "—" : balance.toLocaleString()}
        </span>
      </div>
      <div className="mt-1.5 flex overflow-hidden rounded-xl border border-white/10 bg-night-900/80 transition focus-within:border-neon-blue/50">
        <div className="relative flex-1">
          <Coins className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-400" />
          <input
            type="number"
            min={1}
            value={amount || ""}
            disabled={disabled}
            onChange={(e) => onChange(clampAmount(Number(e.target.value)))}
            placeholder="0"
            className="h-11 w-full bg-transparent pl-9 pr-2 font-mono text-base font-bold text-white placeholder:text-slate-600 focus:outline-none disabled:opacity-50"
          />
        </div>
        {quick.map((q) => (
          <button
            key={q.label}
            type="button"
            disabled={disabled}
            onClick={q.apply}
            className={cn(
              "border-l border-white/10 px-3.5 text-xs font-bold text-slate-300 transition hover:bg-white/10 hover:text-white",
              "disabled:opacity-40"
            )}
          >
            {q.label}
          </button>
        ))}
      </div>
    </div>
  );
}
