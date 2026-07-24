"use client";

import { useState } from "react";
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
import { WHEEL_SEGMENTS } from "@/lib/constants";
import { sleep } from "@/lib/utils";

interface WheelResponse {
  won: boolean;
  balance: number;
  payout: number;
  outcome: { segmentIndex: number; label: string; multiplier: number };
}

/** Precompute segment angular spans (weights sum to 100 → 360deg). */
const SPANS: { start: number; end: number; mid: number }[] = (() => {
  let acc = 0;
  return WHEEL_SEGMENTS.map((s) => {
    const span = (s.weight / 100) * 360;
    const out = { start: acc, end: acc + span, mid: acc + span / 2 };
    acc += span;
    return out;
  });
})();

const CONIC = `conic-gradient(${WHEEL_SEGMENTS.map((s, i) => `${s.color} ${SPANS[i].start}deg ${SPANS[i].end}deg`).join(", ")})`;

export function WheelGame() {
  const { status } = useSession();
  const [amount, setAmount] = useState(100);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [banner, setBanner] = useState<Banner | null>(null);
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);

  const spin = async () => {
    if (status !== "authenticated") return toast.info("Sign in to play");
    if (spinning) return;
    setSpinning(true);
    setBanner(null);
    sfx.bet();

    try {
      const { data } = await apiFetch<WheelResponse>("/api/games/wheel", {
        method: "POST",
        body: JSON.stringify({ amount }),
      });

      // land the segment mid (with slight jitter) under the top pointer
      const seg = SPANS[data.outcome.segmentIndex];
      const jitter = (Math.random() - 0.5) * (seg.end - seg.start) * 0.55;
      const current = ((rotation % 360) + 360) % 360;
      const targetMod = (360 - seg.mid + jitter) % 360;
      const delta = (targetMod - current + 360) % 360;
      const finalRotation = rotation + 360 * 5 + delta;

      // ticking sound that decelerates with the wheel
      void (async () => {
        for (let i = 0; i < 26; i++) {
          sfx.tick();
          await sleep(90 + i * 22);
        }
      })();

      setRotation(finalRotation);
      await sleep(4600);

      setBalance(data.balance);
      setBanner({
        won: data.won,
        text: data.payout > 0 ? `${data.outcome.label} — it lands!` : "Dead slice — no payout",
        payout: data.payout > 0 ? data.payout : undefined,
      });
      celebrateResult(sfx, data.won, data.payout);
      await sleep(2800);
      setBanner(null);
    } catch (e) {
      toast.error("Spin failed", e instanceof Error ? e.message : undefined);
    } finally {
      setSpinning(false);
    }
  };

  return (
    <GameLayout
      game="WHEEL"
      controls={
        <>
          <BetInput amount={amount} onChange={setAmount} disabled={spinning} />
          <div className="grid grid-cols-3 gap-2 text-center">
            {[1.2, 2, 10].map((m) => (
              <div key={m} className="rounded-lg bg-white/[0.04] p-2">
                <p className="font-mono text-sm font-bold text-neon-blue">{m}×</p>
                <p className="text-[10px] uppercase text-slate-500">pays {Math.floor(amount * m).toLocaleString()}</p>
              </div>
            ))}
          </div>
          <Button onClick={spin} loading={spinning} size="lg" className="w-full" disabled={amount < 1}>
            Spin the wheel
          </Button>
        </>
      }
      stage={
        <div className="relative flex h-full min-h-[440px] items-center justify-center p-6">
          <ResultBanner banner={banner} />

          {/* pointer */}
          <div className="absolute left-1/2 top-6 z-20 -translate-x-1/2">
            <div className="h-0 w-0 border-x-[14px] border-t-[22px] border-x-transparent border-t-amber-400 drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]" />
          </div>

          <div className="relative">
            <div
              className="h-72 w-72 rounded-full border-[10px] border-white/10 shadow-[0_0_60px_rgba(139,92,246,0.25)] transition-transform duration-[4600ms] ease-[cubic-bezier(0.12,0.8,0.12,1)] md:h-80 md:w-80"
              style={{ transform: `rotate(${rotation}deg)`, background: CONIC }}
            >
              {WHEEL_SEGMENTS.map((s, i) => (
                <div
                  key={i}
                  className="absolute left-1/2 top-1/2 origin-center"
                  style={{ transform: `rotate(${SPANS[i].mid}deg) translateY(-7.6rem) translateX(-50%)` }}
                >
                  <span
                    className="font-mono text-[11px] font-extrabold"
                    style={{
                      color: s.color === "#1b2040" || s.color === "#232a52" ? "#94a3b8" : "#0b0f22",
                      textShadow: s.color === "#1b2040" ? "none" : "0 1px 2px rgba(255,255,255,0.35)",
                    }}
                  >
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
            {/* hub */}
            <div className="absolute left-1/2 top-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white/15 bg-night-900 shadow-inner-glow">
              <span className="font-display text-sm font-extrabold text-gradient">NOVA</span>
            </div>
          </div>
        </div>
      }
    />
  );
}
