import { and, desc, eq, gte, sql } from "drizzle-orm";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import { creditAccounts, creditTransactions } from "@/server/db/schema";

const DEFAULT_MONTHLY_ALLOCATION = 4000;
const DEFAULT_DAILY_LIMIT = 400;

export function estimateCreditCost(params: {
  feature: "text" | "voice" | "attachment";
  inputTokens?: number;
  outputTokens?: number;
}): number {
  const base = params.feature === "voice" ? 8 : params.feature === "attachment" ? 6 : 4;
  const tokenUnits = Math.ceil(
    ((params.inputTokens ?? 0) + (params.outputTokens ?? 0)) / 500,
  );
  return Math.max(base, base + Math.min(tokenUnits, 25));
}

function nextMonthResetDate(): Date {
  const d = new Date();
  d.setUTCDate(1);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCMonth(d.getUTCMonth() + 1);
  return d;
}

export async function getOrCreateCreditAccount(userId: string) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const [existing] = await db
    .select()
    .from(creditAccounts)
    .where(eq(creditAccounts.userId, userId));

  if (!existing) {
    const resetAt = nextMonthResetDate();
    const [created] = await db
      .insert(creditAccounts)
      .values({
        userId,
        balance: DEFAULT_MONTHLY_ALLOCATION,
        monthlyAllocation: DEFAULT_MONTHLY_ALLOCATION,
        usedThisMonth: 0,
        dailyUsed: 0,
        dailyLimit: DEFAULT_DAILY_LIMIT,
        lastResetDate: today,
        cycleResetAt: resetAt,
      })
      .onConflictDoNothing()
      .returning();

    if (created) {
      await db.insert(creditTransactions).values({
        userId,
        feature: "allocation",
        delta: DEFAULT_MONTHLY_ALLOCATION,
        balanceAfter: DEFAULT_MONTHLY_ALLOCATION,
        description: "Monthly CampusGrow Allocation",
      });
      return created;
    }

    const [refetched] = await db
      .select()
      .from(creditAccounts)
      .where(eq(creditAccounts.userId, userId));
    return refetched!;
  }

  const now = new Date();
  if (now >= existing.cycleResetAt) {
    const resetAt = nextMonthResetDate();
    const [renewed] = await db
      .update(creditAccounts)
      .set({
        balance: existing.monthlyAllocation,
        usedThisMonth: 0,
        dailyUsed: 0,
        lastResetDate: today,
        cycleResetAt: resetAt,
        updatedAt: now,
      })
      .where(eq(creditAccounts.userId, userId))
      .returning();
    await db.insert(creditTransactions).values({
      userId,
      feature: "allocation",
      delta: existing.monthlyAllocation,
      balanceAfter: existing.monthlyAllocation,
      description: "Monthly CampusGrow Renewal",
    });
    return renewed!;
  }

  if (existing.lastResetDate !== today) {
    const [resetDaily] = await db
      .update(creditAccounts)
      .set({
        dailyUsed: 0,
        lastResetDate: today,
        updatedAt: now,
      })
      .where(eq(creditAccounts.userId, userId))
      .returning();
    return resetDaily!;
  }

  return existing;
}

export async function assertSufficientCredits(
  userId: string,
  requiredCredits = 4,
) {
  const account = await getOrCreateCreditAccount(userId);
  if (account.balance < requiredCredits) {
    throw new AppError(
      "RATE_LIMITED",
      "Insufficient CampusGrow credits remaining for this cycle.",
      429,
    );
  }
  if (account.dailyUsed >= account.dailyLimit) {
    throw new AppError(
      "RATE_LIMITED",
      "Daily CampusGrow credit safety limit reached. Try again tomorrow.",
      429,
    );
  }
  return account;
}

export async function deductCreditsAtomic(params: {
  userId: string;
  feature: "text" | "voice" | "attachment";
  providerSlug: string;
  modelId: string;
  inputTokens?: number;
  outputTokens?: number;
  description: string;
}) {
  const account = await getOrCreateCreditAccount(params.userId);
  const cost = Math.min(
    account.balance,
    estimateCreditCost({
      feature: params.feature,
      inputTokens: params.inputTokens,
      outputTokens: params.outputTokens,
    }),
  );
  if (cost <= 0) return account;

  const db = getDb();
  const now = new Date();
  return db.transaction(async (tx) => {
    const [updated] = await tx
      .update(creditAccounts)
      .set({
        balance: sql`${creditAccounts.balance} - ${cost}`,
        usedThisMonth: sql`${creditAccounts.usedThisMonth} + ${cost}`,
        dailyUsed: sql`${creditAccounts.dailyUsed} + ${cost}`,
        updatedAt: now,
      })
      .where(
        and(
          eq(creditAccounts.userId, params.userId),
          gte(creditAccounts.balance, cost),
        ),
      )
      .returning();

    if (!updated) {
      throw new AppError(
        "RATE_LIMITED",
        "Insufficient CampusGrow credits.",
        429,
      );
    }

    await tx.insert(creditTransactions).values({
      userId: params.userId,
      feature: params.feature,
      providerSlug: params.providerSlug,
      modelId: params.modelId,
      delta: -cost,
      balanceAfter: updated.balance,
      description: params.description,
      inputTokens: params.inputTokens ?? 0,
      outputTokens: params.outputTokens ?? 0,
    });

    return updated;
  });
}

export async function getUsageAndCreditsSummary(userId: string) {
  const account = await getOrCreateCreditAccount(userId);
  const db = getDb();
  const rows = await db
    .select()
    .from(creditTransactions)
    .where(eq(creditTransactions.userId, userId))
    .orderBy(desc(creditTransactions.createdAt))
    .limit(50);

  const byFeature = { text: 0, voice: 0, attachment: 0 };
  const modelMap = new Map<
    string,
    {
      modelId: string;
      providerSlug: string;
      requests: number;
      tokens: number;
      credits: number;
    }
  >();

  for (const row of rows) {
    if (row.delta >= 0) continue;
    const spent = Math.abs(row.delta);
    if (row.feature === "text") byFeature.text += spent;
    else if (row.feature === "voice") byFeature.voice += spent;
    else if (row.feature === "attachment") byFeature.attachment += spent;

    if (row.modelId) {
      const key = `${row.providerSlug ?? "ai"}:${row.modelId}`;
      const rowTokens = (row.inputTokens ?? 0) + (row.outputTokens ?? 0);
      const prev = modelMap.get(key);
      if (prev) {
        prev.credits += spent;
        prev.requests += 1;
        prev.tokens += rowTokens;
      } else {
        modelMap.set(key, {
          modelId: row.modelId,
          providerSlug: row.providerSlug ?? "ai",
          requests: 1,
          tokens: rowTokens,
          credits: spent,
        });
      }
    }
  }

  return {
    account,
    byFeature,
    byModel: Array.from(modelMap.values())
      .sort((a, b) => b.credits - a.credits)
      .slice(0, 6),
    transactions: rows.slice(0, 20),
  };
}
