import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { withdrawSchema } from "@/lib/validations";
import { isRobloxUrl } from "@/lib/utils";

/**
 * Request a withdrawal of inventory items to your Roblox account.
 * Items are locked (removed from inventory) immediately and the request is
 * queued for staff; rejection restores them.
 */
export const POST = route(async (req) => {
  const session = await requireUser();
  const input = await parseBody(req, withdrawSchema);

  if (!isRobloxUrl(input.tradeUrl)) throw new ApiError(400, "Trade URL must be a roblox.com link");

  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: session.id } });
    if (!user.robloxId) throw new ApiError(400, "Connect your Roblox account in settings first");

    const pending = await tx.withdrawRequest.count({ where: { userId: session.id, status: "PENDING" } });
    if (pending >= 2) throw new ApiError(400, "You already have pending withdrawals");

    // Lock the chosen items (must be owned)
    const items = await tx.inventoryItem.findMany({
      where: { id: { in: input.inventoryItemIds }, userId: session.id },
      include: { item: true },
    });
    if (items.length !== input.inventoryItemIds.length) {
      throw new ApiError(400, "Some items are no longer in your inventory");
    }

    const snapshot = items.map((i: any) => ({
      inventoryId: i.id,
      name: i.item.name,
      rarity: i.item.rarity,
      value: i.item.value,
      emoji: i.item.emoji,
    }));
    const value = items.reduce((sum: number, i: any) => sum + i.item.value, 0);

    await tx.inventoryItem.deleteMany({ where: { id: { in: input.inventoryItemIds } } });

    const request = await tx.withdrawRequest.create({
      data: { userId: session.id, value, items: snapshot, tradeUrl: input.tradeUrl },
    });

    // Persist the trade URL for next time
    await tx.user.update({ where: { id: session.id }, data: { tradeUrl: input.tradeUrl } });

    return { request, value: value as number };
  });

  return ok(result, { status: 201 });
});
