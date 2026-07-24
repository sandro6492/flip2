import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireAdmin, parseBody } from "@/lib/api";
import { adminRequestActionSchema } from "@/lib/validations";

/** Deposit & withdrawal request queues. */
export const GET = route(async (req) => {
  await requireAdmin();
  const status = new URL(req.url).searchParams.get("status") ?? "PENDING";

  const [withdrawals, deposits] = await Promise.all([
    prisma.withdrawRequest.findMany({
      where: { status: status as never },
      include: { user: { select: { username: true, robloxUsername: true, level: true } } },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
    prisma.depositRequest.findMany({
      where: { status: status as never },
      include: { user: { select: { username: true, robloxUsername: true, level: true } } },
      orderBy: { createdAt: "asc" },
      take: 100,
    }),
  ]);

  return ok({ withdrawals, deposits });
});

/**
 * approve / reject / complete a request.
 *  - Rejecting a withdrawal restores the locked items.
 *  - Approving a deposit credits the coins immediately.
 */
export const PATCH = route(async (req) => {
  const admin = await requireAdmin();
  const input = await parseBody(req, adminRequestActionSchema);

  const result = await prisma.$transaction(async (tx: any) => {
    if (input.kind === "withdraw") {
      const request = await tx.withdrawRequest.findUnique({ where: { id: input.id } });
      if (!request || request.status !== "PENDING") throw new ApiError(400, "Request already processed");

      if (input.action === "reject") {
        // restore locked items
        const items = (request.items as any[]) ?? [];
        for (const it of items) {
          const dbItem = await tx.item.findFirst({ where: { name: it.name, value: it.value } });
          if (dbItem) await tx.inventoryItem.create({ data: { userId: request.userId, itemId: dbItem.id, source: "refund" } });
        }
        await tx.notification.create({
          data: { userId: request.userId, type: "admin", title: "Withdrawal declined", body: "Your items were returned to your inventory." },
        });
      } else {
        await tx.notification.create({
          data: {
            userId: request.userId, type: "admin",
            title: input.action === "approve" ? "Withdrawal approved 🎉" : "Withdrawal completed",
            body: input.action === "approve" ? "Accepted — the trade is being prepared." : "Items sent via Roblox trade. Enjoy!",
          },
        });
      }

      return tx.withdrawRequest.update({
        where: { id: input.id },
        data: {
          status: input.action === "reject" ? "REJECTED" : input.action === "approve" ? "APPROVED" : "COMPLETED",
          processedBy: admin.username,
          processedAt: new Date(),
        },
      });
    }

    // deposit
    const request = await tx.depositRequest.findUnique({ where: { id: input.id } });
    if (!request || request.status !== "PENDING") throw new ApiError(400, "Request already processed");

    if (input.action === "reject") {
      await tx.notification.create({
        data: { userId: request.userId, type: "admin", title: "Deposit declined", body: "Your deposit request was declined by staff." },
      });
    } else {
      const user = await tx.user.update({
        where: { id: request.userId },
        data: { balance: { increment: request.value } },
      });
      await tx.transaction.create({
        data: {
          userId: request.userId, type: "DEPOSIT", amount: request.value,
          balanceAfter: user.balance, meta: { approvedBy: admin.username, description: request.description },
        },
      });
      await tx.notification.create({
        data: { userId: request.userId, type: "admin", title: "Deposit credited ✅", body: `+${request.value.toLocaleString()} coins — thanks for the trade!` },
      });
    }

    return tx.depositRequest.update({
      where: { id: input.id },
      data: {
        status: input.action === "reject" ? "REJECTED" : "COMPLETED",
        processedBy: admin.username,
        processedAt: new Date(),
      },
    });
  });

  await prisma.adminLog.create({
    data: { adminId: admin.id, action: `REQUEST_${input.action.toUpperCase()}`, target: `${input.kind}:${input.id}` },
  }).catch(() => {});

  return ok({ request: result });
});
