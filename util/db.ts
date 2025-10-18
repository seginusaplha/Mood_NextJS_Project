import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

let _prisma: PrismaClient | undefined
try {
  _prisma = globalForPrisma.prisma ?? new PrismaClient({ log: ['query'] })
} catch (e) {
  // Provide a helpful runtime error if the generated client doesn't exist yet
  throw new Error(
    '@prisma/client did not initialize. Run `npx prisma generate` and restart the dev server.'
  )
}

export const prisma = _prisma

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
