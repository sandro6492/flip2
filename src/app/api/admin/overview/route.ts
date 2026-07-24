import { prisma } from "@/lib/prisma";
import { ok, route, requireAdmin } from "@/lib/api";

/** KPIs + 14-day wager series + latest money movement for the admin dashboard. */
export const GET = route(async () => {
  await requireAdmin();

  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 13);

  const [users, bannedUsers, wagered, games, pendingWithdrawals, pendingDeposits, promos, recentTx, daily] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { banned: true } }),
      prisma.user.aggregate({ _sum: { totalWagered: true } }),
      prisma.bet.count(),
      prisma.withdrawRequest.count({ where: { status: "PENDING" } }),
      prisma.depositRequest.count({ where: { status: "PENDING" } }),
      prisma.promoCode.count({ where: { active: true } }),
      prisma.transaction.findMany({
        orderBy: { createdAt: "desc" },
        take: 12,
        include: { user: { select: { username: true } } },
      }),
      // bets per day for the chart
      prisma.$queryRaw<{ day: string; count: bigint; volume: bigint }[]>`
        SELECT to_char("createdAt", 'YYYY-MM-DD') as day,
               COUNT(*)::bigint as count,
               COALESCE(SUM("amount"), 0)::bigint as volume
        FROM "Bet"
        WHERE "createdAt" >= ${since}
        GROUP BY day
        ORDER BY day ASC
      `.catch(() => [] as { day: string; count: bigint; volume: bigint }[]),
    ]);

  return ok({
    kpis: {
      users,
      bannedUsers,
      totalWagered: wagered._sum.totalWagered ?? 0,
      gamesPlayed: games,
      pendingWithdrawals,
      pendingDeposits,
      activePromos: promos,
    },
    series: daily.map((d: { day: string; count: bigint; volume: bigint }) => ({ day: d.day, count: Number(d.count), volume: Number(d.volume) })),
    recentTransactions: recentTx.map((t: any) => ({
      id: t.id, type: t.type, amount: t.amount, createdAt: t.createdAt, username: t.user.username,
    })),
  });
});
