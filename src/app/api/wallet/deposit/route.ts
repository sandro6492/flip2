import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { depositSchema } from "@/lib/validations";
import { emitToUser } from "@/lib/socket-emit";

/**
 * Create a deposit request — the player describes the Roblox items they're
 * trading in; staff review & credit coins from the admin panel.
 */
export const POST = route(async (req) => {
  const session = await requireUser();
  const input = await parseBody(req, depositSchema);

  const pending = await prisma.depositRequest.count({ where: { userId: session.id, status: "PENDING" } });
  if (pending >= 3) throw new ApiError(400, "You already have 3 pending deposits — wait for review");

  const request = await prisma.depositRequest.create({
    data: { userId: session.id, value: input.value, description: input.description },
  });

  emitToUser(session.id, "notification:new", { title: "Deposit request received" });
  return ok({ request }, { status: 201 });
});
