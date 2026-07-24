import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { minesSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { startPendingBet, updatePendingBet, BetError } from "@/lib/bets";
import { minesLayout, minesMultiplier } from "@/lib/fair";
import { MINES_GRID } from "@/lib/constants";

interface MinesOutcome {
  mines: number; // count
  positions: number[]; // SECRET until round ends
  revealed: number[];
  multiplier: number;
}

/** Public view of an in-progress round — never leaks mine positions. */
function publicState(o: MinesOutcome, extra?: Record<string, unknown>) {
  return {
    mines: o.mines,
    revealed: o.revealed,
    multiplier: o.multiplier,
    remainingSafe: MINES_GRID - o.mines - o.revealed.length,
    ...extra,
  };
}

export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`bet:${session.id}`, 60, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down");

  const input = await parseBody(req, minesSchema);

  try {
    if (input.action === "start") {
      const started = await startPendingBet<MinesOutcome>({
        userId: session.id,
        game: "MINES",
        amount: input.amount,
        buildOutcome: (seeds) => ({
          mines: input.mines,
          positions: minesLayout(seeds.serverSeed, seeds.clientSeed, seeds.nonce, MINES_GRID, input.mines),
          revealed: [],
          multiplier: 1,
        }),
      });
      const state = started.outcome;
      return ok({ betId: started.betId, balance: started.balance, ...publicState(state) });
    }

    if (input.action === "reveal") {
      const result = await updatePendingBet({
        betId: input.betId,
        userId: session.id,
        username: session.username,
        compute: (raw: MinesOutcome, bet) => {
          const outcome = { ...raw, revealed: [...raw.revealed] };
          if (outcome.revealed.includes(input.tile)) throw new BetError("Tile already revealed");
          const hitMine = outcome.positions.includes(input.tile);

          if (hitMine) {
            // Round lost — reveal everything for the post-mortem view
            return {
              outcome: { ...outcome, lostOn: input.tile },
              public: publicState(outcome, { hitMine: true, tile: input.tile, positions: outcome.positions }),
              done: true,
              payout: 0,
              multiplier: 0,
              won: false,
            };
          }

          outcome.revealed.push(input.tile);
          outcome.multiplier = minesMultiplier(MINES_GRID, outcome.mines, outcome.revealed.length);

          const cleared = outcome.revealed.length >= MINES_GRID - outcome.mines;
          if (cleared) {
            const payout = bet.amount * outcome.multiplier;
            return {
              outcome,
              public: publicState(outcome, { hitMine: false, tile: input.tile, positions: outcome.positions, cleared: true }),
              done: true,
              payout,
              multiplier: outcome.multiplier,
              won: true,
            };
          }

          return {
            outcome,
            public: publicState(outcome, { hitMine: false, tile: input.tile }),
            done: false,
            multiplier: outcome.multiplier,
          };
        },
      });
      return ok(result);
    }

    // cashout
    const result = await updatePendingBet({
      betId: input.betId,
      userId: session.id,
      username: session.username,
      compute: (raw: MinesOutcome, bet) => {
        if (raw.revealed.length === 0) throw new BetError("Reveal at least one tile before cashing out");
        const multiplier = minesMultiplier(MINES_GRID, raw.mines, raw.revealed.length);
        return {
          outcome: raw,
          public: publicState(raw, { positions: raw.positions, cashedOut: true }),
          done: true,
          payout: bet.amount * multiplier,
          multiplier,
          won: true,
        };
      },
    });
    return ok(result);
  } catch (e) {
    if (e instanceof BetError) throw new ApiError(e.status, e.message);
    throw e;
  }
});
