import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { diceSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { placeInstantBet, BetError } from "@/lib/bets";
import { diceRoll } from "@/lib/fair";

const DICE_EDGE = 0.97; // 3% house edge baked into the payout multiplier

export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`bet:${session.id}`, 40, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down — too many bets");

  const { amount, target } = await parseBody(req, diceSchema);
  const multiplier = Math.floor(((100 / target) * DICE_EDGE) * 100) / 100;

  try {
    const result = await placeInstantBet({
      userId: session.id,
      username: session.username,
      game: "DICE",
      amount,
      compute: (seeds) => {
        const roll = diceRoll(seeds.serverSeed, seeds.clientSeed, seeds.nonce);
        const won = roll < target;
        return {
          payout: won ? amount * multiplier : 0,
          multiplier: won ? multiplier : 0,
          outcome: { roll, target, won },
        };
      },
    });
    return ok({ ...result, won: (result.outcome as { won: boolean }).won, possibleMultiplier: multiplier });
  } catch (e) {
    if (e instanceof BetError) throw new ApiError(e.status, e.message);
    throw e;
  }
});
