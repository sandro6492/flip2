import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { caseOpenSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";
import { placeInstantBet, BetError } from "@/lib/bets";
import { floatAt, pickWeighted } from "@/lib/fair";

/**
 * Open a case: price is escrowed, a weighted-fair pick wins an inventory item.
 * The reel position is computed client-side around the returned item index.
 */
export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`bet:${session.id}`, 30, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down — too many opens");

  const { caseSlug } = await parseBody(req, caseOpenSchema);

  const kase = await prisma.case.findUnique({
    where: { slug: caseSlug },
    include: { items: { include: { item: true } } },
  });
  if (!kase || !kase.isActive) throw new ApiError(404, "Case not found");
  if (kase.items.length === 0) throw new ApiError(400, "This case is empty");

  try {
    const result = await placeInstantBet({
      userId: session.id,
      username: session.username,
      game: "CASES",
      amount: kase.price,
      compute: (seeds) => {
        const f = floatAt(seeds.serverSeed, seeds.clientSeed, seeds.nonce);
        const index = pickWeighted(f, kase.items.map((i: any) => i.chance));
        const won = kase.items[index].item;
        return {
          // Item value counts for stats, but no coin credit — the item lands in inventory
          payout: won.value,
          multiplier: Math.round((won.value / kase.price) * 100) / 100,
          creditBalance: false,
          outcome: {
            caseSlug,
            item: {
              id: won.id, name: won.name, rarity: won.rarity, value: won.value, emoji: won.emoji, color: won.color,
            },
            winningIndex: index,
          },
        };
      },
    });

    // Insert the item into inventory
    const item = (result.outcome as any).item;
    const inventoryItem = await prisma.inventoryItem.create({
      data: { userId: session.id, itemId: item.id, source: "case" },
      select: { id: true },
    });

    return ok({ ...result, item, inventoryItemId: inventoryItem.id });
  } catch (e) {
    if (e instanceof BetError) throw new ApiError(e.status, e.message);
    throw e;
  }
});
