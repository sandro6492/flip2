import { prisma } from "@/lib/prisma";
import { ok, route } from "@/lib/api";

/** Public case catalogue with contents + odds. */
export const GET = route(async () => {
  const cases = await prisma.case.findMany({
    where: { isActive: true },
    include: { items: { include: { item: true }, orderBy: { chance: "desc" } } },
    orderBy: { price: "asc" },
  });
  return ok({ cases });
});
