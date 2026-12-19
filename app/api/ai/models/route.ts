import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { AI_PROVIDER_CATALOG } from "@/server/ai/providers";
import { listConfiguredProviderCandidates } from "@/server/ai/router";
import { requireSession } from "@/server/auth/session";
import { getDb } from "@/server/db";
import { aiUsageRecords } from "@/server/db/schema";
import { handleApiRoute } from "@/server/http/handler";

export async function GET() {
  return handleApiRoute(async () => {
    const session = await requireSession();
    const configured = await listConfiguredProviderCandidates("coding", true);
    const configuredSlugs = new Set(configured.map((c) => c.slug));

    const db = getDb();
    const usage = await db
      .select()
      .from(aiUsageRecords)
      .where(eq(aiUsageRecords.userId, session.user.id))
      .orderBy(desc(aiUsageRecords.windowDate))
      .limit(20);

    return NextResponse.json({
      freeFirstPolicy: true,
      providers: AI_PROVIDER_CATALOG.map((catalog) => {
        const active = configured.find((c) => c.slug === catalog.slug);
        return {
          slug: catalog.slug,
          displayName: active?.displayName ?? catalog.displayName,
          configured: configuredSlugs.has(catalog.slug),
          freeTierOnly: active?.freeTierOnly ?? catalog.freeTierOnly,
          defaultModelId:
            active?.defaultModelId ?? catalog.defaultModels[0]?.modelId ?? "",
          models: catalog.defaultModels.map((m) => ({
            modelId: m.modelId,
            displayName: m.displayName,
            isFreeTier: m.isFreeTier,
            capabilities: m.capabilities,
            contextWindow: m.contextWindow,
          })),
        };
      }),
      usage,
    });
  });
}
