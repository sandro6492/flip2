/**
 * Central wager engine.
 *
 * Every game settles through here so that balance changes, bet records,
 * transactions, XP/levels, affiliate commissions, missions, achievements
 * and the live win feed stay perfectly consistent — atomically.
 */
import { prisma } from "./prisma";
import { AFFILIATE_RATE, type GameKey } from "./constants";
import { levelFromXp, xpForWager } from "./xp";
import { bumpMissionProgress, checkAchievements } from "./progression";
import { emitWinFeed } from "./socket-emit";

export class BetError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}

async function getGameConfig(game: GameKey) {
  const config = await prisma.gameConfig.upsert({
    where: { game },
    update: {},
    create: { game },
  });
  if (!config.enabled) throw new BetError("This game is temporarily disabled", 403);
  return config;
}

function assertAmount(amount: number, config: { minBet: number; maxBet: number }) {
  if (!Number.isInteger(amount)) throw new BetError("Bet amount must be a whole number");
  if (amount < config.minBet) throw new BetError(`Minimum bet is ${config.minBet.toLocaleString()} coins`);
  if (amount > config.maxBet) throw new BetError(`Maximum bet is ${config.maxBet.toLocaleString()} coins`);
}

export interface SeedContext {
  serverSeed: string;
  clientSeed: string;
  nonce: number;
}

export interface BetComputation<T = unknown> {
  /** coins immediately credited back to the balance */
  payout: number;
  /** effective multiplier (for stats & fairness page) */
  multiplier: number;
  /** structured outcome stored on the bet row + returned to the client */
  outcome: T;
  /**
   * Set false when the reward is delivered as an inventory item instead of
   * coins (case openings). `payout` still records the item's value for stats.
   */
  creditBalance?: boolean;
}

export interface BetResult<T = unknown> {
  betId: string;
  balance: number;
  payout: number;
  multiplier: number;
  outcome: T;
  nonce: number;
}

/**
 * Place and fully settle a one-shot bet (coinflip, dice, wheel, cases...).
 * `compute` receives the user's fair seeds and must be pure/deterministic.
 */
export async function placeInstantBet<T>(args: {
  userId: string;
  username: string;
  game: GameKey;
  amount: number;
  compute: (seeds: SeedContext) => BetComputation<T>;
}): Promise<BetResult<T>> {
  const { userId, username, game, amount, compute } = args;
  const config = await getGameConfig(game);
  assertAmount(amount, config);

  const result = await prisma.$transaction(async (tx: any) => {
    // Atomic balance guard — impossible to go negative even under races.
    const dec = await tx.user.updateMany({
      where: { id: userId, balance: { gte: amount }, banned: false },
      data: { balance: { decrement: amount } },
    });
    if (dec.count !== 1) throw new BetError("Insufficient balance", 400);

    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const nonce = user.nonce + 1;

    const r = compute({ serverSeed: user.serverSeed, clientSeed: user.clientSeed, nonce });
    const payout = Math.max(0, Math.floor(r.payout));
    const creditBalance = r.creditBalance !== false;
    const credited = creditBalance ? payout : 0;

    const xpGain = xpForWager(amount);
    const newXp = user.xp + xpGain;
    const newLevel = levelFromXp(newXp);
    const stats = {
      totalWagered: user.totalWagered + amount,
      gamesPlayed: user.gamesPlayed + 1,
      gamesWon: user.gamesWon + (payout > 0 ? 1 : 0),
      casesOpened: user.casesOpened + (game === "CASES" ? 1 : 0),
      biggestWin: Math.max(user.biggestWin, payout),
    };

    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        nonce,
        xp: newXp,
        level: newLevel,
        balance: { increment: credited },
        totalWagered: { increment: amount },
        totalWon: { increment: payout },
        gamesPlayed: { increment: 1 },
        gamesWon: payout > 0 ? { increment: 1 } : undefined,
        casesOpened: game === "CASES" ? { increment: 1 } : undefined,
        biggestWin: stats.biggestWin,
      },
    });

    const bet = await tx.bet.create({
      data: {
        userId,
        game,
        amount,
        payout,
        multiplier: r.multiplier,
        outcome: r.outcome as object,
        serverSeedHash: user.serverSeedHash,
        clientSeed: user.clientSeed,
        nonce,
        status: "COMPLETE",
        settledAt: new Date(),
      },
    });

    await tx.transaction.create({
      data: { userId, type: "BET", amount: -amount, balanceAfter: updated.balance - credited, meta: { game, betId: bet.id } },
    });
    if (credited > 0) {
      await tx.transaction.create({
        data: { userId, type: "WIN", amount: credited, balanceAfter: updated.balance, meta: { game, betId: bet.id } },
      });
    }

    // Affiliate commission — 1% of referred users' wagers, win or lose.
    if (user.referredById) {
      const commission = Math.floor(amount * AFFILIATE_RATE);
      if (commission >= 1) {
        const ref = await tx.user.update({
          where: { id: user.referredById },
          data: { balance: { increment: commission }, affiliateEarnings: { increment: commission } },
        });
        await tx.transaction.create({
          data: {
            userId: user.referredById,
            type: "AFFILIATE",
            amount: commission,
            balanceAfter: ref.balance,
            meta: { from: user.username, wager: amount },
          },
        });
      }
    }

    await bumpMissionProgress(tx, userId, { wagered: amount, won: payout > 0, payout, game });
    await checkAchievements(tx, userId, stats);

    return {
      betId: bet.id as string,
      balance: updated.balance as number,
      payout,
      multiplier: r.multiplier,
      outcome: r.outcome,
      nonce,
    };
  });

  // Post-transaction side effects (non-critical, fire & forget)
  if (result.payout >= 500 || result.multiplier >= 5) {
    emitWinFeed({
      id: result.betId,
      username,
      game,
      payout: result.payout,
      multiplier: Math.round(result.multiplier * 100) / 100,
      at: Date.now(),
    });
  }
  return result;
}

/**
 * Start a multi-step game (mines, towers). Funds are escrowed up-front and
 * the outcome state lives on the PENDING bet row until settle/cashout.
 */
export async function startPendingBet<T>(args: {
  userId: string;
  game: GameKey;
  amount: number;
  buildOutcome: (seeds: SeedContext) => T;
}): Promise<{ betId: string; outcome: T; balance: number; nonce: number }> {
  const { userId, game, amount, buildOutcome } = args;
  const config = await getGameConfig(game);
  assertAmount(amount, config);

  return prisma.$transaction(async (tx: any) => {
    const dec = await tx.user.updateMany({
      where: { id: userId, balance: { gte: amount }, banned: false },
      data: { balance: { decrement: amount } },
    });
    if (dec.count !== 1) throw new BetError("Insufficient balance", 400);

    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const nonce = user.nonce + 1;
    const outcome = buildOutcome({ serverSeed: user.serverSeed, clientSeed: user.clientSeed, nonce });

    const xpGain = xpForWager(amount);
    const newXp = user.xp + xpGain;
    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        nonce,
        xp: newXp,
        level: levelFromXp(newXp),
        totalWagered: { increment: amount },
        gamesPlayed: { increment: 1 },
      },
    });

    const bet = await tx.bet.create({
      data: {
        userId,
        game,
        amount,
        outcome: outcome as object,
        serverSeedHash: user.serverSeedHash,
        clientSeed: user.clientSeed,
        nonce,
        status: "PENDING",
      },
    });
    await tx.transaction.create({
      data: { userId, type: "BET", amount: -amount, balanceAfter: updated.balance, meta: { game, betId: bet.id } },
    });

    return { betId: bet.id as string, outcome, balance: updated.balance as number, nonce };
  });
}

export interface SettleComputation {
  /** full replacement outcome JSON (may contain secrets while PENDING) */
  outcome: unknown;
  /** sanitized copy returned to the client — omit hidden mine positions etc. */
  public?: unknown;
  /** true when the round is over (win/lose/cashout) */
  done: boolean;
  payout?: number;
  multiplier?: number;
  won?: boolean;
}

/**
 * Advance or settle a PENDING bet. `compute` receives the parsed outcome and
 * returns the new state. When `done` the payout is credited + stats updated.
 */
export async function updatePendingBet(args: {
  betId: string;
  userId: string;
  username: string;
  compute: (outcome: any, bet: { amount: number; game: GameKey }) => SettleComputation;
}): Promise<{ balance: number; outcome: any; done: boolean; payout: number; multiplier: number }> {
  const { betId, userId, username, compute } = args;

  const result = await prisma.$transaction(async (tx: any) => {
    const bet = await tx.bet.findFirst({ where: { id: betId, userId, status: "PENDING" } });
    if (!bet) throw new BetError("Round not found or already settled", 404);

    const r = compute(bet.outcome, { amount: bet.amount, game: bet.game });
    const payout = Math.max(0, Math.floor(r.payout ?? 0));
    const multiplier = r.multiplier ?? 0;

    if (!r.done) {
      await tx.bet.update({ where: { id: bet.id }, data: { outcome: r.outcome as object, multiplier } });
      const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
      return { balance: user.balance as number, outcome: r.public ?? r.outcome, done: false, payout: 0, multiplier };
    }

    const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        balance: { increment: payout },
        totalWon: { increment: payout },
        gamesWon: payout > 0 ? { increment: 1 } : undefined,
        biggestWin: Math.max(user.biggestWin, payout),
      },
    });

    await tx.bet.update({
      where: { id: bet.id },
      data: { outcome: r.outcome as object, payout, multiplier, status: "COMPLETE", settledAt: new Date() },
    });
    if (payout > 0) {
      await tx.transaction.create({
        data: { userId, type: "WIN", amount: payout, balanceAfter: updated.balance, meta: { game: bet.game, betId: bet.id } },
      });
    }

    await bumpMissionProgress(tx, userId, { wagered: 0, won: payout > 0, payout, game: bet.game });
    await checkAchievements(tx, userId, {
      totalWagered: user.totalWagered,
      gamesPlayed: user.gamesPlayed,
      gamesWon: user.gamesWon + (payout > 0 ? 1 : 0),
      casesOpened: user.casesOpened,
      biggestWin: Math.max(user.biggestWin, payout),
    });

    return { balance: updated.balance as number, outcome: r.public ?? r.outcome, done: true, payout, multiplier };
  });

  if (result.done && (result.payout >= 500 || result.multiplier >= 5)) {
    emitWinFeed({
      id: betId,
      username,
      game: "MINES",
      payout: result.payout,
      multiplier: Math.round(result.multiplier * 100) / 100,
      at: Date.now(),
    });
  }
  return result;
}
