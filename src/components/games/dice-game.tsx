"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GameLayout } from "./game-layout";
import { BetInput } from "./bet-input";
import { ResultBanner, type Banner } from "./result-banner";
import { celebrateResult } from "./utils";
import { useSfx } from "@/hooks/use-sfx";
import { useBalance } from "@/stores/balance";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { sleep } from "@/lib/utils";

interface DiceResponse {
  won: boolean;
  balance: number;
  payout: number;
  possibleMultiplier: number;
  outcome: { roll: number; target: number; won: boolean };
}

export function DiceGame() {
  const { status } = useSession();
  const [amount, setAmount] = useState(100);
  const [target, setTarget] = useState(50);
  const [rolling, setRolling] = useState(false);
  const [display, setDisplay] = useState<number | null>(null);
  const [banner, setBanner] = useState<Banner | null>(null);
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);

  const multiplier = Math.floor(((100 / target) * 0.97) * 100) / 100;

  const roll = async () => {
    if (status !== "authenticated") return toast.info("Sign in to play");
    if (rolling) return;
    setRolling(true);
    setBanner(null);
    sfx.bet();

    try {
      const api = apiFetch<DiceResponse>("/api/games/dice", {
        method: "POST",
        body: JSON.stringify({ amount, target }),
      });

      // scramble animation while the server settles
      const scramble = (async () => {
        for (let i = 0; i < 14; i++) {
          if (!mounted.current) return;
          setDisplay(Math.floor(Math.random() * 10000) / 100);
          sfx.tick();
          await sleep(60 + i * 14);
        }
      })();

      const { data } = await api;
      await scramble;
      if (!mounted.current) return;

      setDisplay(data.outcome.roll);
      setBalance(data.balance);
      setBanner({
        won: data.won,
        text: data.won ? `${data.outcome.roll.toFixed(2)} — under ${target}!` : `${data.outcome.roll.toFixed(2)} — over the line`,
        payout: data.payout,
      });
      celebrateResult(sfx, data.won, data.payout);
      await sleep(2600);
      if (mounted.current) setBanner(null);
    } catch (e) {
      toast.error("Roll failed", e instanceof Error ? e.message : undefined);
    } finally {
      if (mounted.current) setRolling(false);
    }
  };

  return (
    <GameLayout
      game="DICE"
      controls={
        <>
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Roll under</label>
              <span className="font-mono text-sm font-bold text-neon-blue">{target}</span>
            </div>
            <input
              type="range"
              min={2}
              max={98}
              value={target}
              disabled={rolling}
              onChange={(e) => setTarget(Number(e.target.value))}
              className="mt-2"
            />
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-white/[0.04] p-2">
                <p className="text-[10px] uppercase text-slate-500">Chance</p>
                <p className="font-mono text-sm font-bold text-white">{target}%</p>
              </div>
              <div className="rounded-lg bg-white/[0.04] p-2">
                <p className="text-[10px] uppercase text-slate-500">Payout</p>
                <p className="font-mono text-sm font-bold text-neon-blue">{multiplier}×</p>
              </div>
              <div className="rounded-lg bg-white/[0.04] p-2">
                <p className="text-[10px] uppercase text-slate-500">On win</p>
                <p className="font-mono text-sm font-bold text-amber-300">{Math.floor(amount * multiplier).toLocaleString()}</p>
              </div>
            </div>
          </div>
          <BetInput amount={amount} onChange={setAmount} disabled={rolling} />
          <Button onClick={roll} loading={rolling} size="lg" className="w-full" disabled={amount < 1}>
            <Dices className="h-4 w-4" /> Roll dice
          </Button>
        </>
      }
      stage={
        <div className="relative flex h-full min-h-[440px] flex-col items-center justify-center gap-10 p-6">
          <ResultBanner banner={banner} />

          <motion.div
            key={display}
            initial={{ scale: 0.85 }}
            animate={{ scale: 1 }}
            className={`font-mono text-7xl font-extrabold md:text-8xl ${
              display == null
                ? "text-slate-600"
                : display < target
                  ? "text-emerald-300 drop-shadow-[0_0_30px_rgba(52,211,153,0.4)]"
                  : "text-rose-300 drop-shadow-[0_0_30px_rgba(244,63,94,0.35)]"
            }`}
          >
            {display == null ? "?.??" : display.toFixed(2)}
          </motion.div>

          {/* target bar */}
          <div className="w-full max-w-lg">
            <div className="relative h-4 overflow-hidden rounded-full bg-white/10">
              <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-emerald-500 to-emerald-400" style={{ width: `${target}%` }} />
              <div className="absolute inset-y-0 right-0 bg-gradient-to-l from-rose-500/80 to-rose-400/60" style={{ width: `${100 - target}%` }} />
              {display != null && (
                <motion.div
                  className="absolute top-1/2 h-7 w-1.5 -translate-y-1/2 rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.9)]"
                  initial={{ left: "50%" }}
                  animate={{ left: `calc(${Math.min(99, Math.max(0, display))}% - 3px)` }}
                  transition={{ type: "spring", stiffness: 160, damping: 20 }}
                />
              )}
            </div>
            <div className="mt-2 flex justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>0.00</span>
              <span className="text-emerald-400">win zone &lt; {target}</span>
              <span>100.00</span>
            </div>
          </div>
        </div>
      }
    />
  );
}
