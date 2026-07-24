import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { promoSchema } from "@/lib/validations";
import { rateLimit } from "@/lib/rate-limit";

/** Redeem a promo code. */
export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed } = rateLimit(`promo:${session.id}`, 8, 60_000);
  if (!allowed) throw new ApiError(429, "Too many attempts — slow down");

  const { code } = await parseBody(req, promoSchema);

  const result = await prisma.$transaction(async (tx: any) => {
    const promo = await tx.promoCode.findFirst({
      where: { code: { equals: code, mode: "insensitive" }, active: true },
    });
    if (!promo) throw new ApiError(404, "Invalid or expired promo code");
    if (promo.expiresAt && promo.expiresAt < new Date()) throw new ApiError(400, "This code has expired");
    if (promo.uses >= promo.maxUses) throw new ApiError(400, "This code is fully redeemed");

    const user = await tx.user.findUniqueOrThrow({ where: { id: session.id } });
    if (user.level < promo.minLevel) {
      throw new ApiError(400, `You need to be level ${promo.minLevel} to redeem this code`);
    }

    try {
      await tx.promoRedemption.create({ data: { userId: session.id, codeId: promo.id } });
    } catch {
      throw new ApiError(400, "You already redeemed this code");
    }

    await tx.promoCode.update({ where: { id: promo.id }, data: { uses: { increment: 1 } } });
    const updated = await tx.user.update({
      where: { id: session.id },
      data: { balance: { increment: promo.reward } },
    });
    await tx.transaction.create({
      data: { userId: session.id, type: "PROMO", amount: promo.reward, balanceAfter: updated.balance, meta: { code: promo.code } },
    });

    return { reward: promo.reward as number, balance: updated.balance as number };
  });

  return ok(result);
});
