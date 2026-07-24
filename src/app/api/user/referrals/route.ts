import { prisma } from "@/lib/prisma";
import { ok, route, requireUser } from "@/lib/api";

/** Referral list + totals for the affiliates page. */
export const GET = route(async () => {
  const session = await requireUser();

  const referrals = await prisma.user.findMany({
    where: { referredById: session.id },
    select: { username: true, level: true, totalWagered: true, createdAt: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return ok({
    referrals: referrals.map((r: any) => ({
      ...r,
      commission: Math.floor(r.totalWagered * 0.01),
    })),
  });
});
