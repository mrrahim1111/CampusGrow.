import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { AppError } from "@/lib/errors";
import { encryptProviderSecret, maskSecret } from "@/server/ai/crypto";
import { AI_PROVIDER_CATALOG, type AiProviderSlug } from "@/server/ai/providers";
import { testAiProviderHealth } from "@/server/ai/router";
import { requireAdminSession } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { aiExecutions, aiProviders } from "@/server/db/schema";
import { handleApiRoute } from "@/server/http/handler";

const providerSlugSchema = z.enum([
  "gemini",
  "groq",
  "openrouter",
  "mistral",
  "cloudflare",
  "nvidia",
  "cohere",
  "ollama",
]);

const providerUpsertSchema = z.object({
  slug: providerSlugSchema,
  isEnabled: z.boolean().optional(),
  freeTierOnly: z.boolean().optional(),
  priority: z.number().int().min(1).max(1000).optional(),
  baseUrl: z.string().trim().url().optional(),
  apiKey: z.string().trim().max(500).optional(),
  clearApiKey: z.boolean().optional(),
  extraConfig: z.record(z.string(), z.string()).optional(),
});

const providerTestSchema = z.object({
  slug: providerSlugSchema,
});

export async function GET() {
  return handleApiRoute(async () => {
    await requireAdminSession();
    const db = getDb();
    const [dbRows, recentExecutions] = await Promise.all([
      db.select().from(aiProviders),
      db.select().from(aiExecutions).orderBy(desc(aiExecutions.createdAt)).limit(30),
    ]);
    const rowMap = new Map(dbRows.map((r) => [r.slug, r]));

    return NextResponse.json({
      providers: AI_PROVIDER_CATALOG.map((catalog) => {
        const row = rowMap.get(catalog.slug);
        return {
          slug: catalog.slug,
          displayName: row?.displayName ?? catalog.displayName,
          baseUrl: row?.baseUrl ?? catalog.baseUrl,
          authType: catalog.authType,
          docsHint: catalog.docsHint,
          isEnabled: row?.isEnabled ?? true,
          freeTierOnly: row?.freeTierOnly ?? catalog.freeTierOnly,
          priority: row?.priority ?? catalog.defaultPriority,
          hasStoredKey: Boolean(row?.encryptedApiKey),
          maskedStoredKey: row?.encryptedApiKey ? maskSecret("stored-key-ok") : "",
          lastHealthStatus: row?.lastHealthStatus ?? "unknown",
          lastHealthMessage: row?.lastHealthMessage ?? null,
          lastCheckedAt: row?.lastCheckedAt ?? null,
          models: catalog.defaultModels,
        };
      }),
      recentExecutions,
    });
  });
}

export async function PATCH(req: Request) {
  return handleApiRoute(async () => {
    await requireAdminSession();
    const body = await req.json();
    const parsed = providerUpsertSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "BAD_REQUEST",
        parsed.error.issues[0]?.message ?? "Invalid provider configuration.",
        400,
      );
    }

    const catalog = AI_PROVIDER_CATALOG.find((c) => c.slug === parsed.data.slug)!;
    const db = getDb();
    const [existing] = await db
      .select()
      .from(aiProviders)
      .where(eq(aiProviders.slug, catalog.slug));

    const encryptedApiKey = parsed.data.clearApiKey
      ? null
      : parsed.data.apiKey
        ? encryptProviderSecret(parsed.data.apiKey)
        : (existing?.encryptedApiKey ?? null);

    await db
      .insert(aiProviders)
      .values({
        slug: catalog.slug,
        displayName: catalog.displayName,
        baseUrl: parsed.data.baseUrl ?? existing?.baseUrl ?? catalog.baseUrl,
        authType: catalog.authType,
        isEnabled: parsed.data.isEnabled ?? existing?.isEnabled ?? true,
        freeTierOnly: parsed.data.freeTierOnly ?? existing?.freeTierOnly ?? true,
        priority: parsed.data.priority ?? existing?.priority ?? catalog.defaultPriority,
        encryptedApiKey,
        extraConfigJson: parsed.data.extraConfig ?? existing?.extraConfigJson ?? {},
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [aiProviders.slug],
        set: {
          baseUrl: parsed.data.baseUrl ?? existing?.baseUrl ?? catalog.baseUrl,
          isEnabled: parsed.data.isEnabled ?? existing?.isEnabled ?? true,
          freeTierOnly: parsed.data.freeTierOnly ?? existing?.freeTierOnly ?? true,
          priority: parsed.data.priority ?? existing?.priority ?? catalog.defaultPriority,
          encryptedApiKey,
          extraConfigJson:
            parsed.data.extraConfig ?? existing?.extraConfigJson ?? {},
          updatedAt: new Date(),
        },
      });

    return NextResponse.json({ updated: true, slug: catalog.slug });
  });
}

export async function POST(req: Request) {
  return handleApiRoute(async () => {
    await requireAdminSession();
    const body = await req.json();
    const parsed = providerTestSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError("BAD_REQUEST", "Valid provider slug is required.", 400);
    }

    const slug = parsed.data.slug as AiProviderSlug;
    const result = await testAiProviderHealth(slug);

    const catalog = AI_PROVIDER_CATALOG.find((c) => c.slug === slug)!;
    const db = getDb();
    await db
      .insert(aiProviders)
      .values({
        slug,
        displayName: catalog.displayName,
        baseUrl: catalog.baseUrl,
        authType: catalog.authType,
        lastHealthStatus: result.ok ? "healthy" : "degraded",
        lastHealthMessage: result.message,
        lastCheckedAt: new Date(),
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [aiProviders.slug],
        set: {
          lastHealthStatus: result.ok ? "healthy" : "degraded",
          lastHealthMessage: result.message,
          lastCheckedAt: new Date(),
          updatedAt: new Date(),
        },
      });

    return NextResponse.json(result);
  });
}
