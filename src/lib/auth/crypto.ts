/**
 * Imran Studio - Password hashing with bcrypt.
 *
 * Plain-text passwords are never stored or logged. Use hashPassword() when
 * creating/updating a user and comparePassword() when authenticating.
 */

import bcrypt from "bcrypt";

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);

/** Hash a plain-text password. Returns a bcrypt hash string. */
export async function hashPassword(password: string): Promise<string> {
  if (!password || password.length < 6) {
    throw new Error("Password must be at least 6 characters");
  }
  return bcrypt.hash(password, SALT_ROUNDS);
}

/** Compare a plain-text password against a bcrypt hash. */
export async function comparePassword(
  plainPassword: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, hash);
}

/** Validate password strength policy. */
export function validatePassword(password: string): { valid: boolean; message?: string } {
  if (!password || password.length < 6) {
    return { valid: false, message: "Password must be at least 6 characters" };
  }
  if (password.length > 128) {
    return { valid: false, message: "Password is too long" };
  }
  return { valid: true };
}
