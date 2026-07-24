import NextAuth from "next-auth";
import authConfig from "./auth.config";

/**
 * Route protection at the edge:
 *  - /dashboard/** requires a session
 *  - /admin/** requires ADMIN role
 *  - /login & /register redirect signed-in users to the dashboard
 */
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { nextUrl } = req;
  const session = req.auth;
  const isLoggedIn = !!session?.user;
  const path = nextUrl.pathname;

  if (path.startsWith("/admin")) {
    if (!isLoggedIn) return Response.redirect(new URL("/login", nextUrl));
    if (session.user.role !== "ADMIN") return Response.redirect(new URL("/", nextUrl));
  }

  if (path.startsWith("/dashboard") && !isLoggedIn) {
    const url = new URL("/login", nextUrl);
    url.searchParams.set("callbackUrl", path);
    return Response.redirect(url);
  }

  if ((path === "/login" || path === "/register") && isLoggedIn) {
    return Response.redirect(new URL("/dashboard", nextUrl));
  }
});

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/login", "/register"],
};
