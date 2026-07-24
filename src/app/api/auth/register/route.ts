import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, parseBody } from "@/lib/api";
import { registerSchema } from "@/lib/validations";
import { generateServerSeed, hashSeed, randomClientSeed } from "@/lib/fair";
import { generateCode } from "@/lib/utils";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export const POST = route(async (req) => {
  // 5 registrations per 10 minutes per IP
  const { ok: allowed, retryAfterSec } = rateLimit(`register:${getClientIp(req)}`, 5, 10 * 60_000);
  if (!allowed) throw new ApiError(429, `Too many attempts. Try again in ${retryAfterSec}s.`);

  const input = await parseBody(req, registerSchema);
  const email = input.email.toLowerCase();

  const [emailTaken, usernameTaken] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { id: true } }),
    prisma.user.findFirst({ where: { username: { equals: input.username, mode: "insensitive" } }, select: { id: true } }),
  ]);
  if (emailTaken) throw new ApiError(409, "An account with this email already exists");
  if (usernameTaken) throw new ApiError(409, "That username is taken");

  // Optional referral attribution
  let referredById: string | undefined;
  if (input.ref) {
    const referrer = await prisma.user.findFirst({
      where: { referralCode: { equals: input.ref, mode: "insensitive" } },
      select: { id: true },
    });
    referredById = referrer?.id;
  }

  const serverSeed = generateServerSeed();
  const user = await prisma.user.create({
    data: {
      email,
      username: input.username,
      name: input.username,
      hashedPassword: await bcrypt.hash(input.password, 12),
      serverSeed,
      serverSeedHash: hashSeed(serverSeed),
      clientSeed: randomClientSeed(),
      referralCode: generateCode(6),
      referredById,
      notifications: {
        create: {
          type: "system",
          title: "Welcome to NovaFlip! 🎉",
          body: "Redeem promo code WELCOME100 from your wallet, claim your first daily reward, and check out the missions page.",
          link: "/dashboard/wallet",
        },
      },
    },
    select: { id: true },
  });

  if (referredById) {
    await prisma.notification.create({
      data: {
        userId: referredById,
        type: "affiliate",
        title: "New referral joined 🚀",
        body: `${input.username} signed up with your code. You'll earn 1% of their wagers forever.`,
        link: "/dashboard/affiliates",
      },
    }).catch(() => {});
  }

  return ok({ id: user.id }, { status: 201 });
});
