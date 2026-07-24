import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { wheelSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { placeInstantBet, BetError } from "@/lib/bets";
import { floatAt, pickWeighted } from "@/lib/fair";
import { WHEEL_SEGMENTS } from "@/lib/constants";

export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`bet:${session.id}`, 40, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down — too many bets");

  const { amount } = await parseBody(req, wheelSchema);

  try {
    const result = await placeInstantBet({
      userId: session.id,
      username: session.username,
      game: "WHEEL",
      amount,
      compute: (seeds) => {
        const f = floatAt(seeds.serverSeed, seeds.clientSeed, seeds.nonce);
        const index = pickWeighted(f, WHEEL_SEGMENTS.map((s) => s.weight));
        const segment = WHEEL_SEGMENTS[index];
        return {
          payout: amount * segment.multiplier,
          multiplier: segment.multiplier,
          outcome: { segmentIndex: index, label: segment.label, multiplier: segment.multiplier },
        };
      },
    });
    return ok({ ...result, won: result.payout > 0 });
  } catch (e) {
    if (e instanceof BetError) throw new ApiError(e.status, e.message);
    throw e;
  }
});
