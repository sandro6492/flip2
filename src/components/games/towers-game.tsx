"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { ShieldCheck, Skull } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GameLayout } from "./game-layout";
import { BetInput } from "./bet-input";
import { ResultBanner, type Banner } from "./result-banner";
import { celebrateResult } from "./utils";
import { useSfx } from "@/hooks/use-sfx";
import { useBalance } from "@/stores/balance";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { TOWER_LEVELS, TOWER_MODES, type TowerMode } from "@/lib/constants";
import { cn, formatNumber, sleep } from "@/lib/utils";

interface TowerState {
  betId: string | null;
  mode: TowerMode;
  columns: number;
  skulls: number;
  level: number;
  cleared: number[];
  layout: number[][] | null; // revealed on round end
  multiplier: number;
  nextMultiplier: number | null;
  over: boolean;
}

const EMPTY: TowerState = {
  betId: null, mode: "EASY", columns: 3, skulls: 1, level: 0, cleared: [],
  layout: null, multiplier: 1, nextMultiplier: null, over: false,
};

interface ApiState {
  betId?: string;
  balance: number;
  done: boolean;
  payout: number;
  mode: TowerMode;
  columns: number;
  skulls: number;
  level: number;
  cleared: number[];
  multiplier: number;
  nextMultiplier: number | null;
  fell?: boolean;
  layout?: number[][];
}

export function TowersGame() {
  const { status } = useSession();
  const [amount, setAmount] = useState(100);
  const [mode, setMode] = useState<TowerMode>("EASY");
  const [state, setState] = useState<TowerState>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);

  const active = !!state.betId && !state.over;

  const apply = (data: ApiState) =>
    setState((s) => ({
      ...s,
      level: data.level, cleared: data.cleared, multiplier: data.multiplier,
      nextMultiplier: data.nextMultiplier, layout: data.layout ?? null, over: data.done,
    }));

  const start = async () => {
    if (status !== "authenticated") return toast.info("Sign in to play");
    setBusy(true);
    setBanner(null);
    sfx.bet();
    try {
      const { data } = await apiFetch<ApiState>("/api/games/towers", {
        method: "POST",
        body: JSON.stringify({ action: "start", amount, mode }),
      });
      setBalance(data.balance);
      setState({
        betId: data.betId!, mode, columns: data.columns, skulls: data.skulls,
        level: 0, cleared: [], layout: null, multiplier: 1, nextMultiplier: data.nextMultiplier, over: false,
      });
    } catch (e) {
      toast.error("Can't start", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const finishRound = async (data: ApiState) => {
    setBalance(data.balance);
    const won = !data.fell;
    setBanner({
      won,
      text: data.fell ? "The tower fell!" : `Summit reached — ${data.multiplier}×`,
      payout: won ? data.payout : undefined,
    });
    if (data.fell) sfx.crash();
    celebrateResult(sfx, won, data.payout);
    await sleep(3000);
    setBanner(null);
    setState(EMPTY);
  };

  const pick = async (column: number) => {
    if (!active || busy) return;
    setBusy(true);
    sfx.click();
    try {
      const { data } = await apiFetch<ApiState>("/api/games/towers", {
        method: "POST",
        body: JSON.stringify({ action: "pick", betId: state.betId, level: state.level, column }),
      });
      apply(data);
      if (data.done) await finishRound(data);
      else sfx.reveal();
    } catch (e) {
      toast.error("Pick failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  const cashout = async () => {
    if (!active || busy) return;
    setBusy(true);
    try {
      const { data } = await apiFetch<ApiState>("/api/games/towers", {
        method: "POST",
        body: JSON.stringify({ action: "cashout", betId: state.betId }),
      });
      apply(data);
      setBalance(data.balance);
      setBanner({ won: true, text: `Climbed out at ${data.multiplier}×`, payout: data.payout });
      celebrateResult(sfx, true, data.payout);
      await sleep(2800);
      setBanner(null);
      setState(EMPTY);
    } catch (e) {
      toast.error("Cashout failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  };

  return (
    <GameLayout
      game="TOWERS"
      controls={
        <>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Difficulty</label>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {(Object.keys(TOWER_MODES) as TowerMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => !active && setMode(m)}
                  className={cn(
                    "rounded-xl border px-2 py-2 text-center transition",
                    mode === m ? "border-neon-purple/60 bg-neon-purple/10" : "border-white/10 bg-white/[0.03] hover:border-white/25"
                  )}
                >
                  <p className="text-xs font-bold text-white">{TOWER_MODES[m].label}</p>
                  <p className="text-[10px] text-slate-500">
                    {TOWER_MODES[m].skulls}💀 / {TOWER_MODES[m].columns}
                  </p>
                </button>
              ))}
            </div>
          </div>
          <BetInput amount={amount} onChange={setAmount} disabled={active} />
          {active ? (
            <>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-white/[0.04] p-2.5">
                  <p className="text-[10px] uppercase text-slate-500">Current</p>
                  <p className="font-mono text-base font-bold text-neon-blue">{state.multiplier.toFixed(2)}×</p>
                </div>
                <div className="rounded-lg bg-white/[0.04] p-2.5">
                  <p className="text-[10px] uppercase text-slate-500">Next floor</p>
                  <p className="font-mono text-base font-bold text-neon-purple">{state.nextMultiplier?.toFixed(2)}×</p>
                </div>
              </div>
              <Button onClick={cashout} variant="gold" size="lg" className="w-full" loading={busy} disabled={state.level === 0}>
                Cash out {formatNumber(Math.floor(amount * state.multiplier))}
              </Button>
            </>
          ) : (
            <Button onClick={start} loading={busy} size="lg" className="w-full" disabled={amount < 1}>
              Start climbing
            </Button>
          )}
        </>
      }
      stage={
        <div className="relative flex h-full min-h-[440px] flex-col-reverse items-center justify-center gap-1.5 p-6">
          <ResultBanner banner={banner} />
          {Array.from({ length: TOWER_LEVELS }, (_, level) => {
            const isCurrent = active && level === state.level;
            const isCleared = level < state.level;
            return (
              <div key={level} className="flex items-center gap-3">
                {/* floor label */}
                <span
                  className={cn(
                    "w-14 text-right font-mono text-[11px] font-bold",
                    isCurrent ? "text-neon-blue" : isCleared ? "text-emerald-400/80" : "text-slate-600"
                  )}
                >
                  {level + 1}F
                </span>
                <div className="flex gap-1.5">
                  {Array.from({ length: state.columns }, (_, col) => {
                    const picked = isCleared && state.cleared[level] === col;
                    const endRevealed = state.over && !!state.layout;
                    const isSkull = endRevealed && !!state.layout![level].includes(col);
                    return (
                      <motion.button
                        key={col}
                        onClick={() => isCurrent && pick(col)}
                        disabled={!isCurrent}
                        whileHover={isCurrent ? { scale: 1.08 } : undefined}
                        whileTap={isCurrent ? { scale: 0.92 } : undefined}
                        className={cn(
                          "flex h-10 w-14 items-center justify-center rounded-lg border transition md:h-11 md:w-16",
                          isCurrent
                            ? "border-neon-blue/50 bg-neon-blue/10 shadow-glow-blue hover:bg-neon-blue/20"
                            : picked
                              ? "border-emerald-400/50 bg-emerald-400/15"
                              : endRevealed && isSkull
                                ? "border-rose-400/50 bg-rose-500/15"
                                : "border-white/10 bg-white/[0.04] opacity-70"
                        )}
                      >
                        {picked ? (
                          <ShieldCheck className="h-4 w-4 text-emerald-300" />
                        ) : endRevealed && isSkull ? (
                          <Skull className="h-4 w-4 text-rose-400" />
                        ) : null}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <p className="order-first mb-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Summit · {TOWER_LEVELS} floors
          </p>
        </div>
      }
    />
  );
}
