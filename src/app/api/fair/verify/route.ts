import { ok, route, parseBody } from "@/lib/api";
import { z } from "zod";
import {
  coinflipResult, crashPoint, diceRoll, floatAt, hashSeed, minesLayout, pickWeighted, shuffledIndices, towersLayout,
} from "@/lib/fair";
import { TOWER_MODES, WHEEL_SEGMENTS, type TowerMode } from "@/lib/constants";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const schema = z.object({
  serverSeed: z.string().min(16).max(128),
  clientSeed: z.string().min(1).max(64),
  nonce: z.number().int().min(1),
  game: z.enum(["COINFLIP", "DICE", "WHEEL", "MINES", "TOWERS", "CRASH", "JACKPOT", "CASES"]),
  mines: z.number().int().min(1).max(24).optional(),
  towerMode: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
});

/**
 * Public verification endpoint — players paste their revealed server seed +
 * client seed + nonce and get the exact same outcome the game engine produced.
 */
export const POST = route(async (req) => {
  const { ok: allowed, retryAfterSec } = rateLimit(`verify:${getClientIp(req)}`, 30, 60_000);
  if (!allowed) throw Object.assign(new Error(`Rate limited — retry in ${retryAfterSec}s`), { status: 429 });

  const { serverSeed, clientSeed, nonce, game, mines, towerMode } = await parseBody(req, schema);

  const base = {
    serverSeedHash: hashSeed(serverSeed),
    float: floatAt(serverSeed, clientSeed, nonce),
  };

  switch (game) {
    case "COINFLIP":
      return ok({ ...base, result: coinflipResult(serverSeed, clientSeed, nonce) });
    case "DICE":
      return ok({ ...base, roll: diceRoll(serverSeed, clientSeed, nonce) });
    case "WHEEL": {
      const index = pickWeighted(base.float, WHEEL_SEGMENTS.map((s) => s.weight));
      return ok({ ...base, segmentIndex: index, multiplier: WHEEL_SEGMENTS[index].multiplier });
    }
    case "MINES":
      return ok({ ...base, positions: minesLayout(serverSeed, clientSeed, nonce, 25, mines ?? 3) });
    case "TOWERS": {
      const mode = TOWER_MODES[(towerMode ?? "EASY") as TowerMode];
      return ok({ ...base, layout: towersLayout(serverSeed, clientSeed, nonce, mode.columns, mode.skulls, 8) });
    }
    case "CRASH":
      return ok({ ...base, crashPoint: crashPoint(serverSeed, clientSeed, nonce) });
    default:
      return ok(base);
  }
});
