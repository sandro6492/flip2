import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import authConfig from "./auth.config";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validations";

class CredentialsSignin extends Error {
  constructor(message: string, public code: "suspended" | "unavailable" | "invalid") {
    super(message);
    this.name = "CredentialsSignin";
  }
}

/**
 * Full Auth.js (NextAuth v5) configuration.
 * JWT sessions; credentials with bcrypt; OAuth providers are enabled
 * automatically when their AUTH_* env vars are present.
 */
const providers: NextAuthConfig["providers"] = [
  Credentials({
    name: "Email",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const parsed = loginSchema.safeParse(credentials);
      if (!parsed.success) {
        console.warn("[auth] invalid credentials payload", parsed.error.flatten());
        return null;
      }

      try {
        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });

        if (!user) {
          console.info("[auth] login failed: user not found", parsed.data.email.toLowerCase());
          return null;
        }

        if (user.banned) {
          console.warn("[auth] login blocked for banned user", user.id);
          throw new CredentialsSignin("account suspended", "suspended");
        }

        if (!user.password) {
          console.info("[auth] login failed: oauth-only account", user.id);
          return null;
        }

        const valid = await bcrypt.compare(parsed.data.password, user.password);
        if (!valid) {
          console.info("[auth] login failed: invalid password", user.id);
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.username,
          image: user.image,
          role: user.role,
          username: user.username,
        } as any;
      } catch (error) {
        if (error instanceof CredentialsSignin) throw error;
        console.error("[auth] credentials authorize failed", error);
        throw new CredentialsSignin("auth unavailable", "unavailable");
      }
    },
  }),
];

if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) providers.push(GitHub);
if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) providers.push(Google);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers,
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "USER";
        token.username = (user as { username?: string }).username ?? user.name ?? "player";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.id as string) ?? "";
        session.user.role = ((token.role as string) ?? "USER") as "USER" | "MODERATOR" | "ADMIN";
        session.user.username = (token.username as string) ?? session.user.name ?? "player";
      }
      return session;
    },
  },
});
