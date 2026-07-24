import { prisma } from "@/lib/prisma";
import { ok, route, requireUser } from "@/lib/api";

/** Recent bet history for the signed-in user. */
export const GET = route(async (req) => {
  const session = await requireUser();
  const take = Math.min(50, Number(new URL(req.url).searchParams.get("take")) || 20);

  const bets = await prisma.bet.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true, game: true, amount: true, payout: true, multiplier: true, status: true, createdAt: true,
    },
  });

  return ok({ bets });
});
