import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export function isDbConfigured(): boolean {
  return !!process.env.DATABASE_URL;
}

/**
 * Lazily-created singleton PrismaClient. Only call this when
 * isDbConfigured() is true — constructing a client without a
 * DATABASE_URL throws.
 *
 * Reused across hot reloads in dev via globalThis to avoid exhausting
 * database connections (see https://pris.ly/d/help/next-js-best-practices).
 */
export function getPrisma(): PrismaClient {
  if (!isDbConfigured()) {
    throw new Error(
      'DATABASE_URL is not set. Persistence features require a database — see .env.example.'
    );
  }
  if (!global.__prisma) {
    global.__prisma = new PrismaClient();
  }
  return global.__prisma;
}
