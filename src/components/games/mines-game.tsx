"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { Bomb, Gem } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GameLayout } from "./game-layout";
import { BetInput } from "./bet-input";
import { ResultBanner, type Banner } from "./result-banner";
import { celebrateResult } from "./utils";
import { useSfx } from "@/hooks/use-sfx";
import { useBalance } from "@/stores/balance";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { formatNumber, sleep } from "@/lib/utils";

interface MinesState {
  betId: string | null;
  mines: number;
  revealed: number[];
  positions: number[] | null; // shown after round ends
  multiplier: number;
  over: boolean;
}

const EMPTY: MinesState = { betId: null, mines: 3, revealed: [], positions: null, multiplier: 1, over: false };

interface ApiState {
  betId?: string;
  balance: number;
  multiplier: number;
  revealed: number[];
  remainingSafe: number;
  hitMine?: boolean;
  tile?: number;
  positions?: number[];
  done: boolean;
  payout: number;
}

export function MinesGame() {
  const { status } = useSession();
  const [amount, setAmount] = useState(100);
  const [mineCount, setMineCount] = useState(3);
  const [state, setState] = useState<MinesState>(EMPTY);
  const [busy, setBusy] = useState<number | "start" | "cashout" | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);

  const active = !!state.betId && !state.over;

  const start = async () => {
    if (status !== "authenticated") return toast.info("Sign in to play");
    setBusy("start");
    setBanner(null);
    sfx.bet();
    try {
      const { data } = await apiFetch<ApiState>("/api/games/mines", {
        method: "POST",
        body: JSON.stringify({ action: "start", amount, mines: mineCount }),
      });
      setBalance(data.balance);
      setState({
        betId: data.betId!, mines: mineCount, revealed: [], positions: null, multiplier: 1, over: false,
      });
    } catch (e) {
      toast.error("Can't start", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const reveal = async (tile: number) => {
    if (!active || busy) return;
    setBusy(tile);
    sfx.click();
    try {
      const { data } = await apiFetch<ApiState>("/api/games/mines", {
        method: "POST",
        body: JSON.stringify({ action: "reveal", betId: state.betId, tile }),
      });
      setState((s) => ({
        ...s,
        revealed: data.revealed,
        multiplier: data.multiplier,
        positions: data.positions ?? null,
        over: data.done,
      }));
      if (data.done) {
        setBalance(data.balance);
        const won = !data.hitMine;
        setBanner({
          won,
          text: data.hitMine ? "BOOM — mine hit!" : `Board cleared! ${data.multiplier}×`,
          payout: won ? data.payout : undefined,
        });
        if (data.hitMine) sfx.crash();
        celebrateResult(sfx, !!data.hitMine ? false : true, data.payout);
        await sleep(2800);
        setBanner(null);
        setState(EMPTY);
      } else {
        sfx.reveal();
      }
    } catch (e) {
      toast.error("Reveal failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const cashout = async () => {
    if (!active || busy) return;
    setBusy("cashout");
    try {
      const { data } = await apiFetch<ApiState>("/api/games/mines", {
        method: "POST",
        body: JSON.stringify({ action: "cashout", betId: state.betId }),
      });
      setBalance(data.balance);
      setState((s) => ({ ...s, positions: data.positions ?? null, over: true }));
      setBanner({ won: true, text: `Cashed out at ${data.multiplier}×`, payout: data.payout });
      celebrateResult(sfx, true, data.payout);
      await sleep(2800);
      setBanner(null);
      setState(EMPTY);
    } catch (e) {
      toast.error("Cashout failed", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(null);
    }
  };

  const profitPreview = Math.floor(amount * state.multiplier) - amount;

  return (
    <GameLayout
      game="MINES"
      controls={
        <>
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Mines</label>
              <span className="font-mono text-sm font-bold text-rose-300">{mineCount}</span>
            </div>
            <input
              type="range" min={1} max={24} value={mineCount} disabled={active}
              onChange={(e) => setMineCount(Number(e.target.value))} className="mt-2"
            />
          </div>
          <BetInput amount={amount} onChange={setAmount} disabled={active} />
          {active ? (
            <>
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="rounded-lg bg-white/[0.04] p-2.5">
                  <p className="text-[10px] uppercase text-slate-500">Multiplier</p>
                  <p className="font-mono text-base font-bold text-neon-blue">{state.multiplier.toFixed(2)}×</p>
                </div>
                <div className="rounded-lg bg-white/[0.04] p-2.5">
                  <p className="text-[10px] uppercase text-slate-500">Profit</p>
                  <p className="font-mono text-base font-bold text-emerald-300">+{formatNumber(Math.max(0, profitPreview))}</p>
                </div>
              </div>
              <Button
                onClick={cashout}
                variant="gold"
                size="lg"
                className="w-full"
                loading={busy === "cashout"}
                disabled={state.revealed.length === 0}
              >
                Cash out {formatNumber(Math.floor(amount * state.multiplier))}
              </Button>
            </>
          ) : (
            <Button onClick={start} loading={busy === "start"} size="lg" className="w-full" disabled={amount < 1}>
              Start round
            </Button>
          )}
        </>
      }
      stage={
        <div className="relative flex h-full min-h-[440px] items-center justify-center p-6">
          <ResultBanner banner={banner} />
          <div className="grid grid-cols-5 gap-2 md:gap-2.5">
            {Array.from({ length: 25 }, (_, i) => {
              const isRevealed = state.revealed.includes(i);
              const isMine = state.positions?.includes(i);
              const clickable = active && !isRevealed;
              return (
                <motion.button
                  key={i}
                  onClick={() => clickable && reveal(i)}
                  disabled={!clickable}
                  whileHover={clickable ? { scale: 1.07, y: -2 } : undefined}
                  whileTap={clickable ? { scale: 0.94 } : undefined}
                  className={`flex h-12 w-12 items-center justify-center rounded-xl border text-lg transition-colors md:h-14 md:w-14 ${
                    isRevealed
                      ? "border-emerald-400/50 bg-emerald-400/15 shadow-[0_0_18px_rgba(52,211,153,0.25)]"
                      : state.over && isMine
                        ? "border-rose-400/50 bg-rose-500/15"
                        : state.over
                          ? "border-white/10 bg-white/[0.03] opacity-60"
                          : "border-white/10 bg-white/[0.05] hover:border-neon-blue/40 hover:bg-neon-blue/10"
                  }`}
                >
                  {isRevealed ? (
                    <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }}>
                      <Gem className="h-5 w-5 text-emerald-300" />
                    </motion.span>
                  ) : state.over && isMine ? (
                    <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>
                      <Bomb className="h-5 w-5 text-rose-400" />
                    </motion.span>
                  ) : busy === i ? (
                    <span className="h-4 w-4 animate-ping rounded-full bg-neon-blue/60" />
                  ) : null}
                </motion.button>
              );
            })}
          </div>
        </div>
      }
    />
  );
}
