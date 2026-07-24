import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { DAILY_REWARDS, DAILY_RESET_HOURS } from "@/lib/constants";

/** Claim the daily streak reward. */
export const POST = route(async () => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`daily:${session.id}`, 5, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down");

  const now = new Date();
  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: session.id } });

    let streak = 1;
    if (user.lastDailyClaim) {
      const elapsed = now.getTime() - new Date(user.lastDailyClaim).getTime();
      const hours = elapsed / 3_600_000;
      if (hours < DAILY_RESET_HOURS) {
        const wait = Math.ceil((DAILY_RESET_HOURS - hours) * 60);
        throw new ApiError(400, `Next daily reward in ${Math.floor(wait / 60)}h ${wait % 60}m`);
      }
      // streak resets if they skipped more than a full day
      streak = hours < DAILY_RESET_HOURS + 24 ? user.dailyStreak + 1 : 1;
    }

    const reward = DAILY_REWARDS[Math.min(streak - 1, DAILY_REWARDS.length - 1)];
    const updated = await tx.user.update({
      where: { id: session.id },
      data: {
        balance: { increment: reward },
        lastDailyClaim: now,
        dailyStreak: streak,
        xp: { increment: 15 },
      },
    });
    await tx.transaction.create({
      data: { userId: session.id, type: "DAILY_REWARD", amount: reward, balanceAfter: updated.balance, meta: { streak } },
    });
    return { reward, streak, balance: updated.balance as number };
  });

  return ok(result);
});
