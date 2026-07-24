import { prisma } from "@/lib/prisma";
import { ok, route } from "@/lib/api";

/** Full item catalogue (used by the upgrade UI). */
export const GET = route(async () => {
  const items = await prisma.item.findMany({ orderBy: { value: "asc" } });
  return ok({ items });
});
