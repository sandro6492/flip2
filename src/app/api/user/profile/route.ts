import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { usernameSchema } from "@/lib/validations";
import { z } from "zod";

const patchSchema = z.object({
  username: usernameSchema.optional(),
  image: z.string().url().max(300).optional().nullable(),
});

/** Update profile basics (username, avatar URL). */
export const PATCH = route(async (req) => {
  const session = await requireUser();
  const input = await parseBody(req, patchSchema);

  if (input.username) {
    const taken = await prisma.user.findFirst({
      where: { username: { equals: input.username, mode: "insensitive" }, NOT: { id: session.id } },
      select: { id: true },
    });
    if (taken) throw new ApiError(409, "That username is taken");
  }

  const user = await prisma.user.update({
    where: { id: session.id },
    data: {
      username: input.username,
      name: input.username,
      image: input.image === null ? null : input.image,
    },
    select: { username: true, image: true },
  });

  return ok({ user });
});
