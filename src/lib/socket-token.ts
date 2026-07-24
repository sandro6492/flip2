/**
 * Short-lived JWTs used to authenticate Socket.io connections.
 * The socket server can't read Auth.js session cookies, so the client
 * exchanges its session for a 5-minute token at /api/socket-token.
 */
import { SignJWT, jwtVerify } from "jose";

const secret = () => new TextEncoder().encode(process.env.AUTH_SECRET ?? "novaflip-dev-secret");

export async function signSocketToken(userId: string): Promise<string> {
  return new SignJWT({ scope: "socket" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(secret());
}

export async function verifySocketToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.scope !== "socket" || !payload.sub) return null;
    return payload.sub;
  } catch {
    return null;
  }
}
