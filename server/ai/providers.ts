import { getServerEnv } from "@/lib/env";
import { AppError } from "@/lib/errors";

export type AiProviderSlug =
  | "gemini"
  | "groq"
  | "openrouter"
  | "mistral"
  | "cloudflare"
  | "nvidia"
  | "cohere"
  | "ollama";

export type AiTaskType =
  | "chat"
  | "planning"
  | "architecture"
  | "coding"
  | "debugging"
  | "testing"
  | "security"
  | "documentation";

export interface ProviderMessage {
  role: "user" | "assistant";
  content: string;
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

export interface AiCatalogProvider {
  slug: AiProviderSlug;
  displayName: string;
  baseUrl: string;
  authType: "api_key" | "account_token" | "base_url";
  freeTierOnly: boolean;
  defaultPriority: number;
  docsHint: string;
  defaultModels: Array<{
    modelId: string;
    displayName: string;
    capabilities: string[];
    contextWindow: number;
    isFreeTier: boolean;
    supportsJson: boolean;
    supportsTools: boolean;
    supportsStreaming: boolean;
  }>;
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
        modelId: "gemini-2.5-flash",
        displayName: "Gemini 2.5 Flash (Auto-Discovering)",
        capabilities: ["coding", "architecture", "planning", "chat", "testing"],
        contextWindow: 1_000_000,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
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
        modelId: "llama-3.3-70b-versatile",
        displayName: "Llama 3.3 70B Versatile",
        capabilities: ["coding", "debugging", "architecture", "chat"],
        contextWindow: 131_072,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
      },
      {
        modelId: "qwen-qwq-32b",
        displayName: "Qwen QwQ 32B Reasoning",
        capabilities: ["architecture", "debugging", "testing", "security"],
        contextWindow: 131_072,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: false,
        supportsStreaming: true,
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
        modelId: "qwen/qwen3-coder:free",
        displayName: "Qwen3 Coder (Free)",
        capabilities: ["coding", "debugging", "testing"],
        contextWindow: 131_072,
        isFreeTier: true,
        supportsJson: true,
        supportsTools: true,
        supportsStreaming: true,
      },
      {
        modelId: "meta-llama/llama-3.3-70b-instruct:free",
        displayName: "Llama 3.3 70B Instruct (Free)",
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
        modelId: "qwen/qwen2.5-coder-32b-instruct",
        displayName: "Qwen 2.5 Coder 32B (NVIDIA)",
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
    slug: "ollama",
    displayName: "Ollama (Local / Open-Weight)",
    baseUrl: "http://127.0.0.1:11434",
    authType: "base_url",
    freeTierOnly: true,
    defaultPriority: 15,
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
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.5-flash-lite",
] as const;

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
    parts: [{ text: m.content }],
  }));

  return fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
    ).slice(0, 4);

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
      content?: { parts?: Array<{ text?: string }> };
    }>;
    usageMetadata?: {
      promptTokenCount?: number;
      candidatesTokenCount?: number;
      totalTokenCount?: number;
    };
  };

  const text =
    data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? "")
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
  providerSlug: Exclude<AiProviderSlug, "gemini" | "cohere" | "ollama">;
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
    ...params.req.messages.map((m) => ({ role: m.role, content: m.content })),
  ];

  const response = await fetch(params.endpointUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${cleanKey}`,
      ...(params.extraHeaders ?? {}),
    },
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
    choices?: Array<{ message?: { content?: string } }>;
    usage?: {
      prompt_tokens?: number;
      completion_tokens?: number;
      total_tokens?: number;
    };
  };

  const text = data.choices?.[0]?.message?.content?.trim() ?? "";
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
}): AsyncGenerator<string, void, unknown> {
  if (params.providerSlug === "gemini") {
    const res = await fetch(
      `${params.baseUrl.replace(/\/+$/, "")}/models/${encodeURIComponent(params.modelId)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(params.apiKey.trim())}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: params.req.systemInstruction }] },
          contents: params.req.messages.map((m) => ({
            role: m.role === "assistant" ? "model" : "user",
            parts: [{ text: m.content }],
          })),
        }),
      },
    );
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
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const chunk =
            parsed.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
          if (chunk) yield chunk;
        } catch {
          // skip partial keepalive frames
        }
      }
    }
    return;
  }

  if (
    params.providerSlug === "groq" ||
    params.providerSlug === "openrouter" ||
    params.providerSlug === "mistral" ||
    params.providerSlug === "nvidia"
  ) {
    const res = await fetch(`${params.baseUrl.replace(/\/+$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${params.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: params.modelId,
        stream: true,
        messages: [
          { role: "system", content: params.req.systemInstruction },
          ...params.req.messages.map((m) => ({ role: m.role, content: m.content })),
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
