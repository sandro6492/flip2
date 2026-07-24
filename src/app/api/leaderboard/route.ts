import { prisma } from "@/lib/prisma";
import { ok, route } from "@/lib/api";
import type { LeaderboardEntry } from "@/types";

const DEMO: LeaderboardEntry[] = [
  { rank: 1, userId: "d1", username: "nova_ace", image: null, level: 87, value: 4_820_000 },
  { rank: 2, userId: "d2", username: "lunarwolf", image: null, level: 74, value: 3_915_000 },
  { rank: 3, userId: "d3", username: "pixelking", image: null, level: 69, value: 3_102_500 },
  { rank: 4, userId: "d4", username: "voidrunner", image: null, level: 61, value: 2_480_000 },
  { rank: 5, userId: "d5", username: "starcrafter", image: null, level: 55, value: 1_975_000 },
  { rank: 6, userId: "d6", username: "nebulax", image: null, level: 52, value: 1_640_000 },
  { rank: 7, userId: "d7", username: "cometchaser", image: null, level: 48, value: 1_355_000 },
  { rank: 8, userId: "d8", username: "echo_rex", image: null, level: 44, value: 990_000 },
];

type BoardType = "wins" | "richest" | "level" | "weekly";

export const GET = route(async (req) => {
  const type = (new URL(req.url).searchParams.get("type") ?? "wins") as BoardType;

  try {
    let entries: LeaderboardEntry[] = [];

    if (type === "richest") {
      const users = await prisma.user.findMany({
        where: { banned: false },
        orderBy: { balance: "desc" },
        take: 20,
        select: { id: true, username: true, image: true, level: true, balance: true },
      });
      entries = users.map((u: any, i: number) => ({
        rank: i + 1, userId: u.id, username: u.username, image: u.image, level: u.level, value: u.balance,
      }));
    } else if (type === "level") {
      const users = await prisma.user.findMany({
        where: { banned: false },
        orderBy: [{ xp: "desc" }],
        take: 20,
        select: { id: true, username: true, image: true, level: true, xp: true, gamesPlayed: true },
      });
      entries = users.map((u: any, i: number) => ({
        rank: i + 1, userId: u.id, username: u.username, image: u.image, level: u.level, value: u.xp,
        extra: `${u.gamesPlayed.toLocaleString()} games`,
      }));
    } else if (type === "weekly") {
      const weekAgo = new Date(Date.now() - 7 * 86_400_000);
      const grouped = await prisma.transaction.groupBy({
        by: ["userId"],
        where: { type: "BET", createdAt: { gte: weekAgo } },
        _sum: { amount: true },
        orderBy: { _sum: { amount: "asc" } }, // amounts are negative
        take: 20,
      });
      const users = await prisma.user.findMany({
        where: { id: { in: grouped.map((g: any) => g.userId) }, banned: false },
        select: { id: true, username: true, image: true, level: true },
      });
      const map = new Map(users.map((u: any) => [u.id, u]));
      entries = grouped
        .map((g: any, i: number) => {
          const u = map.get(g.userId) as any;
          if (!u) return null;
          return {
            rank: i + 1, userId: u.id, username: u.username, image: u.image, level: u.level,
            value: Math.abs(g._sum.amount ?? 0),
          } satisfies LeaderboardEntry;
        })
        .filter(Boolean) as LeaderboardEntry[];
    } else {
      // biggest single wins (past 7 days)
      const weekAgo = new Date(Date.now() - 7 * 86_400_000);
      const bets = await prisma.bet.findMany({
        where: { payout: { gt: 0 }, createdAt: { gte: weekAgo }, user: { banned: false } },
        orderBy: { payout: "desc" },
        take: 20,
        select: {
          payout: true, multiplier: true, game: true,
          user: { select: { id: true, username: true, image: true, level: true } },
        },
      });
      entries = bets.map((b: any, i: number) => ({
        rank: i + 1, userId: b.user.id, username: b.user.username, image: b.user.image, level: b.user.level,
        value: b.payout, extra: `${b.game} · ${Math.round(b.multiplier * 100) / 100}×`,
      }));
    }

    if (entries.length === 0) return ok({ entries: DEMO, demo: true });
    return ok({ entries });
  } catch {
    return ok({ entries: DEMO, demo: true });
  }
});
