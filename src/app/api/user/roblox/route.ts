import { prisma } from "@/lib/prisma";
import { ok, route, ApiError, requireUser, parseBody } from "@/lib/api";
import { robloxConnectSchema, tradeUrlSchema } from "@/lib/validations";
import { lookupRobloxUser, getRobloxAvatar, getRobloxInventoryPreview } from "@/lib/roblox";
import { rateLimit } from "@/lib/rate-limit";
import { isRobloxUrl } from "@/lib/utils";

/** Connect a Roblox account (resolves username → id, avatar, inventory preview). */
export const POST = route(async (req) => {
  const session = await requireUser();
  const { ok: allowed, retryAfterSec } = rateLimit(`roblox:${session.id}`, 6, 60_000);
  if (!allowed) throw new ApiError(429, `Slow down — try again in ${retryAfterSec}s`);

  const { username } = await parseBody(req, robloxConnectSchema);

  const robloxUser = await lookupRobloxUser(username);
  if (!robloxUser) throw new ApiError(404, "Roblox user not found. Check the username and try again.");

  // Prevent two platform accounts sharing one Roblox identity
  const existing = await prisma.user.findFirst({
    where: { robloxId: String(robloxUser.id), NOT: { id: session.id } },
    select: { id: true },
  });
  if (existing) throw new ApiError(409, "That Roblox account is already linked elsewhere");

  const avatar = await getRobloxAvatar(robloxUser.id);
  const inventoryPreview = await getRobloxInventoryPreview(robloxUser.id);

  await prisma.user.update({
    where: { id: session.id },
    data: {
      robloxId: String(robloxUser.id),
      robloxUsername: robloxUser.name,
      robloxAvatar: avatar,
      robloxLinkedAt: new Date(),
    },
  });
  await prisma.notification.create({
    data: {
      userId: session.id,
      type: "system",
      title: "Roblox account linked ✅",
      body: `Connected as ${robloxUser.name}. Set your trade URL in settings to enable withdrawals.`,
      link: "/dashboard/settings",
    },
  }).catch(() => {});

  return ok({
    roblox: {
      id: robloxUser.id,
      username: robloxUser.name,
      displayName: robloxUser.displayName,
      avatar,
    },
    inventoryPreview,
  });
});

/** Save / update the Roblox trade URL. */
export const PATCH = route(async (req) => {
  const session = await requireUser();
  const { tradeUrl } = await parseBody(req, tradeUrlSchema);

  if (!isRobloxUrl(tradeUrl)) throw new ApiError(400, "Trade URL must be a roblox.com link");

  const user = await prisma.user.findUnique({ where: { id: session.id }, select: { robloxId: true } });
  if (!user?.robloxId) throw new ApiError(400, "Connect your Roblox account first");

  await prisma.user.update({ where: { id: session.id }, data: { tradeUrl } });
  return ok({ tradeUrl });
});

/** Unlink the Roblox account (keeps trade history). */
export const DELETE = route(async () => {
  const session = await requireUser();
  await prisma.user.update({
    where: { id: session.id },
    data: { robloxId: null, robloxUsername: null, robloxAvatar: null, tradeUrl: null, robloxLinkedAt: null },
  });
  return ok({ unlinked: true });
});
