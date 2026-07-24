"use client";

/**
 * Jackpot — shared pot over websockets.
 * Entries fill the ring with proportional slices; when the timer ends the
 * marker spins to the winning ticket. A local demo lobby runs when the
 * realtime server is unreachable.
 */
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { motion, useAnimationControls } from "framer-motion";
import { Crown, Timer, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GameLayout } from "./game-layout";
import { BetInput } from "./bet-input";
import { useSocket } from "@/components/providers/socket-provider";
import { useSfx } from "@/hooks/use-sfx";
import { useBalance } from "@/stores/balance";
import { coinRain } from "@/lib/confetti";
import { cn, formatNumber, sleep } from "@/lib/utils";
import { toast } from "@/stores/toasts";

interface JackpotEntry {
  userId: string;
  username: string;
  amount: number;
  you?: boolean;
}

interface JackpotState {
  status: "COLLECTING" | "ROLLING" | "COMPLETE";
  pot: number;
  endsAt: number | null;
  entries: JackpotEntry[];
  seedHash: string;
  winner?: { username: string; ticket: number } | null;
  demo?: boolean;
}

const COLORS = ["#38e1ff", "#a855f7", "#ec4899", "#34d399", "#fbbf24", "#60a5fa", "#f97316", "#f87171"];
const colorFor = (name: string) => COLORS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

export function JackpotGame() {
  const { socket, connected } = useSocket();
  const { status } = useSession();
  const [amount, setAmount] = useState(500);
  const [state, setState] = useState<JackpotState | null>(null);
  const [now, setNow] = useState(Date.now());
  const [demo, setDemo] = useState(false);
  const [busy, setBusy] = useState(false);
  const marker = useAnimationControls();
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);
  const demoTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // clock for countdown display
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  // ── realtime ──────────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;
    socket.on("jackpot:state", (s: JackpotState) => setState(s));
    socket.on("jackpot:rolling", async ({ winner, durationMs }: { winner: { username: string; ticket: number }; durationMs: number }) => {
      setState((s) => (s ? { ...s, status: "ROLLING", winner } : s));
      sfx.bigWin();
      await marker.start({
        rotate: [0, 360 * 4 + (winner.ticket ?? 0.5) * 360],
        transition: { duration: durationMs / 1000, ease: [0.15, 0.85, 0.15, 1] },
      });
      if (winner.username) coinRain(1600);
      await sleep(1200);
      marker.set({ rotate: 0 });
    });
    return () => {
      socket.off("jackpot:state");
      socket.off("jackpot:rolling");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket]);

  // ── demo lobby when the socket server is offline ──────────
  useEffect(() => {
    if (connected) return;
    const timeout = setTimeout(() => setDemo(true), 3500);
    return () => clearTimeout(timeout);
  }, [connected]);

  useEffect(() => {
    if (!demo || connected) return;
    const bots = ["nova_ace", "lunarwolf", "pixelking", "voidrunner", "nebulax", "cometchaser"];
    let entries: JackpotEntry[] = bots.slice(0, 3).map((b, i) => ({ userId: `b${i}`, username: b, amount: 400 + i * 350 }));
    let pot = entries.reduce((a, e) => a + e.amount, 0);
    let endsAt = Date.now() + 18_000;
    setState({ status: "COLLECTING", pot, endsAt, entries, seedHash: "demo", demo: true });

    demoTimer.current = setInterval(async () => {
      // bots keep joining
      if (Math.random() < 0.4 && entries.length < 9) {
        const b = bots[entries.length % bots.length];
        entries = [...entries, { userId: `b${entries.length}`, username: b, amount: 150 + Math.floor(Math.random() * 900) }];
        pot = entries.reduce((a, e) => a + e.amount, 0);
      }
      if (Date.now() >= endsAt) {
        // pick a winner weighted by stake
        const total = entries.reduce((a, e) => a + e.amount, 0);
        let roll = Math.random() * total;
        let winner = entries[0];
        let start = 0;
        let winnerStart = 0;
        for (const e of entries) {
          if (roll < e.amount) {
            winner = e;
            winnerStart = start + (roll / e.amount) * (e.amount / total);
            break;
          }
          roll -= e.amount;
          start += e.amount / total;
        }
        setState((s) => (s ? { ...s, status: "ROLLING", winner: { username: winner.username, ticket: winnerStart } } : s));
        sfx.bigWin();
        await marker.start({ rotate: [0, 360 * 4 + winnerStart * 360], transition: { duration: 5, ease: [0.15, 0.85, 0.15, 1] } });
        coinRain(1400);
        await sleep(1500);
        marker.set({ rotate: 0 });
        entries = bots.slice(0, 3).map((b, i) => ({ userId: `b${i}${Date.now()}`, username: b, amount: 400 + i * 350 }));
        pot = entries.reduce((a, e) => a + e.amount, 0);
        endsAt = Date.now() + 18_000;
        setState({ status: "COLLECTING", pot, endsAt, entries, seedHash: "demo", demo: true });
        return;
      }
      setState({ status: "COLLECTING", pot, endsAt, entries, seedHash: "demo", demo: true });
    }, 1200);

    return () => {
      if (demoTimer.current) clearInterval(demoTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, connected]);

  const join = () => {
    if (!socket || !connected) return;
    if (status !== "authenticated") return toast.info("Sign in to join the pot");
    setBusy(true);
    sfx.bet();
    socket.emit("jackpot:join", { amount }, (res: any) => {
      setBusy(false);
      if (res?.ok) {
        if (res.balance != null) setBalance(res.balance);
        toast.success("You're in the pot!", "Winner is drawn when the timer ends.");
      } else {
        toast.error(res?.error ?? "Couldn't join the pot");
      }
    });
  };

  const total = state?.entries.reduce((a, e) => a + e.amount, 0) ?? 0;
  const timeLeft = state?.endsAt ? Math.max(0, state.endsAt - now) : 0;

  // build slice boundaries
  let acc = 0;
  const slices = (state?.entries ?? []).map((e) => {
    const share = total > 0 ? e.amount / total : 0;
    const s = { entry: e, start: acc, end: acc + share, color: colorFor(e.username) };
    acc += share;
    return s;
  });
  const ringBg = slices.length
    ? `conic-gradient(${slices.map((s) => `${s.color} ${s.start * 360}deg ${s.end * 360}deg`).join(", ")})`
    : "conic-gradient(#232a52 0deg 360deg)";

  return (
    <GameLayout
      game="JACKPOT"
      controls={
        <>
          {demo && !connected && <Badge tone="gold">Demo lobby — bots only</Badge>}
          <BetInput amount={amount} onChange={setAmount} disabled={busy} />
          <Button onClick={join} loading={busy} size="lg" variant="gold" className="w-full" disabled={!connected || state?.status !== "COLLECTING"}>
            Put {formatNumber(amount)} in the pot
          </Button>
          <div className="space-y-1.5 rounded-xl border border-white/[0.06] p-3 text-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">How it works</p>
            <p className="leading-relaxed text-slate-400">
              Every coin is one ticket. When the timer ends, a provably-fair ticket is drawn — the holder takes{" "}
              <span className="text-amber-300">95%</span> of the pot (5% house).
            </p>
          </div>
          {state && state.entries.length > 0 && (
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-white/[0.06] p-2">
              {slices.map(({ entry, color }) => (
                <div key={entry.userId} className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
                  <span className={cn("flex-1 font-semibold", entry.you ? "text-neon-blue" : "text-slate-300")}>{entry.username}</span>
                  <span className="font-mono text-slate-400">{formatNumber(entry.amount)}</span>
                  <span className="w-12 text-right font-mono font-bold text-slate-300">
                    {((entry.amount / Math.max(1, total)) * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      }
      stage={
        <div className="relative flex h-full min-h-[440px] flex-col items-center justify-center gap-6 p-6">
          {/* pot ring */}
          <div className="relative">
            <motion.div animate={marker} className="absolute -inset-3 z-10">
              <div className="absolute left-1/2 top-0 h-6 w-1.5 -translate-x-1/2 -translate-y-1 rounded-full bg-amber-300 shadow-[0_0_14px_rgba(251,191,36,0.9)]" />
            </motion.div>
            <div
              className="relative flex h-64 w-64 items-center justify-center rounded-full p-3 md:h-72 md:w-72"
              style={{ background: ringBg }}
            >
              <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-night-950/95 text-center shadow-inner-glow">
                <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-amber-400">Jackpot pot</p>
                <motion.p key={state?.pot} initial={{ scale: 1.1 }} animate={{ scale: 1 }} className="mt-1 font-mono text-4xl font-extrabold text-white md:text-5xl">
                  {formatNumber(state?.pot ?? 0)}
                </motion.p>
                <p className="text-xs text-slate-500">coins</p>
                {state?.status === "ROLLING" ? (
                  <Badge tone="purple" className="mt-3 animate-pulse">Drawing winner…</Badge>
                ) : state?.endsAt ? (
                  <p className="mt-3 flex items-center gap-1.5 text-sm font-bold text-slate-300">
                    <Timer className="h-4 w-4 text-neon-blue" /> {(timeLeft / 1000).toFixed(1)}s
                  </p>
                ) : (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                    <Users className="h-3.5 w-3.5" /> waiting for players
                  </p>
                )}
              </div>
            </div>
          </div>

          {state?.status === "COMPLETE" && state.winner && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-center">
              <p className="flex items-center justify-center gap-2 font-display text-xl font-extrabold text-amber-300">
                <Crown className="h-5 w-5" /> {state.winner.username} takes the pot!
              </p>
            </motion.div>
          )}
          {state?.winner && state.status !== "COMPLETE" && (
            <p className="text-xs text-slate-500">last winner: <span className="font-semibold text-slate-300">{state.winner.username}</span></p>
          )}
        </div>
      }
    />
  );
}
