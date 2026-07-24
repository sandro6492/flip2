import type { NextAuthConfig } from "next-auth";

/**
 * Edge-safe auth config (no Prisma, no bcrypt) — consumed by middleware.
 * The full provider list lives in auth.ts.
 */
export default {
  pages: { signIn: "/login", newUser: "/register" },
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 30 },
  providers: [],
} satisfies NextAuthConfig;
