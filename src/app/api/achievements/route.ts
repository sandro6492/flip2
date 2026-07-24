import { prisma } from "@/lib/prisma";
import { ok, route, maybeUser } from "@/lib/api";

/** Achievement catalogue + the caller's unlock timestamps (if signed in). */
export const GET = route(async () => {
  const session = await maybeUser();

  const [achievements, unlocked] = await Promise.all([
    prisma.achievement.findMany({ orderBy: { threshold: "asc" } }),
    session
      ? prisma.userAchievement.findMany({ where: { userId: session.id }, select: { achievementId: true, unlockedAt: true } })
      : Promise.resolve([]),
  ]);

  const map = new Map((unlocked as any[]).map((u) => [u.achievementId, u.unlockedAt]));
  return ok({
    achievements: achievements.map((a: any) => ({
      id: a.id, key: a.key, name: a.name, description: a.description, icon: a.icon,
      threshold: a.threshold, unlockedAt: map.get(a.id)?.toISOString() ?? null,
    })),
  });
});
