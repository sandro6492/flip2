import { ok, route, requireUser } from "@/lib/api";
import { signSocketToken } from "@/lib/socket-token";

/** Mints a 5-minute socket auth token for the signed-in user. */
export const GET = route(async () => {
  const user = await requireUser();
  const token = await signSocketToken(user.id);
  return ok({ token, userId: user.id });
});
