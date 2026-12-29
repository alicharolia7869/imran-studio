/**
 * Imran Studio - JWT signing & verification using jose.
 *
 * Tokens are signed with a secret that MUST come from an environment variable
 * (never hard-coded). Access tokens are short-lived and carried in HttpOnly
 * cookies by the API layer.
 */

import { SignJWT, jwtVerify, importJWK, generateKeyPair } from "jose";

const JWT_SECRET = process.env.AUTH_JWT_SECRET;
const JWT_ALG = "HS256";

let signingKey: CryptoKey | null = null;

/** Lazily resolve the signing/verification key. */
function getKey(): CryptoKey {
  if (signingKey) return signingKey;
  if (!JWT_SECRET) {
    // Fallback only for local development; never commit this secret.
    const devSecret = "imran-studio-dev-secret-do-not-use-in-production";
    signingKey = new TextEncoder().encode(devSecret) as unknown as CryptoKey;
  } else {
    signingKey = new TextEncoder().encode(JWT_SECRET) as unknown as CryptoKey;
  }
  return signingKey;
}

/** Sign an access token payload. */
export async function signAccessToken(payload: {
  sub: string;
  email: string;
  roleId: string;
  sessionId: string;
  ttlMs?: number;
}): Promise<string> {
  const key = getKey();
  const now = Math.floor(Date.now() / 1000);
  const ttl = (payload.ttlMs ?? 60 * 60 * 1000) / 1000;
  return new SignJWT({
    sub: payload.sub,
    email: payload.email,
    roleId: payload.roleId,
    sessionId: payload.sessionId,
  })
    .setProtectedHeader({ alg: JWT_ALG, typ: "JWT" })
    .setIssuedAt(now)
    .setExpirationTime(now + ttl)
    .sign(key as unknown as KeyLike);
}

/** Verify and decode an access token. Returns null if invalid/expired. */
export async function verifyAccessToken(token: string): Promise<{
  sub: string;
  email: string;
  roleId: string;
  sessionId: string;
} | null> {
  try {
    const key = getKey();
    const { payload } = await jwtVerify(token, key as unknown as KeyLike, {
      algorithms: [JWT_ALG],
    });
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      roleId: String(payload.roleId),
      sessionId: String(payload.sessionId),
    };
  } catch {
    return null;
  }
}

export { JWT_ALG };

type KeyLike = { [key: string]: unknown };
