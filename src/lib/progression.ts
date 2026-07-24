/**
 * Missions & achievements progression.
 * All functions take a transaction client so they participate in the
 * atomic bet-settlement transaction.
 */
import { dailyResetKey, weeklyResetKey } from "./utils";

type Tx = any; // Prisma transaction client (typed as any: engines generate locally on deploy)

type Metric = "WAGER_COINS" | "PLAY_GAMES" | "WIN_GAMES" | "OPEN_CASES" | "BIGGEST_WIN";

export interface WagerMetrics {
  wagered: number;
  won: boolean;
  payout: number;
  game: string;
}

/** Advance all active missions affected by a completed game round. */
export async function bumpMissionProgress(tx: Tx, userId: string, m: WagerMetrics) {
  const increments: Partial<Record<Metric, number>> = {
    WAGER_COINS: m.wagered,
    PLAY_GAMES: 1,
    WIN_GAMES: m.won && m.payout > 0 ? 1 : 0,
    OPEN_CASES: m.game === "CASES" ? 1 : 0,
  };

  for (const [metric, delta] of Object.entries(increments) as [Metric, number][]) {
    if (!delta) continue;
    const missions = await tx.mission.findMany({ where: { metric, active: true } });
    for (const mission of missions) {
      const resetKey = mission.type === "DAILY" ? dailyResetKey() : weeklyResetKey();
      const row = await tx.userMission.upsert({
        where: { userId_missionId_resetKey: { userId, missionId: mission.id, resetKey } },
        update: { progress: { increment: delta } },
        create: { userId, missionId: mission.id, resetKey, progress: delta },
      });
      if (!row.completed && row.progress >= mission.goal) {
        await tx.userMission.update({ where: { id: row.id }, data: { completed: true } });
        await tx.notification.create({
          data: {
            userId,
            type: "mission",
            title: `Mission complete: ${mission.name}`,
            body: `Claim your ${mission.reward.toLocaleString()} coin reward from the missions page.`,
            link: "/dashboard/missions",
          },
        });
      }
    }
  }

  // BIGGEST_WIN missions track the maximum rather than a running sum
  if (m.won && m.payout > 0) {
    const missions = await tx.mission.findMany({ where: { metric: "BIGGEST_WIN", active: true } });
    for (const mission of missions) {
      const resetKey = mission.type === "DAILY" ? dailyResetKey() : weeklyResetKey();
      const row = await tx.userMission.upsert({
        where: { userId_missionId_resetKey: { userId, missionId: mission.id, resetKey } },
        update: {},
        create: { userId, missionId: mission.id, resetKey, progress: m.payout },
      });
      if (m.payout > row.progress) {
        await tx.userMission.update({ where: { id: row.id }, data: { progress: m.payout } });
      }
      if (!row.completed && Math.max(row.progress, m.payout) >= mission.goal) {
        await tx.userMission.update({ where: { id: row.id }, data: { completed: true, progress: Math.max(row.progress, m.payout) } });
      }
    }
  }
}

export interface UserStatsSnapshot {
  totalWagered: number;
  gamesPlayed: number;
  gamesWon: number;
  casesOpened: number;
  biggestWin: number;
}

const METRIC_MAP: Record<string, keyof UserStatsSnapshot> = {
  WAGER_COINS: "totalWagered",
  PLAY_GAMES: "gamesPlayed",
  WIN_GAMES: "gamesWon",
  OPEN_CASES: "casesOpened",
  BIGGEST_WIN: "biggestWin",
};

/** Unlock any achievements whose threshold the user has crossed. */
export async function checkAchievements(tx: Tx, userId: string, stats: UserStatsSnapshot) {
  const achievements = await tx.achievement.findMany();
  const unlocked = await tx.userAchievement.findMany({
    where: { userId },
    select: { achievementId: true },
  });
  const has = new Set(unlocked.map((u: any) => u.achievementId));

  for (const a of achievements) {
    if (has.has(a.id)) continue;
    const value = stats[METRIC_MAP[a.metric] ?? "totalWagered"] ?? 0;
    if (value >= a.threshold) {
      await tx.userAchievement.create({ data: { userId, achievementId: a.id } });
      if (a.coinReward > 0) {
        await tx.user.update({ where: { id: userId }, data: { balance: { increment: a.coinReward } } });
        await tx.transaction.create({
          data: { userId, type: "MISSION_REWARD", amount: a.coinReward, balanceAfter: -1, meta: { reason: `achievement:${a.key}` } },
        });
      }
      if (a.xpReward > 0) {
        await tx.user.update({ where: { id: userId }, data: { xp: { increment: a.xpReward } } });
      }
      await tx.notification.create({
        data: { userId, type: "achievement", title: `Achievement unlocked: ${a.name}`, body: a.description, link: "/dashboard" },
      });
    }
  }
}
