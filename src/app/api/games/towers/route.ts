import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { towersSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { startPendingBet, updatePendingBet, BetError } from "@/lib/bets";
import { towersLayout, towerMultiplier } from "@/lib/fair";
import { TOWER_LEVELS, TOWER_MODES, type TowerMode } from "@/lib/constants";

interface TowerOutcome {
  mode: TowerMode;
  columns: number;
  skulls: number;
  layout: number[][]; // SECRET skull columns per level until round ends
  cleared: number[]; // chosen column per cleared level
  level: number; // floors cleared
}

function publicState(o: TowerOutcome, extra?: Record<string, unknown>) {
  return {
    mode: o.mode,
    columns: o.columns,
    skulls: o.skulls,
    level: o.level,
    cleared: o.cleared,
    multiplier: towerMultiplier(o.columns, o.skulls, o.level),
    nextMultiplier: o.level < TOWER_LEVELS ? towerMultiplier(o.columns, o.skulls, o.level + 1) : null,
    ...extra,
  };
}

export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`bet:${session.id}`, 60, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down");

  const input = await parseBody(req, towersSchema);

  try {
    if (input.action === "start") {
      const modeConfig = TOWER_MODES[input.mode];
      const started = await startPendingBet<TowerOutcome>({
        userId: session.id,
        game: "TOWERS",
        amount: input.amount,
        buildOutcome: (seeds) => ({
          mode: input.mode,
          columns: modeConfig.columns,
          skulls: modeConfig.skulls,
          layout: towersLayout(
            seeds.serverSeed,
            seeds.clientSeed,
            seeds.nonce,
            modeConfig.columns,
            modeConfig.skulls,
            TOWER_LEVELS
          ),
          cleared: [],
          level: 0,
        }),
      });
      return ok({ betId: started.betId, balance: started.balance, ...publicState(started.outcome) });
    }

    if (input.action === "pick") {
      const result = await updatePendingBet({
        betId: input.betId,
        userId: session.id,
        username: session.username,
        compute: (raw: TowerOutcome, bet) => {
          const outcome = { ...raw, cleared: [...raw.cleared] };
          if (input.level !== outcome.level) throw new BetError("That's not your current floor");
          if (input.column >= outcome.columns) throw new BetError("Invalid tile");

          const skullHit = outcome.layout[outcome.level].includes(input.column);
          if (skullHit) {
            return {
              outcome: { ...outcome, fellOn: input.level },
              public: publicState(outcome, { fell: true, level: input.level, column: input.column, layout: outcome.layout }),
              done: true,
              payout: 0,
              multiplier: 0,
              won: false,
            };
          }

          outcome.cleared.push(input.column);
          outcome.level += 1;

          if (outcome.level >= TOWER_LEVELS) {
            const multiplier = towerMultiplier(outcome.columns, outcome.skulls, outcome.level);
            return {
              outcome,
              public: publicState(outcome, { fell: false, column: input.column, layout: outcome.layout, summit: true }),
              done: true,
              payout: bet.amount * multiplier,
              multiplier,
              won: true,
            };
          }

          return {
            outcome,
            public: publicState(outcome, { fell: false, column: input.column }),
            done: false,
            multiplier: towerMultiplier(outcome.columns, outcome.skulls, outcome.level),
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
      compute: (raw: TowerOutcome, bet) => {
        if (raw.level === 0) throw new BetError("Clear at least one floor before cashing out");
        const multiplier = towerMultiplier(raw.columns, raw.skulls, raw.level);
        return {
          outcome: raw,
          public: publicState(raw, { layout: raw.layout, cashedOut: true }),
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
