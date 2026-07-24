/**
 * NovaFlip custom server — Next.js + Socket.io in one process.
 *
 *   dev:   npm run dev        (tsx watch server.ts)
 *   prod:  npm run build && npm start
 *
 * Responsibilities:
 *  - presence (online counter)
 *  - global chat (rate-limited, role/level badges)
 *  - crash: shared real-time rounds w/ provably-fair seeds
 *  - jackpot: shared pot w/ ticket draw
 *  - coinflip duels lobby
 *  - bridges API-route events (big wins) to clients via globalThis.__novaIo
 *
 * When the database isn't reachable yet, multiplayer rooms run in a clearly
 * labeled demo wallet so the realtime UX still works.
 */
import { createServer } from "node:http";
import { parse } from "node:url";
import crypto from "node:crypto";
import next from "next";
import { Server, type Socket } from "socket.io";
import { verifySocketToken } from "./src/lib/socket-token";
import { getPrisma } from "./src/lib/prisma";
import { generateServerSeed, hashSeed, crashPoint, coinflipResult, floatAt } from "./src/lib/fair";
import { COINFLIP_PAYOUT } from "./src/lib/constants";

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME ?? "0.0.0.0";
const port = Number(process.env.PORT ?? 3000);

// ─────────────────────────── database helpers ───────────────────────────

let dbReady: boolean | null = null;
let dbCheckedAt = 0;

async function db(): Promise<any | null> {
  if (dbReady !== null && Date.now() - dbCheckedAt < 20_000) return dbReady ? getPrisma() : null;
  dbCheckedAt = Date.now();
  try {
    const prisma = getPrisma();
    await prisma.$queryRaw`SELECT 1`;
    dbReady = true;
    return prisma;
  } catch {
    dbReady = false;
    return null;
  }
}

/** Debit coins atomically; returns new balance or null when unaffordable. */
async function debit(userId: string, amount: number, meta: Record<string, unknown>): Promise<number | null> {
  const prisma = await db();
  if (!prisma) return null;
  try {
    return await prisma.$transaction(async (tx: any) => {
      const dec = await tx.user.updateMany({
        where: { id: userId, balance: { gte: amount }, banned: false },
        data: { balance: { decrement: amount } },
      });
      if (dec.count !== 1) return null;
      const user = await tx.user.update({
        where: { id: userId },
        data: { totalWagered: { increment: amount }, gamesPlayed: { increment: 1 } },
      });
      await tx.transaction.create({
        data: { userId, type: "BET", amount: -amount, balanceAfter: user.balance, meta },
      });
      return user.balance as number;
    });
  } catch {
    return null;
  }
}

/** Credit coins; returns new balance. */
async function credit(userId: string, amount: number, meta: Record<string, unknown>): Promise<number | null> {
  if (amount <= 0) return null;
  const prisma = await db();
  if (!prisma) return null;
  try {
    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        balance: { increment: amount },
        totalWon: { increment: amount },
        gamesWon: { increment: 1 },
        biggestWin: { set: amount }, // recomputed below if smaller
      },
    });
    // keep biggestWin monotonic
    const me = await prisma.user.findUnique({ where: { id: userId }, select: { biggestWin: true } });
    if (me && me.biggestWin < amount) {
      await prisma.user.update({ where: { id: userId }, data: { biggestWin: amount } });
    }
    await prisma.transaction.create({
      data: { userId, type: "WIN", amount, balanceAfter: user.balance, meta },
    });
    return user.balance as number;
  } catch {
    return null;
  }
}

const userCache = new Map<string, { username: string; level: number; role: string; at: number }>();
async function userInfo(userId: string) {
  const hit = userCache.get(userId);
  if (hit && Date.now() - hit.at < 60_000) return hit;
  const prisma = await db();
  if (!prisma) return { username: "player", level: 1, role: "USER" };
  const u = await prisma.user
    .findUnique({ where: { id: userId }, select: { username: true, level: true, role: true } })
    .catch(() => null);
  const info = { username: u?.username ?? "player", level: u?.level ?? 1, role: u?.role ?? "USER", at: Date.now() };
  userCache.set(userId, info);
  return info;
}

// ─────────────────────────── boot ───────────────────────────

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// in-memory ring buffer for chat + duel lobby (declared before handlers use them)
const chatHistory: { id: string; userId: string; username: string; level: number; role: string; content: string; at: number }[] = [];
const duels = new Map<string, { id: string; creatorId: string; creator: string; side: "NOVA" | "ORBIT"; amount: number; createdAt: number }>();

app.prepare().then(() => {
  const server = createServer((req, res) => handle(req, res, parse(req.url ?? "/", true)));
  const io = new Server(server, { path: "/socket.io", transports: ["websocket", "polling"] });

  (globalThis as any).__novaIo = io;

  // demo wallets when DB is offline
  const demoBalance = new Map<string, number>();
  const demoGet = (id: string) => demoBalance.get(id) ?? 10_000;
  const demoSet = (id: string, v: number) => demoBalance.set(id, v);

  const wallet = {
    async debit(socket: Socket, amount: number, meta: Record<string, unknown>) {
      if (socket.data.userId) {
        const bal = await debit(socket.data.userId, amount, meta);
        if (bal === null) return { ok: false as const, error: "Insufficient balance" };
        return { ok: true as const, balance: bal };
      }
      // guest demo wallet
      const id = socket.id;
      const bal = demoGet(id);
      if (bal < amount) return { ok: false as const, error: "Insufficient demo balance" };
      demoSet(id, bal - amount);
      return { ok: true as const, balance: bal - amount, demo: true };
    },
    async credit(socket: Socket, amount: number, meta: Record<string, unknown>) {
      if (socket.data.userId) {
        const bal = await credit(socket.data.userId, amount, meta);
        return { balance: bal ?? 0 };
      }
      const bal = demoGet(socket.id) + amount;
      demoSet(socket.id, bal);
      return { balance: bal, demo: true };
    },
    name(socket: Socket) {
      return socket.data.username ?? `Guest${socket.id.slice(0, 4)}`;
    },
  };

  // ─── presence ──────────────────────────────────────────────
  const broadcastPresence = () => {
    const count = io.engine.clientsCount;
    (globalThis as any).__novaOnline = count;
    io.emit("presence", count);
  };

  io.on("connection", (socket) => {
    broadcastPresence();
    socket.emit("chat:history", chatHistory);
    socket.emit("crash:state", crashSnapshot(socket));
    socket.emit("jackpot:state", jackpotSnapshot());
    socket.emit("coinflip:lobby", [...duels.values()]);

    // ── auth ──
    socket.on("auth", async ({ token }: { token: string }) => {
      const userId = await verifySocketToken(token).catch(() => null);
      if (!userId) return;
      const info = await userInfo(userId);
      socket.data.userId = userId;
      socket.data.username = info.username;
      socket.data.level = info.level;
      socket.data.role = info.role;
      socket.join(`user:${userId}`);
      socket.emit("crash:state", crashSnapshot(socket));
    });
    socket.on("auth:logout", () => {
      delete socket.data.userId;
      delete socket.data.username;
      socket.emit("crash:state", crashSnapshot(socket));
    });

    // ── chat ──
    socket.on("chat:send", async ({ content }: { content: string }, ack?: (r: unknown) => void) => {
      const now = Date.now();
      if (now - (socket.data.lastChat ?? 0) < 1200) return ack?.({ ok: false, error: "Slow down" });
      socket.data.lastChat = now;
      const text = String(content ?? "").trim().slice(0, 280);
      if (!text) return;
      if (!socket.data.userId) return ack?.({ ok: false, error: "Sign in to chat" });

      const msg = {
        id: crypto.randomUUID(),
        userId: socket.data.userId,
        username: socket.data.username ?? "player",
        level: socket.data.level ?? 1,
        role: socket.data.role ?? "USER",
        content: text,
        at: now,
      };
      chatHistory.push(msg);
      if (chatHistory.length > 50) chatHistory.shift();
      io.emit("chat:message", msg);
      ack?.({ ok: true });

      // persist best-effort
      const prisma = await db();
      prisma?.chatMessage
        .create({ data: { userId: socket.data.userId, content: text } })
        .catch(() => {});
    });

    // ── crash ──
    socket.on("crash:bet", async ({ amount, autoCashout }: { amount: number; autoCashout?: number | null }, ack?: (r: unknown) => void) => {
      const bet = Math.floor(Number(amount));
      if (!Number.isFinite(bet) || bet < 1 || bet > 100_000) return ack?.({ ok: false, error: "Invalid amount" });
      if (crashGame.phase !== "WAITING") return ack?.({ ok: false, error: "Round already running" });
      const key = socket.data.userId ?? socket.id;
      if (crashGame.bets.has(key)) return ack?.({ ok: false, error: "Already in this round" });

      const result = await wallet.debit(socket, bet, { game: "CRASH", round: crashGame.id });
      if (!result.ok) return ack?.(result);

      crashGame.bets.set(key, {
        socketId: socket.id,
        username: wallet.name(socket),
        amount: bet,
        autoCashout: typeof autoCashout === "number" && autoCashout > 1 ? autoCashout : null,
        cashedAt: null,
      });
      ack?.({ ok: true, balance: result.balance });
      broadcastCrash();
    });

    socket.on("crash:cashout", async (_: unknown, ack?: (r: unknown) => void) => {
      const key = socket.data.userId ?? socket.id;
      const bet = crashGame.bets.get(key);
      if (!bet || bet.cashedAt || crashGame.phase !== "RUNNING") return ack?.({ ok: false, error: "Nothing to cash out" });

      bet.cashedAt = crashGame.multiplier;
      const payout = Math.floor(bet.amount * bet.cashedAt);
      const { balance } = await wallet.credit(socket, payout, { game: "CRASH", round: crashGame.id, multiplier: bet.cashedAt });
      ack?.({ ok: true, multiplier: bet.cashedAt, payout, balance });
      if (payout >= 500) {
        io.emit("feed:win", { id: crypto.randomUUID(), username: bet.username, game: "CRASH", payout, multiplier: bet.cashedAt, at: Date.now() });
      }
      broadcastCrash();
    });

    // ── jackpot ──
    socket.on("jackpot:join", async ({ amount }: { amount: number }, ack?: (r: unknown) => void) => {
      const bet = Math.floor(Number(amount));
      if (!Number.isFinite(bet) || bet < 10 || bet > 100_000) return ack?.({ ok: false, error: "Min entry is 10" });
      if (jackpot.status !== "COLLECTING") return ack?.({ ok: false, error: "Round is rolling" });

      const result = await wallet.debit(socket, bet, { game: "JACKPOT", round: jackpot.id });
      if (!result.ok) return ack?.(result);

      const key = socket.data.userId ?? socket.id;
      const existing = jackpot.entries.get(key);
      jackpot.entries.set(key, {
        userId: key,
        username: wallet.name(socket),
        amount: (existing?.amount ?? 0) + bet,
      });
      jackpot.pot += bet;
      if (jackpot.entries.size >= 2 && !jackpot.endsAt) jackpot.endsAt = Date.now() + JACKPOT_DURATION_MS;
      ensureJackpotTimer();
      ack?.({ ok: true, balance: result.balance });
      broadcastJackpot();
    });

    // ── coinflip duels ── (lobby state declared at top of file)
    socket.on("coinflip:create", async ({ side, amount }: { side: "NOVA" | "ORBIT"; amount: number }, ack?: (r: unknown) => void) => {
      const bet = Math.floor(Number(amount));
      if (!Number.isFinite(bet) || bet < 10 || bet > 50_000) return ack?.({ ok: false, error: "Invalid amount" });
      if (side !== "NOVA" && side !== "ORBIT") return;
      const key = socket.data.userId ?? socket.id;
      if ([...duels.values()].some((d) => d.creatorId === key)) return ack?.({ ok: false, error: "You already have an open duel" });

      const result = await wallet.debit(socket, bet, { game: "COINFLIP", duel: "create" });
      if (!result.ok) return ack?.(result);

      const duel = {
        id: crypto.randomUUID(),
        creatorId: key,
        creator: wallet.name(socket),
        side,
        amount: bet,
        createdAt: Date.now(),
      };
      duels.set(duel.id, duel);
      io.emit("coinflip:lobby", [...duels.values()]);
      ack?.({ ok: true, duel });
    });

    socket.on("coinflip:join", async ({ duelId }: { duelId: string }, ack?: (r: unknown) => void) => {
      const duel = duels.get(duelId);
      if (!duel) return ack?.({ ok: false, error: "Duel no longer open" });
      const key = socket.data.userId ?? socket.id;
      if (key === duel.creatorId) return ack?.({ ok: false, error: "Can't join your own duel" });

      const result = await wallet.debit(socket, duel.amount, { game: "COINFLIP", duel: duel.id });
      if (!result.ok) return ack?.(result);
      duels.delete(duelId);

      // resolve fairly
      const seed = generateServerSeed();
      const landed = coinflipResult(seed, `duel:${duel.id}`, 1);
      const creatorWon = landed === duel.side;
      const winnerSocketId = creatorWon
        ? [...io.sockets.sockets.values()].find((s) => (s.data.userId ?? s.id) === duel.creatorId)?.id
        : socket.id;
      const winnerSocket = winnerSocketId ? io.sockets.sockets.get(winnerSocketId) : socket;
      const payout = Math.floor(duel.amount * 2 * 0.98);
      let winnerBalance: number | null = null;
      if (winnerSocket) {
        winnerBalance = (await wallet.credit(winnerSocket, payout, { game: "COINFLIP", duel: duel.id })).balance;
      }

      const outcome = {
        duelId,
        landed,
        winner: creatorWon ? duel.creator : wallet.name(socket),
        payout,
      };
      io.emit("coinflip:result", outcome);
      io.emit("coinflip:lobby", [...duels.values()]);
      if (payout >= 1000) {
        io.emit("feed:win", { id: crypto.randomUUID(), username: outcome.winner, game: "COINFLIP", payout, multiplier: COINFLIP_PAYOUT, at: Date.now() });
      }
      ack?.({ ok: true, ...outcome, balance: creatorWon ? undefined : winnerBalance ?? result.balance });
    });

    socket.on("disconnect", () => broadcastPresence());
  });

  // ─────────────────────────── CRASH game loop ───────────────────────────
  const WAIT_MS = 6000;
  const END_MS = 3500;

  const crashGame = {
    id: 0,
    phase: "WAITING" as "WAITING" | "RUNNING" | "ENDED",
    serverSeed: generateServerSeed(),
    multiplier: 1,
    crashAt: 1,
    startedAt: 0,
    endsAt: Date.now() + WAIT_MS,
    bets: new Map<string, { socketId: string; username: string; amount: number; autoCashout: number | null; cashedAt: number | null }>(),
    history: [] as number[],
  };

  function crashSnapshot(forSocket: Socket) {
    const key = forSocket.data.userId ?? forSocket.id;
    return {
      phase: crashGame.phase,
      roundId: String(crashGame.id),
      hash: hashSeed(crashGame.serverSeed),
      multiplier: crashGame.multiplier,
      endsAt: crashGame.phase === "WAITING" ? crashGame.endsAt : crashGame.startedAt,
      players: [...crashGame.bets.values()].map((b) => ({
        username: b.username,
        bet: b.amount,
        cashedAt: b.cashedAt,
        you: false,
        ...( [...crashGame.bets.entries()].find(([, v]) => v === b)?.[0] === key ? { you: true } : {}),
      })),
      history: crashGame.history.slice(-14),
    };
  }

  function broadcastCrash() {
    for (const socket of io.sockets.sockets.values()) {
      socket.emit("crash:state", crashSnapshot(socket));
    }
  }

  async function startCrashRound() {
    crashGame.id += 1;
    crashGame.phase = "RUNNING";
    crashGame.multiplier = 1;
    crashGame.startedAt = Date.now();
    crashGame.crashAt = crashPoint(crashGame.serverSeed, "crash", crashGame.id);
    broadcastCrash();
  }

  async function endCrashRound() {
    crashGame.phase = "ENDED";
    const point = crashGame.crashAt;
    crashGame.history = [point, ...crashGame.history].slice(0, 30);

    io.emit("crash:end", {
      crashPoint: point,
      serverSeed: crashGame.serverSeed, // revealed — verify the hash!
      players: [...crashGame.bets.values()].map((b) => ({ username: b.username, bet: b.amount, cashedAt: b.cashedAt })),
    });

    // persist round for fairness records (best effort)
    const prisma = await db();
    prisma?.crashRound
      .create({ data: { crashPoint: point, serverSeed: crashGame.serverSeed, serverSeedHash: hashSeed(crashGame.serverSeed) } })
      .catch(() => {});

    crashGame.bets.clear();
    crashGame.serverSeed = generateServerSeed();

    setTimeout(() => {
      crashGame.phase = "WAITING";
      crashGame.endsAt = Date.now() + WAIT_MS;
      crashGame.multiplier = 1;
      broadcastCrash();
    }, END_MS);
  }

  // tick loop — 10 Hz
  setInterval(async () => {
    if (crashGame.phase === "WAITING") {
      if (Date.now() >= crashGame.endsAt) await startCrashRound();
      return;
    }
    if (crashGame.phase !== "RUNNING") return;

    const elapsed = Date.now() - crashGame.startedAt;
    crashGame.multiplier = Math.max(1, Math.floor(Math.E ** (elapsed / 12000) * 100) / 100);

    // auto cashouts
    for (const [key, bet] of crashGame.bets) {
      if (!bet.cashedAt && bet.autoCashout && crashGame.multiplier >= bet.autoCashout) {
        bet.cashedAt = bet.autoCashout;
        const sock = io.sockets.sockets.get(bet.socketId);
        if (sock) {
          const payout = Math.floor(bet.amount * bet.cashedAt);
          wallet.credit(sock, payout, { game: "CRASH", round: crashGame.id, multiplier: bet.cashedAt, auto: true }).then(() => {
            sock.emit("crash:state", crashSnapshot(sock));
          });
        }
      }
    }

    if (crashGame.multiplier >= crashGame.crashAt) {
      crashGame.multiplier = crashGame.crashAt;
      await endCrashRound();
      return;
    }

    io.emit("crash:tick", { multiplier: crashGame.multiplier, elapsed });
  }, 100);

  // ─────────────────────────── JACKPOT loop ───────────────────────────
  const JACKPOT_DURATION_MS = 30_000;

  const jackpot = {
    id: 0,
    status: "COLLECTING" as "COLLECTING" | "ROLLING" | "COMPLETE",
    pot: 0,
    endsAt: null as number | null,
    entries: new Map<string, { userId: string; username: string; amount: number }>(),
    lastWinner: null as { username: string; ticket: number } | null,
  };

  (globalThis as any).__novaJackpot = () => jackpot.pot;

  function jackpotSnapshot() {
    return {
      status: jackpot.status,
      pot: jackpot.pot,
      endsAt: jackpot.endsAt,
      entries: [...jackpot.entries.values()],
      seedHash: hashSeed(`jackpot:${jackpot.id}`),
      winner: jackpot.lastWinner,
    };
  }

  function broadcastJackpot() {
    io.emit("jackpot:state", jackpotSnapshot());
  }

  let jackpotTimer: ReturnType<typeof setTimeout> | null = null;
  function ensureJackpotTimer() {
    if (jackpotTimer || !jackpot.endsAt) return;
    jackpotTimer = setTimeout(runJackpotDraw, Math.max(500, jackpot.endsAt - Date.now()));
  }

  async function runJackpotDraw() {
    jackpotTimer = null;
    if (jackpot.entries.size < 2) {
      // not enough players — extend
      jackpot.endsAt = jackpot.entries.size > 0 ? Date.now() + JACKPOT_DURATION_MS : null;
      broadcastJackpot();
      if (jackpot.endsAt) ensureJackpotTimer();
      return;
    }

    jackpot.status = "ROLLING";
    const entries = [...jackpot.entries.values()];
    const total = entries.reduce((a, e) => a + e.amount, 0);
    const roll = floatAt(generateServerSeed(), `jackpot:${jackpot.id}`, 1);
    let acc = 0;
    let winner = entries[entries.length - 1];
    let winnerStart = 0;
    for (const e of entries) {
      const share = e.amount / total;
      if (roll < acc + share) {
        winner = e;
        winnerStart = acc + ((roll - acc) / share) * share;
        break;
      }
      acc += share;
    }
    const ticketPct = winnerStart; // 0..1 position on the ring

    // persist round w/ entries (best effort)
    const prisma = await db();
    if (prisma) {
      try {
        const round = await prisma.jackpotRound.create({
          data: {
            status: "COMPLETE", pot: jackpot.pot, winnerId: winner.userId.length > 20 ? winner.userId : null,
            winningTicket: ticketPct, serverSeed: `jackpot:${jackpot.id}`, serverSeedHash: hashSeed(`jackpot:${jackpot.id}`),
            finishedAt: new Date(),
            entries: { create: entries.map((e) => ({ userId: e.userId.length > 20 ? e.userId : entries[0].userId, amount: e.amount, tickets: e.amount / total })) },
          },
        });
        void round;
      } catch { /* ignore persistence failures (guest entries etc.) */ }
    }

    io.emit("jackpot:rolling", { winner: { username: winner.username, ticket: ticketPct }, durationMs: 5500 });
    broadcastJackpot();

    // payout after the spin animation
    setTimeout(async () => {
      const payout = Math.floor(total * 0.95);
      const winnerSocket = [...io.sockets.sockets.values()].find((s) => (s.data.userId ?? s.id) === winner.userId);
      if (winnerSocket) {
        const { balance } = await wallet.credit(winnerSocket, payout, { game: "JACKPOT", round: jackpot.id });
        winnerSocket.emit("jackpot:paid", { amount: payout, balance });
      }
      io.emit("feed:win", { id: crypto.randomUUID(), username: winner.username, game: "JACKPOT", payout, multiplier: Math.round((total / winner.amount) * 100) / 100, at: Date.now() });

      jackpot.id += 1;
      jackpot.status = "COMPLETE";
      jackpot.lastWinner = { username: winner.username, ticket: ticketPct };
      broadcastJackpot();

      // fresh round
      setTimeout(() => {
        jackpot.status = "COLLECTING";
        jackpot.pot = 0;
        jackpot.endsAt = null;
        jackpot.entries.clear();
        broadcastJackpot();
      }, 4000);
    }, 6000);
  }

  server.listen(port, hostname, () => {
    console.log(`\n  ▲ NovaFlip ready on http://${hostname}:${port}`);
    console.log(`  ▲ Socket.io mounted at /socket.io\n`);
  });
});
