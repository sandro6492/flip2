/**
 * API route plumbing: auth guards, consistent error handling, zod parsing.
 */
import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json({ ok: true, data }, init);
}

export function fail(status: number, message: string, details?: unknown) {
  return NextResponse.json({ ok: false, error: message, details }, { status });
}

export interface SessionUser {
  id: string;
  email: string;
  username: string;
  role: "USER" | "MODERATOR" | "ADMIN";
}

/** Returns the authenticated session user or throws 401. */
export async function requireUser(): Promise<SessionUser> {
  const session = await auth();
  const user = session?.user;
  if (!user?.id) throw new ApiError(401, "Sign in to continue");
  return {
    id: user.id,
    email: user.email ?? "",
    username: user.username ?? user.name ?? "player",
    role: (user.role as SessionUser["role"]) ?? "USER",
  };
}

export async function maybeUser(): Promise<SessionUser | null> {
  try {
    return await requireUser();
  } catch {
    return null;
  }
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new ApiError(403, "Admin access required");
  return user;
}

/** Throws 403 if the account is banned (checked fresh from the DB). */
export async function assertNotBanned(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { banned: true, banReason: true } });
  if (user?.banned) throw new ApiError(403, `Account suspended${user.banReason ? `: ${user.banReason}` : ""}`);
}

/** Parse JSON body against a zod schema; throws 422 on failure. */
export async function parseBody<T>(req: Request, schema: ZodSchema<T>): Promise<T> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
  try {
    return schema.parse(body);
  } catch (e) {
    if (e instanceof ZodError) {
      throw new ApiError(422, e.issues[0]?.message ?? "Validation failed");
    }
    throw e;
  }
}

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

/** Wrap a handler with uniform error mapping. */
export function route(handler: Handler): Handler {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) return fail(e.status, e.message);
      if (e instanceof ZodError) return fail(422, e.issues[0]?.message ?? "Validation failed");
      console.error(`[api] ${req.method} ${new URL(req.url).pathname}:`, e);
      return fail(500, "Something went wrong. Please try again.");
    }
  };
}
