import { PrismaPg } from "@prisma/adapter-pg";
import { env } from "@/config/env.js";
import { PrismaClient } from "../../generated/prisma/client.js";

if (!env.DATABASE_URL) {
  throw new Error("DATABASE_URL is required to initialize Prisma");
}

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
  max: env.DATABASE_POOL_MAX,
  connectionTimeoutMillis: env.DATABASE_CONNECT_TIMEOUT_MS,
  idleTimeoutMillis: env.DATABASE_IDLE_TIMEOUT_MS,
  statement_timeout: env.DATABASE_STATEMENT_TIMEOUT_MS,
});

export const prisma = new PrismaClient({ adapter });

export async function connectDb(): Promise<void> {
  await prisma.$connect();
}

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}

export async function checkDbReadiness(timeoutMs = 2000): Promise<{ ok: boolean; latencyMs: number }> {
  const start = Date.now();
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Database readiness check timed out")), timeoutMs);
      }),
    ]);
    return { ok: true, latencyMs: Date.now() - start };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
