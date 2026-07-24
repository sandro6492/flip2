/**
 * Lazy Prisma singleton.
 *
 * The client is constructed on first *use* — never at module import time —
 * so `next build` can collect page data even before `prisma generate` has
 * been run, and so importing this module is always side-effect free.
 */
import type { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var __novaPrisma: PrismaClient | undefined;
}

let cached: PrismaClient | null = null;

export function getPrisma(): PrismaClient {
  if (cached) return cached;
  if (global.__novaPrisma) return (cached = global.__novaPrisma);

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { PrismaClient } = require("@prisma/client") as {
    PrismaClient: new (opts?: Record<string, unknown>) => PrismaClient;
  };
  cached = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
  if (process.env.NODE_ENV !== "production") global.__novaPrisma = cached;
  return cached;
}

/** True when the Prisma engines + database are actually reachable. */
export async function isDatabaseAvailable(): Promise<boolean> {
  try {
    await (getPrisma() as any).$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}

/**
 * Drop-in proxy so call sites can use `prisma.model.method()` while the real
 * client is still constructed lazily behind the scenes.
 */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_, prop: string | symbol) {
    const client = getPrisma() as unknown as Record<string | symbol, unknown>;
    const value = client[prop];
    return typeof value === "function" ? (value as Function).bind(client) : value;
  },
});
