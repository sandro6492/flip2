import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireAdmin, parseBody } from "@/lib/api";
import { adminPromoSchema } from "@/lib/validations";

export const GET = route(async () => {
  await requireAdmin();
  const promos = await prisma.promoCode.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return ok({ promos });
});

export const POST = route(async (req) => {
  const admin = await requireAdmin();
  const input = await parseBody(req, adminPromoSchema);

  const exists = await prisma.promoCode.findFirst({
    where: { code: { equals: input.code, mode: "insensitive" } },
    select: { id: true },
  });
  if (exists) throw new ApiError(409, "A code with that name already exists");

  const promo = await prisma.promoCode.create({
    data: {
      code: input.code.toUpperCase(),
      reward: input.reward,
      maxUses: input.maxUses,
      minLevel: input.minLevel,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
    },
  });
  await prisma.adminLog.create({
    data: { adminId: admin.id, action: "PROMO_CREATE", target: promo.code, meta: input as object },
  }).catch(() => {});

  return ok({ promo }, { status: 201 });
});

const toggleSchema = z.object({ id: z.string(), active: z.boolean() });

export const PATCH = route(async (req) => {
  const admin = await requireAdmin();
  const { id, active } = await parseBody(req, toggleSchema);

  const promo = await prisma.promoCode.update({ where: { id }, data: { active } });
  await prisma.adminLog.create({
    data: { adminId: admin.id, action: active ? "PROMO_ENABLE" : "PROMO_DISABLE", target: promo.code },
  }).catch(() => {});

  return ok({ promo });
});
