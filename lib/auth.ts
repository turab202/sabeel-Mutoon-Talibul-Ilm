import { SignJWT, jwtVerify, importPKCS8, importSPKI } from 'jose';
import type { JWTPayload } from 'jose';
import bcrypt from 'bcryptjs';

/**
 * Auth helpers: RS256 JWTs (jose) + bcryptjs password hashing.
 * Keys are read from env lazily at call time so that importing this
 * module never requires the env vars to be present (build-safe).
 */

function normalizePem(pem: string): string {
  return pem.replace(/\\n/g, '\n');
}

async function getPrivateKey(): Promise<CryptoKey> {
  const pem = process.env.JWT_PRIVATE_KEY;
  if (!pem) {
    throw new Error('JWT_PRIVATE_KEY is not set. Provide the RS256 private key in PEM format.');
  }
  return importPKCS8(normalizePem(pem), 'RS256');
}

async function getPublicKey(): Promise<CryptoKey> {
  const pem = process.env.JWT_PUBLIC_KEY;
  if (!pem) {
    throw new Error('JWT_PUBLIC_KEY is not set. Provide the RS256 public key in PEM format.');
  }
  return importSPKI(normalizePem(pem), 'RS256');
}

/** Sign a payload as an RS256 JWT with a 15 minute expiry. */
export async function sign(payload: object): Promise<string> {
  const key = await getPrivateKey();
  return new SignJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(key);
}

/** Verify an RS256 JWT. Throws on invalid or expired tokens. */
export async function verify(token: string): Promise<JWTPayload> {
  const key = await getPublicKey();
  const { payload } = await jwtVerify(token, key, { algorithms: ['RS256'] });
  return payload;
}

/** Hash a password with bcrypt, cost factor 12. */
export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

/** Check a plaintext password against a bcrypt hash. */
export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
