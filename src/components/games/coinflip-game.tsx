"use client";

import { useEffect, useRef, useState } from "react";
import { useAnimationControls, motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { GameLayout } from "./game-layout";
import { BetInput } from "./bet-input";
import { ResultBanner, type Banner } from "./result-banner";
import { celebrateResult } from "./utils";
import { useSfx } from "@/hooks/use-sfx";
import { useBalance } from "@/stores/balance";
import { apiFetch } from "@/types";
import { toast } from "@/stores/toasts";
import { cn } from "@/lib/utils";
import { sleep } from "@/lib/utils";

type Side = "NOVA" | "ORBIT";

const SIDE_STYLE: Record<Side, { bg: string; label: string; sub: string }> = {
  NOVA: { bg: "from-cyan-400 to-sky-600", label: "NOVA", sub: "Cyan side" },
  ORBIT: { bg: "from-violet-500 to-fuchsia-600", label: "ORBIT", sub: "Violet side" },
};

interface FlipResponse {
  won: boolean;
  balance: number;
  payout: number;
  outcome: { picked: Side; landed: Side };
}

export function CoinflipGame() {
  const { status } = useSession();
  const [amount, setAmount] = useState(100);
  const [side, setSide] = useState<Side>("NOVA");
  const [flipping, setFlipping] = useState(false);
  const [banner, setBanner] = useState<Banner | null>(null);
  const [landed, setLanded] = useState<Side | null>(null);
  const controls = useAnimationControls();
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);
  const mounted = useRef(true);
  useEffect(() => () => void (mounted.current = false), []);

  const flip = async () => {
    if (status !== "authenticated") return toast.info("Sign in to play");
    if (flipping) return;
    setFlipping(true);
    setBanner(null);
    setLanded(null);
    sfx.bet();

    try {
      const api = apiFetch<FlipResponse>("/api/games/coinflip", {
        method: "POST",
        body: JSON.stringify({ amount, side }),
      });

      // long spin — 5 full turns to the front face
      const spin = controls.start({
        rotateY: 1800,
        transition: { duration: 2.1, ease: [0.25, 0.65, 0.3, 1] },
      });

      const { data } = await api;
      await spin;

      // resolve onto the correct face (front = NOVA, back = ORBIT)
      if (data.outcome.landed === "ORBIT") {
        sfx.tick();
        await controls.start({ rotateY: 1980, transition: { duration: 0.45, ease: "easeOut" } });
      }
      if (!mounted.current) return;

      setLanded(data.outcome.landed);
      setBalance(data.balance);
      setBanner({
        won: data.won,
        text: data.won ? `${data.outcome.landed} — you called it!` : `${data.outcome.landed} — tough luck`,
        payout: data.payout,
      });
      celebrateResult(sfx, data.won, data.payout);
      await sleep(2600);
      if (mounted.current) {
        controls.set({ rotateY: 0 });
        setBanner(null);
      }
    } catch (e) {
      controls.set({ rotateY: 0 });
      toast.error("Flip failed", e instanceof Error ? e.message : undefined);
    } finally {
      if (mounted.current) setFlipping(false);
    }
  };

  return (
    <GameLayout
      game="COINFLIP"
      controls={
        <>
          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Pick a side</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(Object.keys(SIDE_STYLE) as Side[]).map((s) => (
                <button
                  key={s}
                  onClick={() => !flipping && setSide(s)}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    side === s
                      ? "border-neon-blue/60 bg-neon-blue/10 shadow-glow-blue"
                      : "border-white/10 bg-white/[0.03] hover:border-white/25"
                  )}
                >
                  <div className={cn("h-6 w-6 rounded-full bg-gradient-to-br", SIDE_STYLE[s].bg)} />
                  <p className="mt-2 font-display text-sm font-extrabold text-white">{SIDE_STYLE[s].label}</p>
                  <p className="text-[10px] text-slate-500">{SIDE_STYLE[s].sub}</p>
                </button>
              ))}
            </div>
          </div>
          <BetInput amount={amount} onChange={setAmount} disabled={flipping} />
          <Button onClick={flip} loading={flipping} size="lg" className="w-full" disabled={amount < 1}>
            Flip for 1.96×
          </Button>
        </>
      }
      stage={
        <div className="relative flex h-full min-h-[440px] flex-col items-center justify-center gap-8 p-6">
          <ResultBanner banner={banner} />
          <div style={{ perspective: 900 }}>
            <motion.div
              animate={controls}
              className="relative h-48 w-48"
              style={{ transformStyle: "preserve-3d" }}
            >
              {/* NOVA face (front) */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-8 border-cyan-300/40 bg-gradient-to-br from-cyan-400 to-sky-600 text-night-950 shadow-glow-blue"
                style={{ backfaceVisibility: "hidden" }}
              >
                <span className="font-display text-4xl font-extrabold">N</span>
                <span className="text-xs font-bold uppercase tracking-widest">Nova</span>
              </div>
              {/* ORBIT face (back) */}
              <div
                className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-8 border-fuchsia-300/40 bg-gradient-to-br from-violet-500 to-fuchsia-600 text-night-950 shadow-glow-purple"
                style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
              >
                <span className="font-display text-4xl font-extrabold">O</span>
                <span className="text-xs font-bold uppercase tracking-widest">Orbit</span>
              </div>
            </motion.div>
          </div>
          <div className="h-8 text-center">
            {landed && !flipping ? (
              <p className="font-display text-xl font-extrabold text-white">
                Landed on <span className="text-gradient">{landed}</span>
              </p>
            ) : flipping ? (
              <p className="animate-pulse text-sm font-semibold text-slate-400">Flipping…</p>
            ) : (
              <p className="text-sm text-slate-500">Choose a side and flip the coin</p>
            )}
          </div>
        </div>
      }
    />
  );
}
