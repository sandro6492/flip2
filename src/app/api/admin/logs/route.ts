import { prisma } from "@/lib/prisma";
import { ok, route, requireAdmin } from "@/lib/api";

export const GET = route(async () => {
  await requireAdmin();
  const logs = await prisma.adminLog.findMany({
    include: { admin: { select: { username: true } } },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return ok({ logs });
});
