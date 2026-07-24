import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { changePasswordSchema } from "@/lib/validations";

/** Change password (requires current password). */
export const POST = route(async (req) => {
  const session = await requireUser();
  const { currentPassword, newPassword } = await parseBody(req, changePasswordSchema);

  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user?.hashedPassword) throw new ApiError(400, "This account uses social sign-in");

  const valid = await bcrypt.compare(currentPassword, user.hashedPassword);
  if (!valid) throw new ApiError(400, "Current password is incorrect");

  await prisma.user.update({
    where: { id: session.id },
    data: { hashedPassword: await bcrypt.hash(newPassword, 12) },
  });
  await prisma.notification.create({
    data: { userId: session.id, type: "system", title: "Password changed", body: "If this wasn't you, contact support immediately." },
  });

  return ok({ changed: true });
});
