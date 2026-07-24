import { prisma } from "@/lib/prisma";
import { ok, route, requireUser } from "@/lib/api";

export const GET = route(async () => {
  const session = await requireUser();
  const notifications = await prisma.notification.findMany({
    where: { userId: session.id },
    orderBy: { createdAt: "desc" },
    take: 30,
  });
  return ok({ notifications });
});

/** Mark all as read. */
export const PATCH = route(async () => {
  const session = await requireUser();
  await prisma.notification.updateMany({ where: { userId: session.id, read: false }, data: { read: true } });
  return ok({ read: true });
});
