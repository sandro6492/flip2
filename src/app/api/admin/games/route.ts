import { prisma } from "@/lib/prisma";
import { ok, route, requireAdmin, parseBody } from "@/lib/api";
import { adminGameConfigSchema } from "@/lib/validations";
import { GAMES } from "@/lib/constants";

export const GET = route(async () => {
  await requireAdmin();
  const configs = await prisma.gameConfig.findMany();
  // Merge with the static registry so new games always appear
  const merged = GAMES.map((g) => {
    const cfg = configs.find((c: any) => c.game === g.key);
    return { game: g.key, enabled: cfg?.enabled ?? true, minBet: cfg?.minBet ?? 1, maxBet: cfg?.maxBet ?? 100000 };
  });
  return ok({ configs: merged });
});

export const PATCH = route(async (req) => {
  const admin = await requireAdmin();
  const input = await parseBody(req, adminGameConfigSchema);

  const config = await prisma.gameConfig.upsert({
    where: { game: input.game },
    update: { enabled: input.enabled, minBet: input.minBet, maxBet: input.maxBet },
    create: { game: input.game, enabled: input.enabled, minBet: input.minBet, maxBet: input.maxBet },
  });
  await prisma.adminLog.create({
    data: { adminId: admin.id, action: "GAME_CONFIG", target: input.game, meta: input as object },
  }).catch(() => {});

  return ok({ config });
});
