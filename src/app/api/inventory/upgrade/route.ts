import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { upgradeSchema } from "@/lib/validations";
import { floatAt } from "@/lib/fair";

/**
 * Upgrade: risk one item for a rarer one.
 * Chance = (owned value / target value), capped at 80%, with a 5% drag.
 * Fair-rolled against the user's seed pair.
 */
export const POST = route(async (req) => {
  const session = await requireUser();
  const { inventoryItemId, targetItemId } = await parseBody(req, upgradeSchema);

  const result = await prisma.$transaction(async (tx: any) => {
    const [owned, target, user] = await Promise.all([
      tx.inventoryItem.findFirst({ where: { id: inventoryItemId, userId: session.id }, include: { item: true } }),
      tx.item.findUnique({ where: { id: targetItemId } }),
      tx.user.findUniqueOrThrow({ where: { id: session.id } }),
    ]);
    if (!owned) throw new ApiError(404, "Item not in your inventory");
    if (!target) throw new ApiError(404, "Target item not found");
    if (target.value <= owned.item.value) throw new ApiError(400, "Target must be worth more than your item");

    const chance = Math.min(0.8, (owned.item.value / target.value) * 0.95);
    const nonce = user.nonce + 1;
    const roll = floatAt(user.serverSeed, user.clientSeed, nonce);
    const won = roll < chance;

    await tx.user.update({ where: { id: session.id }, data: { nonce } });
    await tx.inventoryItem.delete({ where: { id: owned.id } });

    if (won) {
      await tx.inventoryItem.create({
        data: { userId: session.id, itemId: target.id, source: "upgrade" },
      });
    }

    const updated = await tx.user.findUniqueOrThrow({ where: { id: session.id }, select: { balance: true } });
    await tx.transaction.create({
      data: {
        userId: session.id,
        type: "ITEM_UPGRADE",
        amount: 0,
        balanceAfter: updated.balance,
        meta: {
          from: { name: owned.item.name, value: owned.item.value },
          to: { name: target.name, value: target.value },
          chance,
          roll,
          won,
        },
      },
    });

    return {
      won,
      chance,
      roll,
      lostItem: { name: owned.item.name, value: owned.item.value, rarity: owned.item.rarity, emoji: owned.item.emoji },
      wonItem: won
        ? { name: target.name, value: target.value, rarity: target.rarity, emoji: target.emoji, color: target.color }
        : null,
      balance: updated.balance as number,
    };
  });

  return ok(result);
});
