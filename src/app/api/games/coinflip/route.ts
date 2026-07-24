import { ok, route, requireUser, parseBody } from "@/lib/api";
import { coinflipSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { placeInstantBet, BetError } from "@/lib/bets";
import { coinflipResult } from "@/lib/fair";
import { COINFLIP_PAYOUT } from "@/lib/constants";
import { ApiError } from "@/lib/api";

export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`bet:${session.id}`, 40, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down — too many bets");

  const { amount, side } = await parseBody(req, coinflipSchema);

  try {
    const result = await placeInstantBet({
      userId: session.id,
      username: session.username,
      game: "COINFLIP",
      amount,
      compute: (seeds) => {
        const landed = coinflipResult(seeds.serverSeed, seeds.clientSeed, seeds.nonce);
        const won = landed === side;
        return {
          payout: won ? amount * COINFLIP_PAYOUT : 0,
          multiplier: won ? COINFLIP_PAYOUT : 0,
          outcome: { picked: side, landed, won },
        };
      },
    });
    return ok({ ...result, won: (result.outcome as { won: boolean }).won });
  } catch (e) {
    if (e instanceof BetError) throw new ApiError(e.status, e.message);
    throw e;
  }
});
