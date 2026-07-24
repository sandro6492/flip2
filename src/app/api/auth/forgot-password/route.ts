import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { ok, route, parseBody } from "@/lib/api";
import { forgotSchema } from "@/lib/validations";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

/**
 * Always returns success to avoid account enumeration. When no mail provider
 * is configured (EMAIL_SERVER_URL missing) the reset URL is returned so local
 * development stays usable — wire up your mailer and delete that branch.
 */
export const POST = route(async (req) => {
  const { ok: allowed, retryAfterSec } = rateLimit(`forgot:${getClientIp(req)}`, 4, 10 * 60_000);
  if (!allowed) throw Object.assign(new Error(`Too many attempts. Try again in ${retryAfterSec}s.`), { status: 429 });

  const { email } = await parseBody(req, forgotSchema);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() }, select: { id: true } });

  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expires: new Date(Date.now() + 30 * 60_000) },
    });

    const base = process.env.AUTH_URL ?? "http://localhost:3000";
    const resetUrl = `${base}/reset-password?token=${token}`;

    if (!process.env.EMAIL_SERVER_URL) {
      // No transactional mailer configured — hand the link back for dev use.
      return ok({ sent: true, resetUrl });
    }
    // TODO: send `resetUrl` through your mail provider here.
  }

  return ok({ sent: true });
});
