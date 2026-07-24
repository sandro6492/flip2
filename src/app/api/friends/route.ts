import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { friendActionSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";

export const GET = route(async () => {
  const session = await requireUser();

  const [accepted, incoming, outgoing] = await Promise.all([
    prisma.friendRequest.findMany({
      where: { status: "ACCEPTED", OR: [{ senderId: session.id }, { receiverId: session.id }] },
      include: {
        sender: { select: { id: true, username: true, image: true, level: true } },
        receiver: { select: { id: true, username: true, image: true, level: true } },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.friendRequest.findMany({
      where: { status: "PENDING", receiverId: session.id },
      include: { sender: { select: { id: true, username: true, image: true, level: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.friendRequest.findMany({
      where: { status: "PENDING", senderId: session.id },
      include: { receiver: { select: { id: true, username: true, image: true, level: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return ok({
    friends: accepted.map((r: any) => {
      const other = r.senderId === session.id ? r.receiver : r.sender;
      return { id: r.id, userId: other.id, username: other.username, image: other.image, level: other.level, since: r.updatedAt };
    }),
    incoming: incoming.map((r: any) => ({ id: r.id, userId: r.sender.id, username: r.sender.username, image: r.sender.image, level: r.sender.level, since: r.createdAt })),
    outgoing: outgoing.map((r: any) => ({ id: r.id, userId: r.receiver.id, username: r.receiver.username, image: r.receiver.image, level: r.receiver.level, since: r.createdAt })),
  });
});

export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`friends:${session.id}`, 20, 60_000);
  if (!allowed) throw new ApiError(429, "Slow down");

  const input = await parseBody(req, friendActionSchema);

  if (input.action === "send") {
    const target = await prisma.user.findFirst({
      where: { username: { equals: input.username ?? "", mode: "insensitive" } },
      select: { id: true, username: true },
    });
    if (!target) throw new ApiError(404, "User not found");
    if (target.id === session.id) throw new ApiError(400, "You can't add yourself");

    const existing = await prisma.friendRequest.findFirst({
      where: {
        OR: [
          { senderId: session.id, receiverId: target.id },
          { senderId: target.id, receiverId: session.id },
        ],
      },
    });
    if (existing?.status === "ACCEPTED") throw new ApiError(400, "Already friends");
    if (existing?.status === "PENDING") {
      // Auto-accept when the other side had already requested
      if (existing.senderId === target.id) {
        await prisma.friendRequest.update({ where: { id: existing.id }, data: { status: "ACCEPTED" } });
        return ok({ autoAccepted: true });
      }
      throw new ApiError(400, "Request already sent");
    }

    const request = await prisma.friendRequest.create({
      data: { senderId: session.id, receiverId: target.id, status: "PENDING" },
    });
    await prisma.notification.create({
      data: { userId: target.id, type: "friend", title: "New friend request", body: `${session.username} wants to be your friend.`, link: "/dashboard/friends" },
    });
    return ok({ request }, { status: 201 });
  }

  const request = await prisma.friendRequest.findUnique({ where: { id: input.requestId } });
  if (!request) throw new ApiError(404, "Request not found");

  if (input.action === "accept") {
    if (request.receiverId !== session.id) throw new ApiError(403, "Not your request");
    await prisma.friendRequest.update({ where: { id: request.id }, data: { status: "ACCEPTED" } });
    await prisma.notification.create({
      data: { userId: request.senderId, type: "friend", title: "Friend request accepted", body: `${session.username} accepted your request.`, link: "/dashboard/friends" },
    });
    return ok({ status: "ACCEPTED" });
  }
  if (input.action === "decline") {
    if (request.receiverId !== session.id) throw new ApiError(403, "Not your request");
    await prisma.friendRequest.update({ where: { id: request.id }, data: { status: "DECLINED" } });
    return ok({ status: "DECLINED" });
  }
  if (input.action === "cancel") {
    if (request.senderId !== session.id) throw new ApiError(403, "Not your request");
    await prisma.friendRequest.delete({ where: { id: request.id } });
    return ok({ status: "CANCELLED" });
  }

  // remove — either side may end the friendship
  if (request.senderId !== session.id && request.receiverId !== session.id) throw new ApiError(403, "Not your friendship");
  await prisma.friendRequest.delete({ where: { id: request.id } });
  return ok({ status: "REMOVED" });
});
