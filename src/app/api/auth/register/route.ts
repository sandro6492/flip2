import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, parseBody, fail } from "@/lib/api";
import { registerSchema } from "@/lib/validations";
import { generateServerSeed, hashSeed, randomClientSeed } from "@/lib/fair";
import { generateCode } from "@/lib/utils";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

export const POST = route(async (req) => {
  const { ok: allowed, retryAfterSec } = rateLimit(`register:${getClientIp(req)}`, 5, 10 * 60_000);
  if (!allowed) throw new ApiError(429, `Too many attempts. Try again in ${retryAfterSec}s.`);

  let input;
  try {
    input = await parseBody(req, registerSchema);
  } catch (error) {
    if (error instanceof ApiError) {
      return fail(error.status, error.message, { fieldErrors: { email: error.message } });
    }
    throw error;
  }

  const email = input.email.toLowerCase().trim();
  const username = input.username.trim();

  try {
    const [emailTaken, usernameTaken] = await Promise.all([
      prisma.user.findUnique({ where: { email }, select: { id: true } }),
      prisma.user.findFirst({ where: { username: { equals: username, mode: "insensitive" } }, select: { id: true } }),
    ]);

    if (emailTaken) {
      return fail(400, "Diese E-Mail-Adresse wird bereits verwendet.", {
        fieldErrors: { email: "Diese E-Mail-Adresse wird bereits verwendet." },
      });
    }

    if (usernameTaken) {
      return fail(400, "Dieser Benutzername ist bereits vergeben.", {
        fieldErrors: { username: "Dieser Benutzername ist bereits vergeben." },
      });
    }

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
        username,
        name: username,
        password: await bcrypt.hash(input.password, 10),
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
          body: `${username} signed up with your code. You'll earn 1% of their wagers forever.`,
          link: "/dashboard/affiliates",
        },
      }).catch(() => {});
    }

    return ok({ id: user.id }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        console.error("[auth] register prisma duplicate", error);
        return fail(400, "Diese E-Mail-Adresse wird bereits verwendet.", {
          fieldErrors: { email: "Diese E-Mail-Adresse wird bereits verwendet." },
        });
      }
    }

    if (error instanceof Prisma.PrismaClientInitializationError || error instanceof Prisma.PrismaClientUnknownRequestError) {
      console.error("[auth] register db unavailable", error);
      return fail(503, "Unsere Server sind vorübergehend nicht erreichbar. Bitte versuche es in wenigen Augenblicken erneut.");
    }

    console.error("[auth] register failed", error);
    return fail(500, "Etwas ist schiefgelaufen. Bitte versuche es erneut.");
  }
});
