import { prisma } from "@/lib/prisma";
import { ok, route, requireUser } from "@/lib/api";

/** Inventory grid data + total value. */
export const GET = route(async () => {
  const session = await requireUser();

  const items = await prisma.inventoryItem.findMany({
    where: { userId: session.id },
    include: { item: true },
    orderBy: [{ item: { value: "desc" } }, { createdAt: "desc" }],
    take: 400,
  });

  const totalValue = items.reduce((sum: number, i: any) => sum + i.item.value, 0);
  return ok({ items, totalValue, count: items.length });
});
