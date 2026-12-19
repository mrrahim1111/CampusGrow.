import { sql } from "drizzle-orm";
import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { getDb } from "@/server/db";
import { aiExecutions, aiProviders, aiUsageRecords } from "@/server/db/schema";
import { decryptProviderSecret } from "./crypto";
import {
  AI_PROVIDER_CATALOG,
  type AiProviderSlug,
  type AiTaskType,
  type UnifiedAiRequest,
  type UnifiedAiResponse,
  callCohereProvider,
  callGeminiProvider,
  callOllamaProvider,
  callOpenAiCompatibleProvider,
  discoverGeminiModels,
  type EmbeddingResponse,
  generateEmbeddingWithProvider,
  streamTextWithProvider,
} from "./providers";

export interface ResolvedProviderCandidate {
  slug: AiProviderSlug;
  displayName: string;
  baseUrl: string;
  apiKey: string;
  extraConfig: Record<string, string>;
  freeTierOnly: boolean;
  priority: number;
  defaultModelId: string;
  availableModels: string[];
}

export interface RouteOptions {
  taskType?: AiTaskType;
  preferredProvider?: AiProviderSlug;
  preferredModel?: string;
  projectId?: string;
  userId?: string;
  freeFirst?: boolean;
}

function resolveEnvCredentials(slug: AiProviderSlug): {
  apiKey: string;
  baseUrl?: string;
  extraConfig: Record<string, string>;
  modelOverride?: string;
} {
  const env = getServerEnv();
  switch (slug) {
    case "gemini":
      return {
        apiKey: env.GEMINI_API_KEY?.trim() ?? "",
        extraConfig: {},
        modelOverride: env.GEMINI_MODEL?.trim() || undefined,
      };
    case "groq":
      return { apiKey: env.GROQ_API_KEY?.trim() ?? "", extraConfig: {} };
    case "openrouter":
      return { apiKey: env.OPENROUTER_API_KEY?.trim() ?? "", extraConfig: {} };
    case "mistral":
      return { apiKey: env.MISTRAL_API_KEY?.trim() ?? "", extraConfig: {} };
    case "cloudflare":
      return {
        apiKey: env.CLOUDFLARE_API_TOKEN?.trim() ?? "",
        extraConfig: { accountId: env.CLOUDFLARE_ACCOUNT_ID?.trim() ?? "" },
      };
    case "nvidia":
      return { apiKey: env.NVIDIA_API_KEY?.trim() ?? "", extraConfig: {} };
    case "cohere":
      return { apiKey: env.COHERE_API_KEY?.trim() ?? "", extraConfig: {} };
    case "ollama":
      return {
        apiKey: "",
        baseUrl: env.OLLAMA_BASE_URL?.trim() ?? "",
        extraConfig: {},
        modelOverride: env.OLLAMA_MODEL?.trim() || "llama3.1:8b",
      };
  }
}

async function loadDbProviderOverrides() {
  if (process.env.NODE_ENV === "test") {
    return new Map<string, typeof aiProviders.$inferSelect>();
  }
  try {
    const db = getDb();
    const rows = await db.select().from(aiProviders);
    return new Map(rows.map((r) => [r.slug, r]));
  } catch {
    return new Map<string, typeof aiProviders.$inferSelect>();
  }
}

export async function listConfiguredProviderCandidates(
  taskType: AiTaskType = "coding",
  freeFirst = true,
): Promise<ResolvedProviderCandidate[]> {
  const dbRows = await loadDbProviderOverrides();
  const resolved: ResolvedProviderCandidate[] = [];

  for (const catalog of AI_PROVIDER_CATALOG) {
    const dbRow = dbRows.get(catalog.slug);
    if (dbRow && !dbRow.isEnabled) {
      continue;
    }

    const envCreds = resolveEnvCredentials(catalog.slug);
    const dbSecret = decryptProviderSecret(dbRow?.encryptedApiKey);
    const apiKey = dbSecret || envCreds.apiKey;
    const baseUrl = (dbRow?.baseUrl || envCreds.baseUrl || catalog.baseUrl).replace(
      /\/+$/,
      "",
    );
    const extraConfig = {
      ...envCreds.extraConfig,
      ...(dbRow?.extraConfigJson ?? {}),
    };

    if (catalog.slug === "ollama") {
      if (!envCreds.baseUrl && !dbRow?.baseUrl) continue;
    } else if (catalog.slug === "cloudflare") {
      if (!apiKey || !extraConfig.accountId) continue;
    } else if (!apiKey) {
      continue;
    }

    const freeOnly = dbRow?.freeTierOnly ?? catalog.freeTierOnly;
    let eligibleModels = catalog.defaultModels.filter(
      (m) => !(freeFirst && freeOnly && !m.isFreeTier),
    );
    if (eligibleModels.length === 0) {
      eligibleModels = [...catalog.defaultModels];
    }

    // Score models by task capability
    const ranked = [...eligibleModels].sort((a, b) => {
      const aMatch = a.capabilities.includes(taskType) ? 1 : 0;
      const bMatch = b.capabilities.includes(taskType) ? 1 : 0;
      return bMatch - aMatch;
    });

    const defaultModelId =
      envCreds.modelOverride ?? ranked[0]?.modelId ?? catalog.defaultModels[0]!.modelId;

    resolved.push({
      slug: catalog.slug,
      displayName: dbRow?.displayName ?? catalog.displayName,
      baseUrl,
      apiKey,
      extraConfig,
      freeTierOnly: freeOnly,
      priority: dbRow?.priority ?? catalog.defaultPriority,
      defaultModelId,
      availableModels: Array.from(
        new Set([defaultModelId, ...ranked.map((m) => m.modelId)]),
      ),
    });
  }

  resolved.sort((a, b) => a.priority - b.priority);
  return resolved;
}

async function invokeProvider(
  candidate: ResolvedProviderCandidate,
  modelId: string,
  req: UnifiedAiRequest,
): Promise<UnifiedAiResponse> {
  switch (candidate.slug) {
    case "gemini":
      return callGeminiProvider(candidate.apiKey, { ...req, modelId });
    case "groq":
      return callOpenAiCompatibleProvider({
        providerSlug: "groq",
        endpointUrl: `${candidate.baseUrl}/chat/completions`,
        apiKey: candidate.apiKey,
        modelId,
        req,
      });
    case "openrouter": {
      // Strictly enforce Free-First ':free' policy unless model is explicitly configured otherwise
      const enforcedModel =
        candidate.freeTierOnly && !modelId.endsWith(":free")
          ? candidate.defaultModelId
          : modelId;
      return callOpenAiCompatibleProvider({
        providerSlug: "openrouter",
        endpointUrl: `${candidate.baseUrl}/chat/completions`,
        apiKey: candidate.apiKey,
        modelId: enforcedModel,
        extraHeaders: {
          "HTTP-Referer": "https://campusgrow-two.vercel.app",
          "X-Title": "CampusGrow Project Hub",
        },
        req,
      });
    }
    case "mistral":
      return callOpenAiCompatibleProvider({
        providerSlug: "mistral",
        endpointUrl: `${candidate.baseUrl}/chat/completions`,
        apiKey: candidate.apiKey,
        modelId,
        req,
      });
    case "cloudflare":
      return callOpenAiCompatibleProvider({
        providerSlug: "cloudflare",
        endpointUrl: `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(candidate.extraConfig.accountId ?? "")}/ai/v1/chat/completions`,
        apiKey: candidate.apiKey,
        modelId,
        req,
      });
    case "nvidia":
      return callOpenAiCompatibleProvider({
        providerSlug: "nvidia",
        endpointUrl: `${candidate.baseUrl}/chat/completions`,
        apiKey: candidate.apiKey,
        modelId,
        req,
      });
    case "cohere":
      return callCohereProvider(candidate.apiKey, modelId, req);
    case "ollama":
      return callOllamaProvider(candidate.baseUrl, modelId, req);
  }
}

async function recordExecutionTelemetry(params: {
  options: RouteOptions;
  providerSlug: AiProviderSlug;
  modelId: string;
  status: "succeeded" | "failed";
  inputTokens?: number;
  outputTokens?: number;
  latencyMs?: number;
  errorMessage?: string;
}) {
  if (process.env.NODE_ENV === "test" || !params.options.userId) {
    return;
  }
  try {
    const db = getDb();
    await db.insert(aiExecutions).values({
      userId: params.options.userId,
      projectId: params.options.projectId ?? null,
      providerSlug: params.providerSlug,
      modelId: params.modelId,
      taskType: params.options.taskType ?? "coding",
      status: params.status,
      inputTokens: params.inputTokens ?? 0,
      outputTokens: params.outputTokens ?? 0,
      latencyMs: params.latencyMs ?? 0,
      errorMessage: params.errorMessage ?? null,
    });

    if (params.status === "succeeded") {
      const windowDate = new Date().toISOString().slice(0, 10);
      const total = (params.inputTokens ?? 0) + (params.outputTokens ?? 0);
      await db
        .insert(aiUsageRecords)
        .values({
          userId: params.options.userId,
          projectId: params.options.projectId ?? null,
          providerSlug: params.providerSlug,
          modelId: params.modelId,
          totalTokens: total,
          requestCount: 1,
          windowDate,
        })
        .onConflictDoUpdate({
          target: [
            aiUsageRecords.userId,
            aiUsageRecords.providerSlug,
            aiUsageRecords.modelId,
            aiUsageRecords.windowDate,
          ],
          set: {
            totalTokens: sql`${aiUsageRecords.totalTokens} + ${total}`,
            requestCount: sql`${aiUsageRecords.requestCount} + 1`,
          },
        });
    }
  } catch {
    // Usage tracking must not break primary user generation
  }
}

export async function routeAiRequest(
  req: UnifiedAiRequest,
  options: RouteOptions = {},
): Promise<UnifiedAiResponse> {
  const candidates = await listConfiguredProviderCandidates(
    options.taskType ?? "coding",
    options.freeFirst ?? true,
  );

  if (candidates.length === 0) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "No AI provider is configured yet. Configure a free-tier provider key (e.g. GEMINI_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, or OLLAMA_BASE_URL).",
      503,
    );
  }

  const ordered = options.preferredProvider
    ? [
        ...candidates.filter((c) => c.slug === options.preferredProvider),
        ...candidates.filter((c) => c.slug !== options.preferredProvider),
      ]
    : candidates;

  let lastError: unknown = null;
  for (const candidate of ordered) {
    const modelId =
      options.preferredProvider === candidate.slug && options.preferredModel
        ? options.preferredModel
        : !options.preferredProvider &&
            options.preferredModel &&
            candidate.availableModels.includes(options.preferredModel)
          ? options.preferredModel
          : candidate.defaultModelId;

    try {
      const result = await invokeProvider(candidate, modelId, req);
      await recordExecutionTelemetry({
        options,
        providerSlug: result.providerSlug,
        modelId: result.modelId,
        status: "succeeded",
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        latencyMs: result.latencyMs,
      });
      return result;
    } catch (err) {
      lastError = err;
      await recordExecutionTelemetry({
        options,
        providerSlug: candidate.slug,
        modelId,
        status: "failed",
        errorMessage:
          err instanceof Error ? err.message.slice(0, 300) : "Provider failed.",
      });
      // Fall through to next compatible free-tier provider
    }
  }

  if (lastError instanceof AppError) {
    throw lastError;
  }
  throw new AppError(
    "PROVIDER_UNAVAILABLE",
    "All configured AI providers failed or exceeded quota.",
    502,
  );
}

export async function testAiProviderHealth(slug: AiProviderSlug): Promise<{
  ok: boolean;
  message: string;
  discoveredModels: string[];
}> {
  const candidates = await listConfiguredProviderCandidates("coding", true);
  const candidate = candidates.find((c) => c.slug === slug);
  if (!candidate) {
    return {
      ok: false,
      message: `${slug} is disabled or missing required credentials.`,
      discoveredModels: [],
    };
  }

  try {
    if (slug === "gemini") {
      const discovered = await discoverGeminiModels(candidate.apiKey);
      const reply = await callGeminiProvider(candidate.apiKey, {
        systemInstruction: "Respond with OK.",
        messages: [{ role: "user", content: "Ping" }],
        maxTokens: 16,
      });
      return {
        ok: true,
        message: `Connected cleanly (${reply.modelId}, ${reply.latencyMs}ms).`,
        discoveredModels: discovered.slice(0, 8),
      };
    }

    const reply = await invokeProvider(candidate, candidate.defaultModelId, {
      systemInstruction: "Respond with OK.",
      messages: [{ role: "user", content: "Ping" }],
      maxTokens: 16,
    });
    return {
      ok: true,
      message: `Connected cleanly (${reply.modelId}, ${reply.latencyMs}ms).`,
      discoveredModels: candidate.availableModels,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Health check failed.",
      discoveredModels: candidate.availableModels,
    };
  }
}

export async function routeAiEmbedding(
  text: string,
  options: { preferredProvider?: AiProviderSlug; modelId?: string } = {},
): Promise<EmbeddingResponse> {
  const candidates = await listConfiguredProviderCandidates("coding", true);
  const embeddingOrder = candidates.filter((c) =>
    ["gemini", "mistral", "openrouter", "nvidia", "ollama"].includes(c.slug),
  );
  const ordered = options.preferredProvider
    ? [
        ...embeddingOrder.filter((c) => c.slug === options.preferredProvider),
        ...embeddingOrder.filter((c) => c.slug !== options.preferredProvider),
      ]
    : embeddingOrder;

  if (ordered.length === 0) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "No embedding-capable AI provider is configured (supports Gemini, Mistral, OpenRouter, NVIDIA, or Ollama).",
      503,
    );
  }

  let lastError: unknown = null;
  for (const candidate of ordered) {
    try {
      return await generateEmbeddingWithProvider({
        providerSlug: candidate.slug,
        baseUrl: candidate.baseUrl,
        apiKey: candidate.apiKey,
        text,
        modelId: options.modelId,
      });
    } catch (err) {
      lastError = err;
    }
  }
  if (lastError instanceof AppError) throw lastError;
  throw new AppError("PROVIDER_UNAVAILABLE", "All embedding providers failed.", 502);
}

export async function* routeAiStream(
  req: UnifiedAiRequest,
  options: RouteOptions = {},
): AsyncGenerator<{ providerSlug: AiProviderSlug; modelId: string; delta: string }, void, unknown> {
  const candidates = await listConfiguredProviderCandidates(
    options.taskType ?? "coding",
    options.freeFirst ?? true,
  );
  if (candidates.length === 0) {
    throw new AppError("PROVIDER_UNAVAILABLE", "No AI provider configured for streaming.", 503);
  }

  const ordered = options.preferredProvider
    ? [
        ...candidates.filter((c) => c.slug === options.preferredProvider),
        ...candidates.filter((c) => c.slug !== options.preferredProvider),
      ]
    : candidates;

  for (const candidate of ordered) {
    const modelId =
      options.preferredProvider === candidate.slug && options.preferredModel
        ? options.preferredModel
        : candidate.defaultModelId;
    try {
      if (["gemini", "groq", "openrouter", "mistral", "nvidia"].includes(candidate.slug)) {
        for await (const delta of streamTextWithProvider({
          providerSlug: candidate.slug,
          baseUrl: candidate.baseUrl,
          apiKey: candidate.apiKey,
          modelId,
          req,
        })) {
          yield { providerSlug: candidate.slug, modelId, delta };
        }
        return;
      }
      const res = await invokeProvider(candidate, modelId, req);
      yield { providerSlug: res.providerSlug, modelId: res.modelId, delta: res.text };
      return;
    } catch {
      // fall back cleanly to next provider
    }
  }
  throw new AppError("PROVIDER_UNAVAILABLE", "All streaming AI providers failed.", 502);
}
