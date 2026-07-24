import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { sellItemsSchema } from "@/lib/validations";

/** Sell inventory items back for their coin value. */
export const POST = route(async (req) => {
  const session = await requireUser();
  const { inventoryItemIds } = await parseBody(req, sellItemsSchema);

  const result = await prisma.$transaction(async (tx: any) => {
    const items = await tx.inventoryItem.findMany({
      where: { id: { in: inventoryItemIds }, userId: session.id },
      include: { item: true },
    });
    if (items.length === 0) throw new ApiError(400, "No matching items found in your inventory");

    const total = items.reduce((sum: number, i: any) => sum + i.item.value, 0);
    await tx.inventoryItem.deleteMany({ where: { id: { in: items.map((i: any) => i.id) } } });

    const updated = await tx.user.update({
      where: { id: session.id },
      data: { balance: { increment: total } },
    });
    await tx.transaction.create({
      data: {
        userId: session.id,
        type: "ITEM_SELL",
        amount: total,
        balanceAfter: updated.balance,
        meta: { sold: items.map((i: any) => ({ name: i.item.name, value: i.item.value })) },
      },
    });

    return { credited: total as number, sold: items.length as number, balance: updated.balance as number };
  });

  return ok(result);
});
