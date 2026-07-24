import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, parseBody } from "@/lib/api";
import { resetSchema } from "@/lib/validations";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export const POST = route(async (req) => {
  const { ok: allowed, retryAfterSec } = rateLimit(`reset:${getClientIp(req)}`, 6, 10 * 60_000);
  if (!allowed) throw new ApiError(429, `Too many attempts. Try again in ${retryAfterSec}s.`);

  const { token, password } = await parseBody(req, resetSchema);

  const record = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!record || record.usedAt || record.expires < new Date()) {
    throw new ApiError(400, "This reset link is invalid or has expired");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { hashedPassword: await bcrypt.hash(password, 12) },
    }),
    prisma.passwordResetToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);

  return ok({ reset: true });
});
