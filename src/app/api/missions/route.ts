import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { dailyResetKey, weeklyResetKey } from "@/lib/utils";
import { z } from "zod";

export const GET = route(async () => {
  const session = await requireUser();

  const [missions, progress] = await Promise.all([
    prisma.mission.findMany({ where: { active: true }, orderBy: [{ type: "asc" }, { goal: "asc" }] }),
    prisma.userMission.findMany({
      where: {
        userId: session.id,
        resetKey: { in: [dailyResetKey(), weeklyResetKey()] },
      },
    }),
  ]);

  const byMission = new Map<string, any>(progress.map((p: any) => [p.missionId, p]));
  const list = missions.map((m: any) => {
    const row = byMission.get(m.id);
    return {
      id: m.id, key: m.key, name: m.name, description: m.description, type: m.type,
      goal: m.goal, reward: m.reward, xpReward: m.xpReward,
      progress: row?.progress ?? 0,
      completed: row?.completed ?? false,
      claimed: row?.claimed ?? false,
    };
  });

  return ok({ missions: list });
});

const claimSchema = z.object({ missionId: z.string() });

export const POST = route(async (req) => {
  const session = await requireUser();
  const { missionId } = await parseBody(req, claimSchema);

  const result = await prisma.$transaction(async (tx: any) => {
    const mission = await tx.mission.findUnique({ where: { id: missionId } });
    if (!mission || !mission.active) throw new ApiError(404, "Mission not found");

    const resetKey = mission.type === "DAILY" ? dailyResetKey() : weeklyResetKey();
    const row = await tx.userMission.findUnique({
      where: { userId_missionId_resetKey: { userId: session.id, missionId, resetKey } },
    });
    if (!row?.completed) throw new ApiError(400, "Mission not complete yet");
    if (row.claimed) throw new ApiError(400, "Reward already claimed");

    await tx.userMission.update({ where: { id: row.id }, data: { claimed: true } });
    const updated = await tx.user.update({
      where: { id: session.id },
      data: { balance: { increment: mission.reward }, xp: { increment: mission.xpReward } },
    });
    await tx.transaction.create({
      data: {
        userId: session.id, type: "MISSION_REWARD", amount: mission.reward,
        balanceAfter: updated.balance, meta: { mission: mission.name },
      },
    });

    return { reward: mission.reward as number, balance: updated.balance as number };
  });

  return ok(result);
});
