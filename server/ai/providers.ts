import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export const AI_PROVIDER_SLUGS = [
  "gemini",
  "groq",
  "openrouter",
  "cerebras",
  "huggingface",
  "mistral",
  "cloudflare",
  "nvidia",
  "cohere",
  "ollama",
  "openai",
  "anthropic",
  "deepseek",
  "xai",
] as const;

export type AiProviderSlug = (typeof AI_PROVIDER_SLUGS)[number];

export type AiTaskType =
  | "chat"
  | "planning"
  | "architecture"
  | "coding"
  | "debugging"
  | "testing"
  | "security"
  | "documentation";

export interface ProviderImageAttachment {
  mimeType: string;
  dataBase64: string;
}

export interface ProviderMessage {
  role: "user" | "assistant";
  content: string;
  images?: ProviderImageAttachment[];
}

export interface UnifiedAiRequest {
  systemInstruction: string;
  messages: ProviderMessage[];
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
  modelId?: string;
}

export interface UnifiedAiResponse {
  providerSlug: AiProviderSlug;
  modelId: string;
  text: string;
  inputTokens: number;
  outputTokens: number;
  tokenCount: number;
  latencyMs: number;
}

export interface AiCatalogModel {
  modelId: string;
  displayName: string;
  description?: string;
  capabilities: string[];
  categoryTags?: Array<"recommended" | "fast" | "reasoning" | "coding" | "multimodal" | "voice">;
  contextWindow: number;
  isFreeTier: boolean;
  supportsJson: boolean;
  supportsTools: boolean;
  supportsStreaming: boolean;
  supportsVision?: boolean;
  supportsFiles?: boolean;
  supportsVoice?: boolean;
}

export interface AiCatalogProvider {
  slug: AiProviderSlug;
  displayName: string;
  baseUrl: string;
  authType: "api_key" | "account_token" | "base_url";
  freeTierOnly: boolean;
  defaultPriority: number;
  docsHint: string;
  defaultModels: AiCatalogModel[];
}

export const AI_PROVIDER_CATALOG: readonly AiCatalogProvider[] = [
  {
    slug: "gemini",
    displayName: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 10,
    docsHint: "GEMINI_API_KEY (+ optional GEMINI_MODEL)",
    defaultModels: [
      {
        modelId: "gemini-3.5-flash-lite",
        displayName: "Gemini 3.5 Flash-Lite",
        description: "Fast multimodal reasoning, code & voice pipeline",
        capabilities: ["coding", "architecture", "planning", "chat", "testing"],
        categoryTags: ["recommended", "fast", "coding", "multimodal", "voice"],
        contextWindow: 1_000_000,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: true,
        supportsFiles: true,
        supportsVoice: true,
      },
      {
        modelId: "gemini-flash-latest",
        displayName: "Gemini Flash Latest",
        description: "Deep architecture, proofs, & multimodal study",
        capabilities: ["architecture", "reasoning", "coding", "debugging", "chat"],
        categoryTags: ["recommended", "reasoning", "coding", "multimodal"],
        contextWindow: 1_000_000,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: true,
        supportsFiles: true,
        supportsVoice: true,
      },
    ],
  },
  {
    slug: "groq",
    displayName: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 20,
    docsHint: "GROQ_API_KEY",
    defaultModels: [
      {
        modelId: "qwen/qwen3.8-27b",
        displayName: "Qwen 3.8 27B",
        description: "Ultra-low latency open-weight responses",
        capabilities: ["coding", "debugging", "architecture", "chat"],
        categoryTags: ["fast", "coding"],
        contextWindow: 131_072,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: false,
        supportsFiles: true,
        supportsVoice: true,
      },
      {
        modelId: "openai/gpt-oss-20b",
        displayName: "GPT-OSS 20B (Groq)",
        description: "Step-by-step math & algorithmic reasoning",
        capabilities: ["architecture", "debugging", "testing", "chat"],
        categoryTags: ["reasoning", "fast"],
        contextWindow: 131_072,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: false,
        supportsStreaming: true,
        supportsVision: false,
        supportsFiles: true,
        supportsVoice: false,
      },
    ],
  },
  {
    slug: "openrouter",
    displayName: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 30,
    docsHint: "OPENROUTER_API_KEY (routes only :free models when Free-First is active)",
    defaultModels: [
      {
        modelId: "openrouter/free",
        displayName: "OpenRouter Free Auto-Router",
        description: "Dynamic zero-cost routing across live open models",
        capabilities: ["coding", "debugging", "chat"],
        categoryTags: ["coding", "fast"],
        contextWindow: 131_072,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: false,
        supportsFiles: true,
        supportsVoice: false,
      },
      {
        modelId: "nvidia/nemotron-3.5-super-vl:free",
        displayName: "Nemotron 3.5 Super (Free)",
        capabilities: ["architecture", "planning", "documentation", "chat"],
        contextWindow: 131_072,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: false,
        supportsStreaming: true,
      },
    ],
  },
  {
    slug: "mistral",
    displayName: "Mistral AI",
    baseUrl: "https://api.mistral.ai/v1",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 40,
    docsHint: "MISTRAL_API_KEY",
    defaultModels: [
      {
        modelId: "codestral-latest",
        displayName: "Codestral Latest",
        capabilities: ["coding", "debugging", "testing"],
        contextWindow: 256_000,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
      },
      {
        modelId: "mistral-small-latest",
        displayName: "Mistral Small",
        capabilities: ["planning", "documentation", "chat"],
        contextWindow: 32_768,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
      },
    ],
  },
  {
    slug: "cloudflare",
    displayName: "Cloudflare Workers AI",
    baseUrl: "https://api.cloudflare.com/client/v4",
    authType: "account_token",
    freeTierOnly: true,
    defaultPriority: 50,
    docsHint: "CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN",
    defaultModels: [
      {
        modelId: "@cf/qwen/qwen2.5-coder-32b-instruct",
        displayName: "Qwen 2.5 Coder 32B (Workers AI)",
        capabilities: ["coding", "debugging"],
        contextWindow: 32_768,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: false,
        supportsStreaming: true,
      },
    ],
  },
  {
    slug: "nvidia",
    displayName: "NVIDIA NIM API",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 60,
    docsHint: "NVIDIA_API_KEY",
    defaultModels: [
      {
        modelId: "qwen/qwen4-35b-a3b",
        displayName: "Qwen 4 35B A3B (NVIDIA)",
        capabilities: ["coding", "architecture", "security"],
        contextWindow: 32_768,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: false,
        supportsStreaming: true,
      },
    ],
  },
  {
    slug: "cohere",
    displayName: "Cohere",
    baseUrl: "https://api.cohere.com/v2",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 70,
    docsHint: "COHERE_API_KEY",
    defaultModels: [
      {
        modelId: "command-r-08-2024",
        displayName: "Command R",
        capabilities: ["planning", "documentation", "chat"],
        contextWindow: 128_000,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
      },
    ],
  },
  {
    slug: "cerebras",
    displayName: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 35,
    docsHint: "CEREBRAS_API_KEY",
    defaultModels: [
      {
        modelId: "llama-3.3-70b",
        displayName: "Llama 3.3 70B (Cerebras)",
        description: "Instant-speed inference on Cerebras wafer-scale",
        capabilities: ["coding", "chat", "planning"],
        categoryTags: ["fast", "coding"],
        contextWindow: 65_536,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: false,
        supportsFiles: true,
        supportsVoice: false,
      },
    ],
  },
  {
    slug: "huggingface",
    displayName: "Hugging Face",
    baseUrl: "https://router.huggingface.co/v1",
    authType: "api_key",
    freeTierOnly: true,
    defaultPriority: 45,
    docsHint: "HUGGINGFACE_API_KEY",
    defaultModels: [
      {
        modelId: "Qwen/Qwen2.5-Coder-32B-Instruct",
        displayName: "Qwen 2.5 Coder 32B (HF)",
        description: "Open-source coding model via HF Inference Router",
        capabilities: ["coding", "debugging", "chat"],
        categoryTags: ["coding"],
        contextWindow: 32_768,
        isFreeTier: true,
        supportsJson: false,
        supportsTools: false,
        supportsStreaming: true,
        supportsVision: false,
        supportsFiles: true,
        supportsVoice: false,
      },
    ],
  },
  {
    slug: "openai",
    displayName: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    authType: "api_key",
    freeTierOnly: false,
    defaultPriority: 80,
    docsHint: "OPENAI_API_KEY (paid API credits required)",
    defaultModels: [
      {
        modelId: "gpt-4o-mini",
        displayName: "GPT-4o mini",
        description: "Fast multimodal reasoning & structured code",
        capabilities: ["coding", "chat", "architecture", "planning"],
        categoryTags: ["fast", "multimodal"],
        contextWindow: 128_000,
        isFreeTier: false,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: true,
        supportsFiles: true,
        supportsVoice: false,
      },
      {
        modelId: "gpt-4o",
        displayName: "GPT-4o",
        description: "Flagship OpenAI multimodal assistant",
        capabilities: ["architecture", "coding", "chat", "debugging"],
        categoryTags: ["reasoning", "coding", "multimodal"],
        contextWindow: 128_000,
        isFreeTier: false,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: true,
        supportsFiles: true,
        supportsVoice: false,
      },
    ],
  },
  {
    slug: "anthropic",
    displayName: "Anthropic Claude",
    baseUrl: "https://api.anthropic.com/v1",
    authType: "api_key",
    freeTierOnly: false,
    defaultPriority: 85,
    docsHint: "ANTHROPIC_API_KEY (paid API credits required)",
    defaultModels: [
      {
        modelId: "claude-3-7-sonnet-latest",
        displayName: "Claude 3.7 Sonnet",
        description: "Strong software architecture & code explanation",
        capabilities: ["coding", "architecture", "debugging", "chat"],
        categoryTags: ["reasoning", "coding", "multimodal"],
        contextWindow: 200_000,
        isFreeTier: false,
        supportsJson: false,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: true,
        supportsFiles: true,
        supportsVoice: false,
      },
    ],
  },
  {
    slug: "deepseek",
    displayName: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    authType: "api_key",
    freeTierOnly: false,
    defaultPriority: 90,
    docsHint: "DEEPSEEK_API_KEY (paid API credits required)",
    defaultModels: [
      {
        modelId: "deepseek-chat",
        displayName: "DeepSeek V3",
        description: "High-precision programming & algorithmic analysis",
        capabilities: ["coding", "debugging", "chat"],
        categoryTags: ["coding", "reasoning"],
        contextWindow: 65_536,
        isFreeTier: false,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: false,
        supportsFiles: true,
        supportsVoice: false,
      },
    ],
  },
  {
    slug: "xai",
    displayName: "xAI Grok",
    baseUrl: "https://api.x.ai/v1",
    authType: "api_key",
    freeTierOnly: false,
    defaultPriority: 95,
    docsHint: "XAI_API_KEY (paid API credits required)",
    defaultModels: [
      {
        modelId: "grok-2-latest",
        displayName: "Grok 2",
        description: "General knowledge, math & technical synthesis",
        capabilities: ["chat", "coding", "planning"],
        categoryTags: ["reasoning"],
        contextWindow: 131_072,
        isFreeTier: false,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
        supportsVision: false,
        supportsFiles: true,
        supportsVoice: false,
      },
    ],
  },
  {
    slug: "ollama",
    displayName: "Ollama (Local / Open-Weight)",
    baseUrl: "http://127.0.0.1:11434",
    authType: "base_url",
    freeTierOnly: true,
    defaultPriority: 90,
    docsHint: "OLLAMA_BASE_URL (+ OLLAMA_MODEL)",
    defaultModels: [
      {
        modelId: "llama3.1:8b",
        displayName: "Ollama Local Model",
        capabilities: ["coding", "architecture", "planning", "chat"],
        contextWindow: 32_768,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: false,
        supportsStreaming: true,
      },
    ],
  },
] as const;

const DEFAULT_GEMINI_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-flash-latest",
] as const;

function buildTimeoutSignal(ms: number, parent?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(ms);
  if (!parent) return timeout;
  if (typeof AbortSignal.any === "function") {
    return AbortSignal.any([parent, timeout]);
  }
  return parent;
}

const EXCLUDED_GEMINI_MODEL_RE =
  /embedding|imagen|veo|tts|aqa|bisheng|robotics|computer-use|audio|live|image-generation|deep-research/i;

let cachedGeminiModel: { keyPrefix: string; modelId: string } | null = null;

function scoreGeminiModel(modelId: string): number {
  let score = 0;
  if (modelId.startsWith("gemini-")) score += 100;
  if (modelId.includes("flash")) score += 50;
  if (modelId.includes("hydrogen")) score += 45;
  if (modelId.includes("neon")) score += 40;
  if (modelId.includes("pro")) score += 20;
  if (modelId.includes("lite")) score -= 10;
  if (modelId.includes("preview")) score -= 15;
  if (modelId.includes("exp")) score -= 25;
  if (modelId.includes("thinking")) score -= 20;
  if (modelId.includes("image")) score -= 60;
  if (/-\d{3,}$/.test(modelId) || /-\d{2}-\d{2}$/.test(modelId)) score -= 5;

  const versionMatch = modelId.match(/gemini-(\d+)(?:\.(\d+))?/);
  if (versionMatch) {
    const major = Number(versionMatch[1] ?? 0);
    const minor = Number(versionMatch[2] ?? 0);
    score += major * 10 + minor;
  }
  return score;
}

export function selectGeminiCandidateModels(
  models: Array<{ name?: string; supportedGenerationMethods?: string[] }>,
  excludeModelId?: string,
): string[] {
  const names = models
    .filter(
      (m) =>
        typeof m.name === "string" &&
        (m.supportedGenerationMethods ?? []).includes("generateContent"),
    )
    .map((m) => m.name!.replace(/^models\//, "").trim())
    .filter(
      (id) =>
        id.length > 0 &&
        id !== excludeModelId &&
        !EXCLUDED_GEMINI_MODEL_RE.test(id),
    );

  const unique = Array.from(new Set(names));
  unique.sort((a, b) => scoreGeminiModel(b) - scoreGeminiModel(a));
  return unique;
}

export async function discoverGeminiModels(
  apiKey: string,
  excludeModelId?: string,
): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey.trim())}`,
      { signal: buildTimeoutSignal(6_000) },
    );
    if (!res.ok) return [];
    const payload = (await res.json()) as {
      models?: Array<{ name?: string; supportedGenerationMethods?: string[] }>;
    };
    return selectGeminiCandidateModels(payload.models ?? [], excludeModelId);
  } catch {
    return [];
  }
}

async function postGeminiGenerateContent(
  apiKey: string,
  modelId: string,
  req: UnifiedAiRequest,
): Promise<Response> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const contents = req.messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [
      { text: m.content },
      ...(m.images ?? []).map((img) => ({
        inlineData: { mimeType: img.mimeType, data: img.dataBase64 },
      })),
    ],
  }));

  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: buildTimeoutSignal(14_000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: req.systemInstruction }] },
      contents,
      generationConfig: {
        ...(req.jsonMode ? { responseMimeType: "application/json" } : {}),
        ...(req.temperature !== undefined ? { temperature: req.temperature } : {}),
        ...(req.maxTokens ? { maxOutputTokens: req.maxTokens } : {}),
      },
    }),
  });
}

export async function callGeminiProvider(
  apiKey: string,
  req: UnifiedAiRequest,
): Promise<UnifiedAiResponse> {
  const startedAt = Date.now();
  const cleanKey = apiKey.trim();
  const keyPrefix = cleanKey.slice(0, 8);
  const envModel = getServerEnv().GEMINI_MODEL?.trim();
  const initialModel =
    req.modelId?.trim() ||
    (envModel && envModel.length > 0
      ? envModel
      : cachedGeminiModel?.keyPrefix === keyPrefix
        ? cachedGeminiModel.modelId
        : DEFAULT_GEMINI_MODELS[0]);

  let usedModelId = initialModel;
  let response = await postGeminiGenerateContent(cleanKey, initialModel, req);

  if (response.status === 404 || response.status === 429 || response.status >= 500) {
    const discovered = await discoverGeminiModels(cleanKey, initialModel);
    const fallbacks = Array.from(
      new Set([
        ...discovered,
        ...DEFAULT_GEMINI_MODELS.filter((m) => m !== initialModel),
      ]),
    ).slice(0, 2);

    for (const candidate of fallbacks) {
      usedModelId = candidate;
      response = await postGeminiGenerateContent(cleanKey, candidate, req);
      if (
        response.ok ||
        (response.status !== 404 &&
          response.status !== 429 &&
          response.status < 500)
      ) {
        break;
      }
    }
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      `[ai-provider:gemini] ${usedModelId} failed (${response.status}): ${detail.slice(0, 260)}`,
    );
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `AI provider returned status ${response.status}.`,
      response.status === 429 ? 429 : 502,
    );
  }

  cachedGeminiModel = { keyPrefix, modelId: usedModelId };

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  };

  const text =
    data.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "AI provider returned an empty response.",
      502,
    );
  }

  const inputTokens = data.usageMetadata?.promptTokenCount ?? 0;
  const outputTokens = data.usageMetadata?.candidatesTokenCount ?? 0;
  const tokenCount =
    data.usageMetadata?.totalTokenCount ?? inputTokens + outputTokens;

  return {
    providerSlug: "gemini",
    modelId: usedModelId,
    text,
    inputTokens,
    outputTokens,
    tokenCount,
    latencyMs: Date.now() - startedAt,
  };
}

export async function callOpenAiCompatibleProvider(params: {
  providerSlug: Exclude<AiProviderSlug, "gemini" | "anthropic" | "cohere" | "ollama">;
  endpointUrl: string;
  apiKey: string;
  modelId: string;
  extraHeaders?: Record<string, string>;
  req: UnifiedAiRequest;
}): Promise<UnifiedAiResponse> {
  const startedAt = Date.now();
  const cleanKey = params.apiKey.trim();

  const messages = [
    { role: "system", content: params.req.systemInstruction },
    ...params.req.messages.map((m) =>
      m.images && m.images.length > 0 && m.role === "user"
        ? {
            role: m.role,
            content: [
              { type: "text", text: m.content },
              ...m.images.map((img) => ({
                type: "image_url",
                image_url: { url: `data:${img.mimeType};base64,${img.dataBase64}` },
              })),
            ],
          }
        : { role: m.role, content: m.content },
    ),
  ];

  const response = await fetch(params.endpointUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cleanKey}`,
      ...(params.extraHeaders ?? {}),
    },
    signal: buildTimeoutSignal(14_000),
    body: JSON.stringify({
      model: params.modelId,
      messages,
      temperature: params.req.temperature ?? 0.25,
      ...(params.req.maxTokens ? { max_tokens: params.req.maxTokens } : {}),
      ...(params.req.jsonMode ? { response_format: { type: "json_object" } } : {}),
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(
      `[ai-provider:${params.providerSlug}] ${params.modelId} failed (${response.status}): ${detail.slice(0, 260)}`,
    );
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `${params.providerSlug} returned status ${response.status}.`,
      response.status === 429 ? 429 : 502,
    );
  }

  const data = (await response.json()) as {
    choices?: Array<{
      message?: { content?: string | null; reasoning_content?: string | null };
    }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };

  const rawContent =
    data.choices?.[0]?.message?.content?.trim() ||
    data.choices?.[0]?.message?.reasoning_content?.trim() ||
    "";
  const text = rawContent.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  if (!text) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `${params.providerSlug} returned an empty response.`,
      502,
    );
  }

  const inputTokens = data.usage?.prompt_tokens ?? 0;
  const outputTokens = data.usage?.completion_tokens ?? 0;
  const tokenCount = data.usage?.total_tokens ?? inputTokens + outputTokens;

  return {
    providerSlug: params.providerSlug,
    modelId: params.modelId,
    text,
    inputTokens,
    outputTokens,
    tokenCount,
    latencyMs: Date.now() - startedAt,
  };
}

export async function callAnthropicProvider(
  apiKey: string,
  modelId: string,
  req: UnifiedAiRequest,
): Promise<UnifiedAiResponse> {
  const startedAt = Date.now();
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey.trim(),
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: modelId,
      max_tokens: req.maxTokens ?? 4096,
      system: req.systemInstruction,
      ...(req.temperature !== undefined ? { temperature: req.temperature } : {}),
      messages: req.messages.map((m) => ({
        role: m.role,
        content:
          m.images && m.images.length > 0 && m.role === "user"
            ? [
                ...m.images.map((img) => ({
                  type: "image",
                  source: {
                    type: "base64",
                    media_type: img.mimeType,
                    data: img.dataBase64,
                  },
                })),
                { type: "text", text: m.content },
              ]
            : m.content,
      })),
    }),
  });

  if (!response.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `anthropic returned status ${response.status}.`,
      response.status === 429 ? 429 : 502,
    );
  }

  const data = (await response.json()) as {
    content?: Array<{ type?: string; text?: string }>;
    usage?: { input_tokens?: number; output_tokens?: number };
  };
  const text =
    data.content
      ?.filter((c) => c.type === "text")
      .map((c) => c.text ?? "")
      .join("")
      .trim() ?? "";
  if (!text) {
    throw new AppError("PROVIDER_UNAVAILABLE", "Anthropic returned an empty response.", 502);
  }
  const inputTokens = data.usage?.input_tokens ?? 0;
  const outputTokens = data.usage?.output_tokens ?? 0;
  return {
    providerSlug: "anthropic",
    modelId,
    text,
    inputTokens,
    outputTokens,
    tokenCount: inputTokens + outputTokens,
    latencyMs: Date.now() - startedAt,
  };
}

export async function callCohereProvider(
  apiKey: string,
  modelId: string,
  req: UnifiedAiRequest,
): Promise<UnifiedAiResponse> {
  const startedAt = Date.now();
  const response = await fetch("https://api.cohere.com/v2/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: modelId,
      messages: [
        { role: "system", content: req.systemInstruction },
        ...req.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      ...(req.jsonMode ? { response_format: { type: "json_object" } } : {}),
      ...(req.temperature !== undefined ? { temperature: req.temperature } : {}),
    }),
  });

  if (!response.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `cohere returned status ${response.status}.`,
      response.status === 429 ? 429 : 502,
    );
  }

  const data = (await response.json()) as {
    message?: { content?: Array<{ text?: string }> };
    usage?: { tokens?: { input_tokens?: number; output_tokens?: number } };
  };

  const text =
    data.message?.content
      ?.map((item) => item.text ?? "")
      .join("")
      .trim() ?? "";

  if (!text) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Cohere returned an empty response.",
      502,
    );
  }

  const inputTokens = data.usage?.tokens?.input_tokens ?? 0;
  const outputTokens = data.usage?.tokens?.output_tokens ?? 0;
  return {
    providerSlug: "cohere",
    modelId,
    text,
    inputTokens,
    outputTokens,
    tokenCount: inputTokens + outputTokens,
    latencyMs: Date.now() - startedAt,
  };
}

export async function callOllamaProvider(
  baseUrl: string,
  modelName: string,
  req: UnifiedAiRequest,
): Promise<UnifiedAiResponse> {
  const startedAt = Date.now();
  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/+$/, "")}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: buildTimeoutSignal(2_500),
      body: JSON.stringify({
        model: modelName,
        stream: false,
        ...(req.jsonMode ? { format: "json" } : {}),
        messages: [
          { role: "system", content: req.systemInstruction },
          ...req.messages.map((m) => ({ role: m.role, content: m.content })),
        ],
      }),
    });
  } catch {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Ollama AI runtime is unreachable.",
      503,
    );
  }

  if (!response.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Ollama returned status ${response.status}.`,
      502,
    );
  }

  const data = (await response.json()) as {
    message?: { content?: string };
    prompt_eval_count?: number;
    eval_count?: number;
  };
  const text = data.message?.content?.trim() ?? "";
  if (!text) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Ollama returned an empty response.",
      502,
    );
  }

  const inputTokens = data.prompt_eval_count ?? 0;
  const outputTokens = data.eval_count ?? 0;
  return {
    providerSlug: "ollama",
    modelId: modelName,
    text,
    inputTokens,
    outputTokens,
    tokenCount: inputTokens + outputTokens,
    latencyMs: Date.now() - startedAt,
  };
}

export interface EmbeddingResponse {
  providerSlug: AiProviderSlug;
  modelId: string;
  vector: number[];
}

export async function generateEmbeddingWithProvider(params: {
  providerSlug: AiProviderSlug;
  baseUrl: string;
  apiKey: string;
  text: string;
  modelId?: string;
}): Promise<EmbeddingResponse> {
  const input = params.text.trim();
  if (!input) {
    throw new AppError("BAD_REQUEST", "Embedding input text cannot be empty.", 400);
  }

  if (params.providerSlug === "gemini") {
    const model = params.modelId || "text-embedding-004";
    const res = await fetch(
      `${params.baseUrl.replace(/\/+$/, "")}/models/${encodeURIComponent(model)}:embedContent?key=${encodeURIComponent(params.apiKey.trim())}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: { parts: [{ text: input }] } }),
      },
    );
    if (!res.ok) {
      throw new AppError("PROVIDER_UNAVAILABLE", `Gemini embeddings failed (${res.status}).`, 502);
    }
    const payload = (await res.json()) as { embedding?: { values?: number[] } };
    const vector = payload.embedding?.values ?? [];
    if (vector.length === 0) {
      throw new AppError("PROVIDER_UNAVAILABLE", "Empty Gemini embedding returned.", 502);
    }
    return { providerSlug: "gemini", modelId: model, vector };
  }

  if (params.providerSlug === "ollama") {
    const model = params.modelId || "nomic-embed-text";
    const res = await fetch(`${params.baseUrl.replace(/\/+$/, "")}/api/embeddings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt: input }),
    });
    if (!res.ok) {
      throw new AppError("PROVIDER_UNAVAILABLE", `Ollama embeddings failed (${res.status}).`, 502);
    }
    const payload = (await res.json()) as { embedding?: number[] };
    const vector = payload.embedding ?? [];
    if (vector.length === 0) {
      throw new AppError("PROVIDER_UNAVAILABLE", "Empty Ollama embedding returned.", 502);
    }
    return { providerSlug: "ollama", modelId: model, vector };
  }

  if (
    params.providerSlug === "mistral" ||
    params.providerSlug === "openrouter" ||
    params.providerSlug === "nvidia"
  ) {
    const model =
      params.modelId ||
      (params.providerSlug === "mistral" ? "mistral-embed" : "nvidia/nv-embedqa-e5-v5");
    const res = await fetch(`${params.baseUrl.replace(/\/+$/, "")}/embeddings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey.trim()}`,
      },
      body: JSON.stringify({ model, input }),
    });
    if (!res.ok) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `${params.providerSlug} embeddings failed (${res.status}).`,
        502,
      );
    }
    const payload = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    const vector = payload.data?.[0]?.embedding ?? [];
    if (vector.length === 0) {
      throw new AppError("PROVIDER_UNAVAILABLE", "Empty embedding vector returned.", 502);
    }
    return { providerSlug: params.providerSlug, modelId: model, vector };
  }

  throw new AppError(
    "BAD_REQUEST",
    `Provider "${params.providerSlug}" does not expose an embeddings endpoint in CampusGrow.`,
    400,
  );
}

export async function* streamTextWithProvider(params: {
  providerSlug: AiProviderSlug;
  baseUrl: string;
  apiKey: string;
  modelId: string;
  req: UnifiedAiRequest;
  signal?: AbortSignal;
}): AsyncGenerator<string, void, unknown> {
  if (params.providerSlug === "gemini") {
    const postStream = async (modelToUse: string) =>
      fetch(
        `${params.baseUrl.replace(/\/+$/, "")}/models/${encodeURIComponent(modelToUse)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(params.apiKey.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: buildTimeoutSignal(15_000, params.signal),
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: params.req.systemInstruction }] },
            contents: params.req.messages.map((m) => ({
              role: m.role === "assistant" ? "model" : "user",
              parts: [
                { text: m.content },
                ...(m.images ?? []).map((img) => ({
                  inlineData: { mimeType: img.mimeType, data: img.dataBase64 },
                })),
              ],
            })),
          }),
        },
      );

    let res = await postStream(params.modelId);
    if (res.status === 404 || res.status === 429 || res.status >= 500) {
      const discovered = await discoverGeminiModels(params.apiKey.trim(), params.modelId);
      for (const cand of discovered.slice(0, 2)) {
        res = await postStream(cand);
        if (res.ok) break;
      }
    }

    if (!res.ok || !res.body) {
      throw new AppError("PROVIDER_UNAVAILABLE", `Gemini stream failed (${res.status}).`, 502);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const raw of lines) {
        if (!raw.startsWith("data:")) continue;
        const jsonText = raw.slice(5).trim();
        if (!jsonText || jsonText === "[DONE]") continue;
        try {
          const parsed = JSON.parse(jsonText) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
          };
          const chunk =
            parsed.candidates?.[0]?.content?.parts
              ?.filter((p) => !p.thought)
              .map((p) => p.text ?? "")
              .join("") ?? "";
          if (chunk) yield chunk;
        } catch {
          // skip partial keepalive frames
        }
      }
    }
    return;
  }

  if (params.providerSlug === "anthropic") {
    const res = await fetch(`${params.baseUrl.replace(/\/+$/, "")}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": params.apiKey.trim(),
        "anthropic-version": "2023-06-01",
      },
      signal: params.signal,
      body: JSON.stringify({
        model: params.modelId,
        max_tokens: params.req.maxTokens ?? 4096,
        stream: true,
        system: params.req.systemInstruction,
        messages: params.req.messages.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    if (!res.ok || !res.body) {
      throw new AppError("PROVIDER_UNAVAILABLE", `Anthropic stream failed (${res.status}).`, 502);
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const raw of lines) {
        if (!raw.startsWith("data:")) continue;
        const jsonText = raw.slice(5).trim();
        if (!jsonText || jsonText === "[DONE]") continue;
        try {
          const parsed = JSON.parse(jsonText) as {
            type?: string;
            delta?: { type?: string; text?: string };
          };
          if (parsed.type === "content_block_delta" && parsed.delta?.text) {
            yield parsed.delta.text;
          }
        } catch {
          // skip non-delta frame
        }
      }
    }
    return;
  }

  if (
    params.providerSlug === "groq" ||
    params.providerSlug === "openrouter" ||
    params.providerSlug === "cerebras" ||
    params.providerSlug === "huggingface" ||
    params.providerSlug === "mistral" ||
    params.providerSlug === "nvidia" ||
    params.providerSlug === "openai" ||
    params.providerSlug === "deepseek" ||
    params.providerSlug === "xai"
  ) {
    const res = await fetch(`${params.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey.trim()}`,
      },
      signal: buildTimeoutSignal(15_000, params.signal),
      body: JSON.stringify({
        model: params.modelId,
        stream: true,
        messages: [
          { role: "system", content: params.req.systemInstruction },
          ...params.req.messages.map((m) =>
            m.images && m.images.length > 0 && m.role === "user"
              ? {
                  role: m.role,
                  content: [
                    { type: "text", text: m.content },
                    ...m.images.map((img) => ({
                      type: "image_url",
                      image_url: { url: `data:${img.mimeType};base64,${img.dataBase64}` },
                    })),
                  ],
                }
              : { role: m.role, content: m.content },
          ),
        ],
      }),
    });
    if (!res.ok || !res.body) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `${params.providerSlug} stream failed (${res.status}).`,
        502,
      );
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const raw of lines) {
        if (!raw.startsWith("data:")) continue;
        const jsonText = raw.slice(5).trim();
        if (!jsonText || jsonText === "[DONE]") continue;
        try {
          const parsed = JSON.parse(jsonText) as {
            choices?: Array<{ delta?: { content?: string } }>;
          };
          const delta = parsed.choices?.[0]?.delta?.content ?? "";
          if (delta) yield delta;
        } catch {
          // ignore malformed keepalive chunk
        }
      }
    }
    return;
  }

  throw new AppError(
    "PROVIDER_UNAVAILABLE",
    `Streaming helper unavailable for ${params.providerSlug}.`,
    502,
  );
}

export async function transcribeAudioWithProvider(params: {
  providerSlug: "groq" | "openai" | "gemini";
  apiKey: string;
  audioBuffer: Buffer;
  mimeType: string;
  language?: string;
}): Promise<string> {
  const cleanKey = params.apiKey.trim();
  if (params.providerSlug === "groq" || params.providerSlug === "openai") {
    const endpoint =
      params.providerSlug === "groq"
        ? "https://api.groq.com/openai/v1/audio/transcriptions"
        : "https://api.openai.com/v1/audio/transcriptions";
    const form = new FormData();
    const ext = params.mimeType.includes("mp4") ? "m4a" : params.mimeType.includes("wav") ? "wav" : "webm";
    form.append(
      "file",
      new Blob([new Uint8Array(params.audioBuffer)], { type: params.mimeType }),
      `voice.${ext}`,
    );
    form.append(
      "model",
      params.providerSlug === "groq" ? "whisper-large-v3-turbo" : "whisper-1",
    );
    if (params.language) {
      form.append("language", params.language);
    }
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Bearer ${cleanKey}` },
      body: form,
    });
    if (!res.ok) {
      throw new AppError(
        "PROVIDER_UNAVAILABLE",
        `${params.providerSlug} speech transcription returned ${res.status}.`,
        502,
      );
    }
    const payload = (await res.json()) as { text?: string };
    return payload.text?.trim() ?? "";
  }

  // Gemini multimodal audio transcription fallback
  const discovered = await discoverGeminiModels(cleanKey);
  const modelId = discovered[0] ?? "gemini-3.5-flash-lite";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(cleanKey)}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Transcribe the spoken audio accurately in ${params.language || "the spoken language"}. Return ONLY the transcript text with no quotes or preamble.`,
            },
            {
              inlineData: {
                mimeType: params.mimeType,
                data: params.audioBuffer.toString("base64"),
              },
            },
          ],
        },
      ],
    }),
  });
  if (!res.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Gemini audio transcription returned ${res.status}.`,
      502,
    );
  }
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return (
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
      .join("")
      .trim() ?? ""
  );
}

export function pcm16ToWavBuffer(
  pcmBuffer: Buffer,
  sampleRate = 24_000,
  channels = 1,
): Buffer {
  const header = Buffer.alloc(44);
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;

  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcmBuffer.byteLength, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcmBuffer.byteLength, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function cleanSpeechText(raw: string): string {
  return raw
    .replace(/```[\s\S]*?```/g, " Code snippet omitted from audio. ")
    .replace(/[`*_#>$]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

export async function synthesizeSpeechWithGemini(params: {
  apiKey: string;
  text: string;
  voiceName?: "Kore" | "Puck" | "Aoede";
}): Promise<Buffer> {
  const speakText = cleanSpeechText(params.text);
  if (!speakText) {
    throw new AppError("BAD_REQUEST", "Speech text cannot be empty.", 400);
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(params.apiKey.trim())}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: buildTimeoutSignal(12_000),
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `Read aloud clearly and naturally: ${speakText}` }],
        },
      ],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: params.voiceName ?? "Kore",
            },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      `Gemini neural TTS failed (${res.status}).`,
      res.status === 429 ? 429 : 502,
    );
  }

  const payload = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { mimeType?: string; data?: string };
        }>;
      };
    }>;
  };
  const inline = payload.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline?.data) {
    throw new AppError(
      "PROVIDER_UNAVAILABLE",
      "Gemini TTS returned empty audio.",
      502,
    );
  }

  const rawBuffer = Buffer.from(inline.data, "base64");
  const rateMatch = /rate=(\d+)/.exec(inline.mimeType ?? "");
  const sampleRate = rateMatch ? Number(rateMatch[1]) : 24_000;
  return pcm16ToWavBuffer(rawBuffer, sampleRate, 1);
}
