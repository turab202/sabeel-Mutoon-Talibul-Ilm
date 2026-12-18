import { SignJWT, jwtVerify, importPKCS8, importSPKI } from 'jose';
import type { JWTPayload } from 'jose';
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import type { UserRole } from '@/types/domain';

export interface JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  batchId?: string;
  teacherBatchIds?: string[];
  iat: number;
  exp: number;
}

function normalizePem(pem: string): string {
  // Handle both literal '\n' (as stored in .env.local) and real newlines (as Vercel may store them)
  // First replace any literal \n with real newlines, then ensure the PEM is properly formatted
  return pem.replace(/\\n/g, '\n');
}

async function getPrivateKey(): Promise<CryptoKey> {
  const pem = process.env.JWT_PRIVATE_KEY;
  if (!pem) throw new Error('JWT_PRIVATE_KEY is not set');
  const normalized = normalizePem(pem);
  try {
    return await importPKCS8(normalized, 'RS256');
  } catch {
    // Vercel may have stored the key with real newlines already — try without normalization
    return await importPKCS8(pem, 'RS256');
  }
}

async function getPublicKey(): Promise<CryptoKey> {
  const pem = process.env.JWT_PUBLIC_KEY;
  if (!pem) throw new Error('JWT_PUBLIC_KEY is not set');
  const normalized = normalizePem(pem);
  try {
    return await importSPKI(normalized, 'RS256');
  } catch {
    return await importSPKI(pem, 'RS256');
  }
}

export async function signAccessToken(payload: {
  sub: string;
  email: string;
  role: UserRole;
  batchId?: string;
  teacherBatchIds?: string[];
}): Promise<string> {
  const key = await getPrivateKey();
  return new SignJWT(payload as JWTPayload)
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(key);
}

export async function verifyAccessToken(token: string): Promise<JwtPayload> {
  const key = await getPublicKey();
  const { payload } = await jwtVerify(token, key, { algorithms: ['RS256'] });
  return payload as unknown as JwtPayload;
}

export function signRefreshToken(): string {
  return randomBytes(32).toString('hex');
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export function generateTempPassword(): string {
  return randomBytes(9).toString('base64url');
}

// Keep backward-compatible exports for any code that uses the old sign/verify names
export const sign = signAccessToken;
export const verify = verifyAccessToken;
