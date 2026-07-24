import { prisma } from "@/lib/prisma";
import { ok, route, requireUser, parseBody } from "@/lib/api";
import { generateServerSeed, hashSeed } from "@/lib/fair";
import { clientSeedSchema } from "@/lib/validations";

/**
 * Provably-fair seed management.
 * PATCH rotates the server seed: the OLD seed is revealed (so past rounds can
 * be verified), a new one is generated, its hash shown, and the nonce resets.
 * POST updates the client seed only.
 */
export const PATCH = route(async () => {
  const session = await requireUser();

  const result = await prisma.$transaction(async (tx: any) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: session.id } });
    const serverSeed = generateServerSeed();
    const updated = await tx.user.update({
      where: { id: session.id },
      data: { serverSeed, serverSeedHash: hashSeed(serverSeed), nonce: 0 },
      select: { serverSeedHash: true },
    });
    return { revealedServerSeed: user.serverSeed as string, newServerSeedHash: updated.serverSeedHash as string };
  });

  return ok(result);
});

export const POST = route(async (req) => {
  const session = await requireUser();
  const { clientSeed } = await parseBody(req, clientSeedSchema);

  await prisma.user.update({ where: { id: session.id }, data: { clientSeed, nonce: 0 } });
  return ok({ clientSeed });
});
