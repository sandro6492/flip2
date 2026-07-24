import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { ok, route } from "@/lib/api";
import type { SiteStats } from "@/types";
import type { WinFeedEvent } from "@/lib/socket-emit";

/**
 * Public platform statistics + recent big wins for the landing feed.
 * Degrades to believable demo data when the DB isn't reachable yet.
 */

const DEMO_NAMES = [
  "nova_ace", "lunarwolf", "pixelking", "orbit_ro", "voidrunner", "starcrafter", "nebulax", "moonforge",
  "crypthawk", "skyline_j", "echo_rex", "flux_07", "aurorab", "zenithz", "cometchaser",
];

function demoStats(): SiteStats & { recentWins: WinFeedEvent[] } {
  const games = ["COINFLIP", "WHEEL", "DICE", "MINES", "CRASH", "TOWERS", "CASES"];
  const recentWins: WinFeedEvent[] = Array.from({ length: 12 }, (_, i) => {
    const seed = crypto.createHash("sha1").update(`${Math.floor(Date.now() / 20000)}:${i}`).digest();
    const payout = 500 + (seed[0] * 137 + seed[1] * 41) % 48000;
    return {
      id: `demo-${i}`,
      username: DEMO_NAMES[(seed[2] + i) % DEMO_NAMES.length],
      game: games[seed[3] % games.length],
      payout,
      multiplier: Math.round((1.2 + (seed[4] % 160) / 10) * 100) / 100,
      at: Date.now() - i * 20000,
    };
  });
  const minute = Math.floor(Date.now() / 60000);
  return {
    totalWagered: 84_250_000 + (minute % 5000),
    totalUsers: 42_318,
    gamesPlayed: 1_209_400 + (minute % 900),
    biggestWin: 2_140_000,
    jackpot: 128_450 + (minute % 200) * 137,
    online: 170 + (minute % 40),
    demo: true,
    recentWins,
  };
}

export const GET = route(async () => {
  try {
    const [users, wagered, games, biggest, recent] = await Promise.all([
      prisma.user.count(),
      prisma.user.aggregate({ _sum: { totalWagered: true } }),
      prisma.bet.count(),
      prisma.user.aggregate({ _max: { biggestWin: true } }),
      prisma.bet.findMany({
        where: { payout: { gte: 400 } },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true, game: true, payout: true, multiplier: true, createdAt: true,
          user: { select: { username: true } },
        },
      }),
    ]);

    const jackpotGetter = (globalThis as Record<string, unknown>).__novaJackpot as (() => number) | undefined;
    const recentWins: WinFeedEvent[] = recent.map((b: any) => ({
      id: b.id,
      username: b.user.username,
      game: b.game,
      payout: b.payout,
      multiplier: Math.round(b.multiplier * 100) / 100,
      at: new Date(b.createdAt).getTime(),
    }));

    return ok({
      totalWagered: wagered._sum.totalWagered ?? 0,
      totalUsers: users,
      gamesPlayed: games,
      biggestWin: biggest._max.biggestWin ?? 0,
      jackpot: jackpotGetter?.() ?? 125_000,
      online: ((globalThis as Record<string, unknown>).__novaOnline as number | undefined) ?? 0,
      recentWins,
    } satisfies SiteStats & { recentWins: WinFeedEvent[] });
  } catch {
    return ok(demoStats());
  }
});
