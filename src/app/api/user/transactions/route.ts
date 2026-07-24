import { prisma } from "@/lib/prisma";
import { ok, route, requireUser } from "@/lib/api";

/** Wallet history: coin transactions + deposit/withdrawal requests. */
export const GET = route(async () => {
  const session = await requireUser();

  const [transactions, deposits, withdrawals] = await Promise.all([
    prisma.transaction.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: { id: true, type: true, amount: true, balanceAfter: true, meta: true, createdAt: true },
    }),
    prisma.depositRequest.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, value: true, status: true, description: true, createdAt: true },
    }),
    prisma.withdrawRequest.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: 15,
      select: { id: true, value: true, status: true, items: true, createdAt: true },
    }),
  ]);

  return ok({ transactions, deposits, withdrawals });
});
