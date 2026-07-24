import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, route, requireAdmin, parseBody, ApiError } from "@/lib/api";
import { adminBanSchema, adminCoinAdjustSchema, adminRoleSchema } from "@/lib/validations";

/** Searchable, paginated user directory. */
export const GET = route(async (req) => {
  await requireAdmin();
  const url = new URL(req.url);
  const query = url.searchParams.get("query")?.trim() ?? "";
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const take = 15;

  const where = query
    ? {
        OR: [
          { username: { contains: query, mode: "insensitive" as const } },
          { email: { contains: query, mode: "insensitive" as const } },
          { robloxUsername: { contains: query, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * take,
      take,
      select: {
        id: true, email: true, username: true, role: true, balance: true, level: true,
        totalWagered: true, banned: true, banReason: true, robloxUsername: true, createdAt: true,
        _count: { select: { bets: true, referrals: true } },
      },
    }),
    prisma.user.count({ where }),
  ]);

  return ok({ users, total, page, pages: Math.max(1, Math.ceil(total / take)) });
});

const actionSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("ban"), data: adminBanSchema }),
  z.object({ op: z.literal("coins"), data: adminCoinAdjustSchema }),
  z.object({ op: z.literal("role"), data: adminRoleSchema }),
]);

async function log(adminId: string, action: string, target: string, meta: unknown) {
  await prisma.adminLog.create({ data: { adminId, action, target, meta: meta as object } }).catch(() => {});
}

/** Admin actions: ban / unban, coin adjustments, role changes. */
export const PATCH = route(async (req) => {
  const admin = await requireAdmin();
  const action = await parseBody(req, actionSchema);

  if (action.data.userId === admin.id && action.op !== "coins") {
    throw new ApiError(400, "You can't perform this action on yourself");
  }

  if (action.op === "ban") {
    await prisma.user.update({
      where: { id: action.data.userId },
      data: {
        banned: action.data.banned,
        banReason: action.data.banned ? action.data.reason ?? "Violation of platform rules" : null,
        bannedAt: action.data.banned ? new Date() : null,
      },
    });
    if (action.data.banned) {
      await prisma.notification.create({
        data: { userId: action.data.userId, type: "admin", title: "Account suspended", body: action.data.reason ?? undefined },
      }).catch(() => {});
    }
    await log(admin.id, action.data.banned ? "USER_BAN" : "USER_UNBAN", action.data.userId, { reason: action.data.reason });
    return ok({ done: true });
  }

  if (action.op === "coins") {
    const result = await prisma.$transaction(async (tx: any) => {
      if (action.data.amount < 0) {
        // guarded deduction — can never push a balance negative
        const dec = await tx.user.updateMany({
          where: { id: action.data.userId, balance: { gte: -action.data.amount } },
          data: { balance: { increment: action.data.amount } },
        });
        if (dec.count !== 1) throw new ApiError(400, "User balance too low for that deduction");
      } else if (action.data.amount > 0) {
        await tx.user.update({
          where: { id: action.data.userId },
          data: { balance: { increment: action.data.amount } },
        });
      }
      const user = await tx.user.findUniqueOrThrow({
        where: { id: action.data.userId },
        select: { balance: true },
      });
      await tx.transaction.create({
        data: {
          userId: action.data.userId, type: "ADMIN_ADJUST", amount: action.data.amount,
          balanceAfter: user.balance, meta: { by: admin.username, reason: action.data.reason },
        },
      });
      await tx.notification.create({
        data: {
          userId: action.data.userId, type: "admin",
          title: `Balance ${action.data.amount >= 0 ? "credited" : "adjusted"}`,
          body: `${action.data.amount >= 0 ? "+" : ""}${action.data.amount.toLocaleString()} coins by staff${action.data.reason ? ` — ${action.data.reason}` : ""}.`,
        },
      });
      return user;
    });
    await log(admin.id, "COIN_ADJUST", action.data.userId, action.data);
    return ok({ balance: result.balance });
  }

  // role
  await prisma.user.update({ where: { id: action.data.userId }, data: { role: action.data.role } });
  await log(admin.id, "ROLE_CHANGE", action.data.userId, action.data);
  return ok({ done: true });
});
