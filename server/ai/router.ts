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
  callAnthropicProvider,
  callCohereProvider,
  callGeminiProvider,
  callOllamaProvider,
  callOpenAiCompatibleProvider,
  discoverGeminiModels,
  type EmbeddingResponse,
  generateEmbeddingWithProvider,
  streamTextWithProvider,
  synthesizeSpeechWithGemini,
  transcribeAudioWithProvider,
} from "./providers";

const providerHealthCache = new Map<
  string,
  { healthy: boolean; expiresAt: number }
>();

function isPermanentProviderError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const msg = err.message.toLowerCase();
  return (
    msg.includes("401") ||
    msg.includes("402") ||
    msg.includes("403") ||
    msg.includes("billing") ||
    msg.includes("unreachable")
  );
}

function getCachedHealth(slug: string): boolean | null {
  const entry = providerHealthCache.get(slug);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    providerHealthCache.delete(slug);
    return null;
  }
  return entry.healthy;
}

function setCachedHealth(slug: string, healthy: boolean, ttlMs = 300_000) {
  providerHealthCache.set(slug, { healthy, expiresAt: Date.now() + ttlMs });
}

async function probeCandidateQuickly(
  candidate: ResolvedProviderCandidate,
): Promise<boolean> {
  if (process.env.NODE_ENV === "test") return true;
  const cached = getCachedHealth(candidate.slug);
  if (cached !== null) return cached;

  try {
    if (candidate.slug === "ollama") {
      const res = await fetch(`${candidate.baseUrl}/api/tags`, {
        signal: AbortSignal.timeout(400),
      });
      setCachedHealth(candidate.slug, res.ok, 60_000);
      return res.ok;
    }

    if (candidate.slug === "cloudflare") {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(candidate.extraConfig.accountId ?? "")}/ai/models/search?per_page=1`,
        {
          headers: { Authorization: `Bearer ${candidate.apiKey.trim()}` },
          signal: AbortSignal.timeout(2_500),
        },
      );
      const ok = res.ok;
      setCachedHealth(candidate.slug, ok, 300_000);
      return ok;
    }

    if (candidate.slug === "mistral") {
      const res = await fetch(`${candidate.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${candidate.apiKey.trim()}`,
        },
        signal: AbortSignal.timeout(2_500),
        body: JSON.stringify({
          model: candidate.defaultModelId,
          messages: [{ role: "user", content: "ok" }],
          max_tokens: 1,
        }),
      });
      const ok = res.ok || res.status === 429;
      setCachedHealth(candidate.slug, ok, 300_000);
      return ok;
    }
  } catch {
    if (candidate.slug === "ollama") {
      setCachedHealth(candidate.slug, false, 60_000);
      return false;
    }
  }

  return true;
}

export async function listHealthyProviderCandidates(
  taskType: AiTaskType = "coding",
  freeFirst = true,
): Promise<ResolvedProviderCandidate[]> {
  const configured = await listConfiguredProviderCandidates(taskType, freeFirst);
  if (process.env.NODE_ENV === "test") return configured;

  const checks = await Promise.all(
    configured.map(async (c) => ({
      candidate: c,
      ok: await probeCandidateQuickly(c),
    })),
  );
  return checks.filter((x) => x.ok).map((x) => x.candidate);
}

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
  requireVision?: boolean;
  signal?: AbortSignal;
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
    case "cerebras":
      return { apiKey: env.CEREBRAS_API_KEY?.trim() ?? "", extraConfig: {} };
    case "huggingface":
      return { apiKey: env.HUGGINGFACE_API_KEY?.trim() ?? "", extraConfig: {} };
    case "openai":
      return { apiKey: env.OPENAI_API_KEY?.trim() ?? "", extraConfig: {} };
    case "anthropic":
      return { apiKey: env.ANTHROPIC_API_KEY?.trim() ?? "", extraConfig: {} };
    case "deepseek":
      return { apiKey: env.DEEPSEEK_API_KEY?.trim() ?? "", extraConfig: {} };
    case "xai":
      return { apiKey: env.XAI_API_KEY?.trim() ?? "", extraConfig: {} };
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
    case "cerebras":
    case "huggingface":
    case "openai":
    case "deepseek":
    case "xai":
      return callOpenAiCompatibleProvider({
        providerSlug: candidate.slug,
        endpointUrl: `${candidate.baseUrl}/chat/completions`,
        apiKey: candidate.apiKey,
        modelId,
        req,
      });
    case "anthropic":
      return callAnthropicProvider(candidate.apiKey, modelId, req);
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
  const candidates = await listHealthyProviderCandidates(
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
      if (isPermanentProviderError(err)) {
        setCachedHealth(candidate.slug, false, 300_000);
      }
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

export interface StreamRouterChunk {
  providerSlug: AiProviderSlug;
  modelId: string;
  delta: string;
  fallbackUsed: boolean;
  requestedProvider?: AiProviderSlug;
  requestedModel?: string;
  fallbackReason?: string;
}

const STREAM_CAPABLE_SLUGS = new Set<AiProviderSlug>([
  "gemini",
  "groq",
  "openrouter",
  "cerebras",
  "huggingface",
  "mistral",
  "nvidia",
  "openai",
  "anthropic",
  "deepseek",
  "xai",
]);

function supportsVisionForSlug(slug: AiProviderSlug, modelId: string): boolean {
  const catalog = AI_PROVIDER_CATALOG.find((p) => p.slug === slug);
  if (!catalog) return false;
  const exact = catalog.defaultModels.find((m) => m.modelId === modelId);
  if (exact) return Boolean(exact.supportsVision);
  return slug === "gemini" || slug === "openai" || slug === "anthropic";
}

export async function* routeAiStream(
  req: UnifiedAiRequest,
  options: RouteOptions = {},
): AsyncGenerator<StreamRouterChunk, void, unknown> {
  const candidates = await listHealthyProviderCandidates(
    options.taskType ?? "chat",
    options.freeFirst ?? true,
  );
  if (candidates.length === 0) {
    throw new AppError("PROVIDER_UNAVAILABLE", "No AI provider configured for streaming.", 503);
  }

  const orderedBase = options.preferredProvider
    ? [
        ...candidates.filter((c) => c.slug === options.preferredProvider),
        ...candidates.filter((c) => c.slug !== options.preferredProvider),
      ]
    : candidates;

  const ordered = options.requireVision
    ? orderedBase.filter((c) => supportsVisionForSlug(c.slug, options.preferredModel ?? c.defaultModelId))
    : orderedBase;

  if (ordered.length === 0) {
    throw new AppError(
      "BAD_REQUEST",
      "None of the currently configured AI providers support image attachments. Configure Gemini, OpenAI, or Claude, or remove the image attachment.",
      400,
    );
  }

  let failureReason: string | undefined;
  let lastError: unknown = null;

  for (let idx = 0; idx < ordered.length; idx += 1) {
    if (options.signal?.aborted) {
      return;
    }
    const candidate = ordered[idx]!;
    const modelId =
      options.preferredProvider === candidate.slug && options.preferredModel
        ? options.preferredModel
        : candidate.defaultModelId;
    const isFallback =
      idx > 0 ||
      Boolean(
        options.preferredProvider && candidate.slug !== options.preferredProvider,
      );

    try {
      if (STREAM_CAPABLE_SLUGS.has(candidate.slug)) {
        let emitted = false;
        for await (const delta of streamTextWithProvider({
          providerSlug: candidate.slug,
          baseUrl: candidate.baseUrl,
          apiKey: candidate.apiKey,
          modelId,
          req,
          signal: options.signal,
        })) {
          emitted = true;
          yield {
            providerSlug: candidate.slug,
            modelId,
            delta,
            fallbackUsed: isFallback,
            requestedProvider: options.preferredProvider,
            requestedModel: options.preferredModel,
            fallbackReason: isFallback ? failureReason : undefined,
          };
        }
        if (!emitted && !options.signal?.aborted) {
          throw new AppError("PROVIDER_UNAVAILABLE", `${candidate.slug} stream ended empty.`, 502);
        }
        return;
      }

      const res = await invokeProvider(candidate, modelId, req);
      yield {
        providerSlug: res.providerSlug,
        modelId: res.modelId,
        delta: res.text,
        fallbackUsed: isFallback,
        requestedProvider: options.preferredProvider,
        requestedModel: options.preferredModel,
        fallbackReason: isFallback ? failureReason : undefined,
      };
      return;
    } catch (err) {
      if (options.signal?.aborted) {
        return;
      }
      lastError = err;
      if (isPermanentProviderError(err)) {
        setCachedHealth(candidate.slug, false, 300_000);
      }
      failureReason =
        err instanceof Error ? err.message : `${candidate.displayName} unavailable`;
      await recordExecutionTelemetry({
        options,
        providerSlug: candidate.slug,
        modelId,
        status: "failed",
        errorMessage: failureReason.slice(0, 300),
      });
    }
  }

  if (lastError instanceof AppError) throw lastError;
  throw new AppError("PROVIDER_UNAVAILABLE", "All streaming AI providers failed.", 502);
}

export async function routeAudioTranscription(params: {
  audioBuffer: Buffer;
  mimeType: string;
  language?: string;
}): Promise<{ transcript: string; providerSlug: "groq" | "openai" | "gemini" }> {
  const candidates = await listConfiguredProviderCandidates("chat", true);
  const voiceOrder = candidates.filter(
    (c): c is ResolvedProviderCandidate & { slug: "groq" | "openai" | "gemini" } =>
      c.slug === "groq" || c.slug === "gemini" || c.slug === "openai",
  );

  if (voiceOrder.length === 0) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Voice transcription requires GEMINI_API_KEY, GROQ_API_KEY, or OPENAI_API_KEY.",
      503,
    );
  }

  let lastErr: unknown = null;
  for (const candidate of voiceOrder) {
    try {
      const transcript = await transcribeAudioWithProvider({
        providerSlug: candidate.slug,
        apiKey: candidate.apiKey,
        audioBuffer: params.audioBuffer,
        mimeType: params.mimeType,
        language: params.language,
      });
      if (transcript) {
        return { transcript, providerSlug: candidate.slug };
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (lastErr instanceof AppError) throw lastErr;
  throw new AppError(
    "PROVIDER_UNAVAILABLE",
    "Could not transcribe spoken audio cleanly. Please try again.",
    502,
  );
}

export async function routeNeuralSpeech(params: {
  text: string;
  voiceName?: "Kore" | "Puck" | "Aoede";
}): Promise<Buffer> {
  const candidates = await listConfiguredProviderCandidates("chat", true);
  const gemini = candidates.find((c) => c.slug === "gemini");
  if (!gemini) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Neural TTS requires GEMINI_API_KEY configured on the server.",
      503,
    );
  }
  return synthesizeSpeechWithGemini({
    apiKey: gemini.apiKey,
    text: params.text,
    voiceName: params.voiceName,
  });
}
