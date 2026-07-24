"use client";

/**
 * Crash — shared websocket rounds.
 * Server emits: state snapshots, countdown, ticks (~10/s), end events.
 * If the socket never connects (running plain `next dev`), a clearly-labeled
 * local demo simulation keeps the page alive without touching real balances.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { AnimatePresence, motion } from "framer-motion";
import { Rocket, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GameLayout } from "./game-layout";
import { BetInput } from "./bet-input";
import { useSocket } from "@/components/providers/socket-provider";
import { useSfx } from "@/hooks/use-sfx";
import { useBalance } from "@/stores/balance";
import { fireWinConfetti } from "@/lib/confetti";
import { cn, formatNumber } from "@/lib/utils";

type Phase = "WAITING" | "RUNNING" | "ENDED";

interface CrashPlayer {
  username: string;
  bet: number;
  cashedAt: number | null;
  payout?: number;
  you?: boolean;
}

interface CrashState {
  phase: Phase;
  roundId: string;
  hash: string;
  multiplier: number;
  endsAt: number; // countdown end (WAITING) or startedAt (RUNNING)
  players: CrashPlayer[];
  history: number[];
  demo?: boolean;
}

export function CrashGame() {
  const { socket, connected } = useSocket();
  const { status } = useSession();
  const [amount, setAmount] = useState(100);
  const [auto, setAuto] = useState(2);
  const [game, setGame] = useState<CrashState | null>(null);
  const [countdown, setCountdown] = useState(0);
  const [multiplier, setMultiplier] = useState(1);
  const [bet, setBet] = useState<{ amount: number; cashedAt: number | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const points = useRef<{ t: number; m: number }[]>([]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sfx = useSfx();
  const setBalance = useBalance((s) => s.setBalance);
  const autoTriggered = useRef(false);

  // ── socket wiring ──────────────────────────────────────────
  useEffect(() => {
    if (!socket) return;
    socket.on("crash:state", (s: CrashState) => {
      setGame(s);
      setMultiplier(s.multiplier);
      const me = s.players.find((p) => p.you);
      if (me) setBet({ amount: me.bet, cashedAt: me.cashedAt });
      else if (s.phase === "WAITING") setBet(null);
      if (s.phase === "RUNNING") points.current = [{ t: 0, m: 1 }];
    });
    socket.on("crash:tick", ({ multiplier: m, elapsed }: { multiplier: number; elapsed: number }) => {
      setMultiplier(m);
      points.current.push({ t: elapsed, m });
      if (points.current.length > 1200) points.current.splice(0, 200);
      // client-side auto cashout
      if (bet && !bet.cashedAt && auto > 1 && m >= auto && !autoTriggered.current) {
        autoTriggered.current = true;
        cashout();
      }
    });
    socket.on("crash:end", ({ crashPoint, players }: { crashPoint: number; players: CrashPlayer[] }) => {
      setMultiplier(crashPoint);
      setGame((g) => (g ? { ...g, phase: "ENDED", multiplier: crashPoint, players } : g));
      sfx.crash();
      const me = players.find((p) => p.you);
      if (me?.cashedAt == null && bet) setBet((b) => (b ? { ...b } : b));
    });
    return () => {
      socket.off("crash:state");
      socket.off("crash:tick");
      socket.off("crash:end");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, bet, auto]);

  // ── countdown ticker ──────────────────────────────────────
  useEffect(() => {
    const id = setInterval(() => {
      if (game?.phase === "WAITING") setCountdown(Math.max(0, game.endsAt - Date.now()));
    }, 100);
    return () => clearInterval(id);
  }, [game?.phase, game?.endsAt]);

  // ── demo fallback when socket unavailable ──────────────────
  useEffect(() => {
    if (connected || demoMode) return;
    const timeout = setTimeout(() => setDemoMode(true), 3500);
    return () => clearTimeout(timeout);
  }, [connected, demoMode]);

  useEffect(() => {
    if (!demoMode || connected) return;
    // simple local simulation loop (visual only)
    let alive = true;
    let crashHistory: number[] = [2.14, 1.0, 5.62, 1.38, 3.05];
    const round = () => {
      if (!alive) return;
      const waitingEnds = Date.now() + 5000;
      setGame({
        phase: "WAITING", roundId: "demo", hash: "demo", multiplier: 1, endsAt: waitingEnds,
        players: [
          { username: "nova_ace", bet: 2500, cashedAt: null },
          { username: "lunarwolf", bet: 800, cashedAt: null },
          { username: "pixelking", bet: 150, cashedAt: null },
        ],
        history: crashHistory, demo: true,
      });
      setTimeout(() => {
        if (!alive) return;
        const r = Math.random();
        const point = Math.max(1, Math.floor((0.97 / (1 - r)) * 100) / 100);
        const started = Date.now();
        setGame((g) => (g ? { ...g, phase: "RUNNING", endsAt: started, players: g.players.map((p) => ({ ...p, cashedAt: p.username === "lunarwolf" ? Math.min(point - 0.01, 2.1) : null })) } : g));
        const iv = setInterval(() => {
          const elapsed = Date.now() - started;
          const m = Math.max(1, Math.floor(Math.pow(Math.E, 0.00006 * elapsed * elapsed / 10) * 100) / 100);
          const shown = Math.min(m, point);
          setMultiplier(shown);
          points.current.push({ t: elapsed, m: shown });
          if (shown >= point) {
            clearInterval(iv);
            setGame((g) => (g ? { ...g, phase: "ENDED", multiplier: point } : g));
            crashHistory = [point, ...crashHistory].slice(0, 14);
            setTimeout(round, 3000);
          }
        }, 100);
        points.current = [{ t: 0, m: 1 }];
        setMultiplier(1);
      }, 5000);
    };
    round();
    return () => {
      alive = false;
    };
  }, [demoMode, connected]);

  // ── chart renderer ────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.offsetWidth * dpr;
      const h = canvas.offsetHeight * dpr;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      ctx.clearRect(0, 0, w, h);

      const pts = points.current;
      if (pts.length < 2) {
        raf = requestAnimationFrame(draw);
        return;
      }
      const maxT = Math.max(4000, pts[pts.length - 1].t * 1.08);
      const maxM = Math.max(2, ...pts.map((p) => p.m)) * 1.12;
      const X = (t: number) => (t / maxT) * (w - 20 * dpr) + 10 * dpr;
      const Y = (m: number) => h - ((m - 1) / (maxM - 1)) * (h - 56 * dpr) - 18 * dpr;

      // grid
      ctx.strokeStyle = "rgba(148,163,184,0.08)";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const y = (h / 5) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const crashed = game?.phase === "ENDED";
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, crashed ? "#f87171" : "#38e1ff");
      grad.addColorStop(1, crashed ? "#ef4444" : "#a855f7");

      // area fill
      ctx.beginPath();
      ctx.moveTo(X(0), Y(1));
      pts.forEach((p) => ctx.lineTo(X(p.t), Y(p.m)));
      ctx.lineTo(X(pts[pts.length - 1].t), Y(1));
      ctx.closePath();
      const fill = ctx.createLinearGradient(0, 0, 0, h);
      fill.addColorStop(0, crashed ? "rgba(248,113,113,0.18)" : "rgba(56,225,255,0.16)");
      fill.addColorStop(1, "rgba(56,225,255,0)");
      ctx.fillStyle = fill;
      ctx.fill();

      // line
      ctx.beginPath();
      ctx.moveTo(X(0), Y(1));
      pts.forEach((p) => ctx.lineTo(X(p.t), Y(p.m)));
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3 * dpr;
      ctx.lineJoin = "round";
      ctx.shadowColor = crashed ? "rgba(248,113,113,0.6)" : "rgba(56,225,255,0.6)";
      ctx.shadowBlur = 14 * dpr;
      ctx.stroke();
      ctx.shadowBlur = 0;

      // head dot
      const last = pts[pts.length - 1];
      ctx.beginPath();
      ctx.arc(X(last.t), Y(last.m), 5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [game?.phase]);

  // ── actions ────────────────────────────────────────────────
  const placeBet = useCallback(() => {
    if (!socket || !connected) return;
    if (status !== "authenticated") return;
    setBusy(true);
    sfx.bet();
    autoTriggered.current = false;
    socket.emit("crash:bet", { amount, autoCashout: auto > 1 ? auto : null }, (res: any) => {
      setBusy(false);
      if (res?.ok) {
        setBet({ amount, cashedAt: null });
        if (res.balance != null) setBalance(res.balance);
      }
    });
  }, [socket, connected, status, amount, auto, sfx, setBalance]);

  const cashout = useCallback(() => {
    if (!socket || !connected || !bet || bet.cashedAt) return;
    socket.emit("crash:cashout", {}, (res: any) => {
      if (res?.ok) {
        setBet({ amount: bet.amount, cashedAt: res.multiplier });
        if (res.balance != null) setBalance(res.balance);
        sfx.win();
        if (res.payout >= 1000) fireWinConfetti(res.payout >= 5000);
      }
    });
  }, [socket, connected, bet, sfx, setBalance]);

  const phase = game?.phase ?? "WAITING";
  const canBet = connected && status === "authenticated" && phase === "WAITING" && !bet && !busy;
  const canCashout = connected && bet && !bet.cashedAt && phase === "RUNNING";

  return (
    <GameLayout
      game="CRASH"
      controls={
        <>
          {demoMode && !connected && <Badge tone="gold">Demo lobby — no real coins</Badge>}
          <BetInput amount={amount} onChange={setAmount} disabled={!!bet || !canBet} />
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Auto cashout</label>
              <span className="font-mono text-sm font-bold text-neon-pink">{auto > 1 ? `${auto.toFixed(2)}×` : "off"}</span>
            </div>
            <input
              type="range" min={1} max={10} step={0.1} value={auto}
              onChange={(e) => setAuto(Number(e.target.value))}
              disabled={!!bet?.amount && phase !== "WAITING"} className="mt-2"
            />
          </div>
          {canCashout ? (
            <Button onClick={cashout} size="lg" variant="gold" className="w-full animate-pulse-glow">
              Cash out @ {multiplier.toFixed(2)}× · {formatNumber(Math.floor(bet.amount * multiplier))}
            </Button>
          ) : bet && phase === "WAITING" ? (
            <Button size="lg" className="w-full" disabled>
              Bet locked — launching…
            </Button>
          ) : bet?.cashedAt ? (
            <Button size="lg" className="w-full" disabled variant="secondary">
              Cashed at {bet.cashedAt.toFixed(2)}× · +{formatNumber(Math.floor(bet.amount * bet.cashedAt))}
            </Button>
          ) : (
            <Button onClick={placeBet} loading={busy} size="lg" className="w-full" disabled={!canBet}>
              {status !== "authenticated" ? "Sign in to bet" : phase === "RUNNING" ? "Round in flight" : <><Rocket className="h-4 w-4" /> Join next round</>}
            </Button>
          )}
          {game?.players?.length ? (
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-white/[0.06] p-2">
              <p className="flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Users className="h-3 w-3" /> {game.players.length} players this round
              </p>
              {game.players.map((p, i) => (
                <div key={`${p.username}-${i}`} className="flex items-center justify-between rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-xs">
                  <span className={cn("font-semibold", p.you ? "text-neon-blue" : "text-slate-300")}>{p.username}</span>
                  <span className="font-mono text-slate-400">{formatNumber(p.bet)}</span>
                  <span className={cn("font-mono font-bold", p.cashedAt ? "text-emerald-300" : phase === "ENDED" ? "text-rose-400" : "text-slate-500")}>
                    {p.cashedAt ? `${p.cashedAt.toFixed(2)}×` : phase === "ENDED" ? "bust" : "…"}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
        </>
      }
      stage={
        <div className="relative flex h-full min-h-[440px] flex-col p-4">
          {/* history chips */}
          <div className="no-scrollbar mb-2 flex gap-1.5 overflow-x-auto">
            {(game?.history ?? []).map((h, i) => (
              <span
                key={i}
                className={cn(
                  "shrink-0 rounded-lg border px-2 py-1 font-mono text-[11px] font-bold",
                  h >= 10 ? "border-amber-400/40 text-amber-300" : h >= 2 ? "border-emerald-400/30 text-emerald-300" : "border-white/10 text-slate-500"
                )}
              >
                {h.toFixed(2)}×
              </span>
            ))}
          </div>

          <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/[0.06] bg-night-950/60">
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <AnimatePresence mode="popLayout">
                {phase === "WAITING" ? (
                  <motion.div key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center">
                    <p className="text-xs font-bold uppercase tracking-[0.3em] text-slate-500">Next round</p>
                    <p className="mt-2 font-mono text-6xl font-extrabold text-white">{(countdown / 1000).toFixed(1)}s</p>
                  </motion.div>
                ) : (
                  <motion.div
                    key={phase === "ENDED" ? "crashed" : "running"}
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center"
                  >
                    {phase === "ENDED" && (
                      <motion.p
                        initial={{ opacity: 0, y: -8 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mb-1 font-display text-sm font-extrabold uppercase tracking-[0.3em] text-rose-400"
                      >
                        Crashed
                      </motion.p>
                    )}
                    <p
                      className={cn(
                        "font-mono text-7xl font-extrabold md:text-8xl",
                        phase === "ENDED" ? "text-rose-400 drop-shadow-[0_0_36px_rgba(244,63,94,0.5)]" : "text-white drop-shadow-[0_0_36px_rgba(56,225,255,0.45)]"
                      )}
                    >
                      {multiplier.toFixed(2)}×
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <p className="mt-2 truncate text-center font-mono text-[10px] text-slate-600">
            round hash {game?.hash ?? "—"}
          </p>
        </div>
      }
    />
  );
}
