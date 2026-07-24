import { prisma } from "@/lib/prisma";
import { ok, route, requireUser } from "@/lib/api";
import type { UserProfile } from "@/types";

/** Full profile payload for the signed-in user. */
export const GET = route(async () => {
  const session = await requireUser();

  const [user, referralCount, unread] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.id } }),
    prisma.user.count({ where: { referredById: session.id } }),
    prisma.notification.count({ where: { userId: session.id, read: false } }),
  ]);
  if (!user) return ok({ user: null });

  const profile: UserProfile = {
    id: user.id,
    email: user.email,
    username: user.username,
    image: user.image,
    role: user.role,
    balance: user.balance,
    xp: user.xp,
    level: user.level,
    totalWagered: user.totalWagered,
    totalWon: user.totalWon,
    biggestWin: user.biggestWin,
    gamesPlayed: user.gamesPlayed,
    gamesWon: user.gamesWon,
    casesOpened: user.casesOpened,
    referralCode: user.referralCode,
    affiliateEarnings: user.affiliateEarnings,
    referralCount,
    dailyStreak: user.dailyStreak,
    lastDailyClaim: user.lastDailyClaim?.toISOString() ?? null,
    clientSeed: user.clientSeed,
    serverSeedHash: user.serverSeedHash,
    nonce: user.nonce,
    robloxUsername: user.robloxUsername,
    robloxAvatar: user.robloxAvatar,
    tradeUrl: user.tradeUrl,
    createdAt: user.createdAt.toISOString(),
    unreadNotifications: unread,
  };

  return ok({ user: profile });
});
