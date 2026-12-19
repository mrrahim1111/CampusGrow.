import { sql } from "drizzle-orm";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import { rateLimitBuckets } from "@/server/db/schema";

interface RateBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, RateBucket>();

export function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): void {
  const now = Date.now();
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (current.count >= limit) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many requests. Please wait and try again.",
      429,
    );
  }

  current.count += 1;
}

/**
 * Distributed fixed-window rate limiter backed by PostgreSQL so limits hold across
 * serverless invocations and multi-replica deployments. Falls back to in-memory when DATABASE_URL is absent.
 */
export async function enforceDistributedRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<void> {
  const env = getServerEnv();
  if (!env.DATABASE_URL?.trim()) {
    enforceRateLimit(key, limit, windowMs);
    return;
  }

  const db = getDb();
  const nextResetAt = new Date(Date.now() + windowMs);

  const [row] = await db
    .insert(rateLimitBuckets)
    .values({
      bucketKey: key,
      requestCount: 1,
      resetAt: nextResetAt,
    })
    .onConflictDoUpdate({
      target: rateLimitBuckets.bucketKey,
      set: {
        requestCount: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= NOW() THEN 1 ELSE ${rateLimitBuckets.requestCount} + 1 END`,
        resetAt: sql`CASE WHEN ${rateLimitBuckets.resetAt} <= NOW() THEN EXCLUDED.reset_at ELSE ${rateLimitBuckets.resetAt} END`,
      },
    })
    .returning({ requestCount: rateLimitBuckets.requestCount });

  if (row && row.requestCount > limit) {
    throw new AppError(
      "RATE_LIMITED",
      "Too many requests. Please wait and try again.",
      429,
    );
  }
}

export function resetRateLimitsForTest() {
  buckets.clear();
}
